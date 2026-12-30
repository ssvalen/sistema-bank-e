import { session } from '../auth/session';
import { ApiError } from './errors';
import { send, type RequestOptions } from './transport';

/** Petición del personal, con el token de su sesión. */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const token = await session.accessToken();
  try {
    return await send<T>(path, { ...options, headers: { ...options.headers, Authorization: `Bearer ${token}` } });
  } catch (error) {
    // La sesión se cerró en otra parte o el usuario ya no tiene acceso.
    if (error instanceof ApiError && error.status === 401) session.end();
    throw error;
  }
}
