import Keycloak from 'keycloak-js';
import { SessionError } from '../api/errors';
import { forgetPath, rememberPath, takePath } from './returnPath';

const KEYCLOAK_URL = 'http://localhost:8081';
const REALM = 'loans';
const CLIENT_ID = 'loans-web';
const MIN_VALIDITY_SECONDS = 30;
const REACHABILITY_TIMEOUT_MS = 10_000;

export class IdentityUnavailableError extends Error {}

type KeycloakClient = Pick<Keycloak, 'init' | 'login' | 'logout' | 'updateToken' | 'token'>;

export function createSession(keycloak: KeycloakClient, isReachable: () => Promise<boolean>) {
  const redirectUri = `${window.location.origin}/`;
  let started: Promise<void> | undefined;

  async function open(): Promise<void> {
    if (!isLoginCallback()) {
      rememberPath(window.location.pathname);
      if (!(await isReachable())) throw new IdentityUnavailableError();
    }
    const authenticated = await keycloak.init({
      onLoad: 'login-required',
      checkLoginIframe: false,
      pkceMethod: 'S256',
      redirectUri,
    });
    if (!authenticated) throw new Error('Sesión no iniciada');
    window.history.replaceState(null, '', takePath());
  }

  return {
    /** StrictMode monta dos veces: todas las llamadas comparten la misma inicialización. */
    start(): Promise<void> {
      started ??= open();
      return started;
    },

    async accessToken(): Promise<string> {
      try {
        await keycloak.updateToken(MIN_VALIDITY_SECONDS);
        if (keycloak.token) return keycloak.token;
      } catch {
        if (!(await isReachable())) {
          throw new SessionError(
            'No se pudo renovar la sesión porque el servicio de inicio de sesión no responde. Intente de nuevo en unos momentos.',
          );
        }
      }
      rememberPath(window.location.pathname);
      void keycloak.login({ redirectUri });
      throw new SessionError('Su sesión terminó. Se abrirá el inicio de sesión.');
    },

    logout(): Promise<void> {
      forgetPath();
      return keycloak.logout({ redirectUri });
    },
  };
}

function isLoginCallback(): boolean {
  const params = new URLSearchParams(window.location.hash.slice(1));
  return params.has('state') && (params.has('code') || params.has('error'));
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

export const session = createSession(
  new Keycloak({ url: KEYCLOAK_URL, realm: REALM, clientId: CLIENT_ID }),
  keycloakResponds,
);
