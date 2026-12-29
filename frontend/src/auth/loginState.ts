import { tabStorage } from '../shared/tabStorage';

// keycloak-js guarda aquí state, nonce y verificador PKCE durante la redirección, con caducidad de una hora.
const PREFIX = 'kc-callback-';
const LIBRARY_LIFETIME_MS = 60 * 60_000;
const MAX_AGE_MS = 10 * 60_000;

const OWN_KEY = 'inicios-propios';
const RESTARTED_KEY = 'inicio-reiniciado';
const STATE = /^[0-9a-f-]{36}$/;

/** Borra los inicios abandonados, salvo el que está volviendo ahora mismo. */
export function clearAbandonedLogins(currentState: string | null): void {
  try {
    for (const [key, value] of Object.entries(localStorage)) {
      if (key.startsWith(PREFIX) && key !== PREFIX + currentState && isAbandoned(value)) {
        localStorage.removeItem(key);
      }
    }
  } catch {
    // Sin localStorage, keycloak-js usa cookies que caducan solas.
  }
}

function isAbandoned(value: string): boolean {
  try {
    const { expires } = JSON.parse(value) as { expires?: unknown };
    return typeof expires !== 'number' || Date.now() - (expires - LIBRARY_LIFETIME_MS) > MAX_AGE_MS;
  } catch {
    return true;
  }
}

export function hasLoginState(state: string): boolean {
  try {
    if (localStorage.getItem(PREFIX + state) !== null) return true;
  } catch {
    // Se comprueba la cookie alternativa.
  }
  return document.cookie.includes(`${PREFIX}${state}=`);
}

/** Recuerda qué inicios son de esta pestaña para no borrar los de otra. */
export function rememberOwnLogin(loginUrl: string): void {
  const state = new URL(loginUrl).searchParams.get('state');
  if (state) tabStorage.write(OWN_KEY, JSON.stringify([...ownLogins(), state]));
}

export function clearOwnLogins(): void {
  try {
    ownLogins().forEach((state) => localStorage.removeItem(PREFIX + state));
  } catch {
    // Sin localStorage no hay restos.
  }
  tabStorage.remove(OWN_KEY);
}

function ownLogins(): string[] {
  try {
    const states: unknown = JSON.parse(tabStorage.read(OWN_KEY) ?? '[]');
    return Array.isArray(states) ? states.filter((state) => typeof state === 'string' && STATE.test(state)) : [];
  } catch {
    return [];
  }
}

/** Permite un solo reinicio. Sin dónde anotarlo no se reinicia, para no entrar en un ciclo. */
export function claimRestart(): boolean {
  return tabStorage.read(RESTARTED_KEY) === null && tabStorage.write(RESTARTED_KEY, 'si');
}

export function loginCompleted(): void {
  clearOwnLogins();
  tabStorage.remove(RESTARTED_KEY);
}
