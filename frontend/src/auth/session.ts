import Keycloak, { type KeycloakLoginOptions } from 'keycloak-js';
import { SessionError } from '../api/errors';
import {
  claimRestart,
  clearAbandonedLogins,
  clearOwnLogins,
  hasLoginState,
  loginCompleted,
  rememberOwnLogin,
} from './loginState';
import { forgetPath, rememberPath, takePath } from './returnPath';

const KEYCLOAK_URL = 'http://localhost:8081';
const REALM = 'loans';
const CLIENT_ID = 'loans-web';
const MIN_VALIDITY_SECONDS = 30;
const CHECK_INTERVAL_MS = 15_000;
const REACHABILITY_TIMEOUT_MS = 10_000;

export class IdentityUnavailableError extends Error {}

type KeycloakClient = Pick<
  Keycloak,
  | 'init'
  | 'login'
  | 'logout'
  | 'updateToken'
  | 'clearToken'
  | 'token'
  | 'subject'
  | 'refreshToken'
  | 'refreshTokenParsed'
  | 'timeSkew'
  | 'loginRequired'
  | 'onActionUpdate'
>;

/** Resultado que Keycloak informa al volver de cambiar la contraseña. */
export type PasswordChange = 'success' | 'cancelled' | 'error';

export function createSession(keycloak: KeycloakClient, isReachable: () => Promise<boolean>) {
  const redirectUri = `${window.location.origin}/`;
  let started: Promise<void> | undefined;
  let ended = false;
  let subject = '';
  let passwordChange: PasswordChange | undefined;
  let stopWatching = () => {};
  const listeners = new Set<() => void>();

  function end(): void {
    if (ended) return;
    ended = true;
    stopWatching();
    void keycloak.clearToken();
    listeners.forEach((listener) => listener());
  }

  function endIfExpired(): void {
    const expiry = keycloak.refreshTokenParsed?.exp;
    if (expiry !== undefined && Date.now() / 1000 >= expiry + (keycloak.timeSkew ?? 0)) end();
  }

  // Los temporizadores se detienen al suspender el equipo, por eso cada revisión compara la hora real.
  function watch(): void {
    const timer = setInterval(endIfExpired, CHECK_INTERVAL_MS);
    document.addEventListener('visibilitychange', endIfExpired);
    window.addEventListener('focus', endIfExpired);
    window.addEventListener('pageshow', endIfExpired);
    stopWatching = () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', endIfExpired);
      window.removeEventListener('focus', endIfExpired);
      window.removeEventListener('pageshow', endIfExpired);
    };
  }

  async function open(): Promise<void> {
    const state = callbackState();
    clearAbandonedLogins(state);
    // Sin el estado guardado, keycloak-js descarta la respuesta y vuelve a pedir el inicio de sesión.
    const returning = state !== null && hasLoginState(state);
    if (state !== null && !returning && !claimRestart()) throw new Error('Inicio de sesión sin estado');
    if (!returning) {
      rememberPath(window.location.pathname);
      if (!(await isReachable())) throw new IdentityUnavailableError();
    }
    keycloak.onActionUpdate = (status) => {
      passwordChange = status;
    };
    const authenticated = await keycloak.init({
      onLoad: 'login-required',
      checkLoginIframe: false,
      pkceMethod: 'S256',
      redirectUri,
    });
    if (!authenticated) throw new Error('Sesión no iniciada');
    // Con este valor en true, keycloak-js redirige por su cuenta al rechazarse una renovación.
    keycloak.loginRequired = false;
    subject = keycloak.subject ?? '';
    loginCompleted();
    window.history.replaceState(null, '', takePath());
    watch();
  }

  async function leave(beforeLeaving: () => void, action?: string): Promise<void> {
    if (!(await isReachable())) throw new IdentityUnavailableError();
    rememberPath(window.location.pathname);
    beforeLeaving();
    await keycloak.login({ redirectUri, ...(action && { action }) });
  }

  return {
    /** StrictMode monta dos veces y todas las llamadas comparten la misma inicialización. */
    start(): Promise<void> {
      started ??= open();
      return started;
    },

    async accessToken(): Promise<string> {
      endIfExpired();
      if (!ended) {
        try {
          await keycloak.updateToken(MIN_VALIDITY_SECONDS);
        } catch (error) {
          if (keycloak.refreshToken && !isRejection(error)) {
            throw new SessionError(
              'No se pudo renovar la sesión porque el servicio de inicio de sesión no responde. Intente de nuevo en unos momentos.',
            );
          }
          end();
        }
      }
      if (ended || !keycloak.token) {
        end();
        throw new SessionError('Su sesión terminó. Inicie sesión de nuevo.');
      }
      return keycloak.token;
    },

    /** Olvida los tokens y avisa una sola vez, aunque se llame varias. No redirige. */
    end,

    hasEnded: () => ended,

    /** Identificador del usuario que inició sesión, también después de que venza. */
    subject: () => subject,

    /** Hora del servidor en milisegundos, aunque el reloj del equipo esté desajustado. */
    serverNow: () => Date.now() - (keycloak.timeSkew ?? 0) * 1000,

    onEnd(listener: () => void): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    /** Vuelve a la ruta actual tras iniciar sesión. Avisa justo antes de salir de la página. */
    login: (beforeLeaving: () => void) => leave(beforeLeaving),

    /** Abre el formulario de Keycloak y vuelve a la ruta actual. */
    changePassword: (beforeLeaving: () => void) => leave(beforeLeaving, 'UPDATE_PASSWORD'),

    /** Entrega el resultado una sola vez. */
    takePasswordChange(): PasswordChange | undefined {
      const result = passwordChange;
      passwordChange = undefined;
      return result;
    },

    logout(): Promise<void> {
      forgetPath();
      clearOwnLogins();
      return keycloak.logout({ redirectUri });
    },
  };
}

// Keycloak responde 400 cuando la sesión ya no existe. Otro fallo puede ser pasajero.
function isRejection(error: unknown): boolean {
  return (error as { response?: Response } | null)?.response?.status === 400;
}

function callbackState(): string | null {
  const params = new URLSearchParams(window.location.hash.slice(1));
  return params.has('code') || params.has('error') ? params.get('state') : null;
}

// La respuesta opaca basta para saber que el servidor contesta y no depende de CORS.
async function keycloakResponds(): Promise<boolean> {
  try {
    await fetch(`${KEYCLOAK_URL}/realms/${REALM}`, {
      mode: 'no-cors',
      signal: AbortSignal.timeout(REACHABILITY_TIMEOUT_MS),
    });
    return true;
  } catch {
    return false;
  }
}

class TrackedKeycloak extends Keycloak {
  override async createLoginUrl(options?: KeycloakLoginOptions): Promise<string> {
    const url = await super.createLoginUrl(options);
    rememberOwnLogin(url);
    return url;
  }
}

export const session = createSession(
  new TrackedKeycloak({ url: KEYCLOAK_URL, realm: REALM, clientId: CLIENT_ID }),
  keycloakResponds,
);
