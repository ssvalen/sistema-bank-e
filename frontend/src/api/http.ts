import { session } from '../auth/session';
import { ApiError, NoResponseError } from './errors';
import type { FieldError } from './types';

const BASE = '/api/v1';
const TIMEOUT_MS = 30_000;

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, headers } = options;
  const token = await session.accessToken();

  let response: Response;
  let text: string;
  try {
    response = await fetch(BASE + path, {
      method,
      headers: {
        Accept: 'application/json, application/problem+json',
        Authorization: `Bearer ${token}`,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    text = await response.text();
  } catch {
    throw new NoResponseError();
  }

  // La sesión se cerró en otra parte o el usuario ya no tiene acceso.
  if (response.status === 401) session.end();
  if (!response.ok) throw toApiError(response.status, text);
  if (response.status === 204) return undefined as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new NoResponseError();
  }
}

// Nginx responde 413, 429 y 502 con HTML, sin ProblemDetail.
function toApiError(status: number, text: string): ApiError {
  try {
    const problem = JSON.parse(text) as { code?: unknown; errors?: unknown } | null;
    return new ApiError(
      status,
      typeof problem?.code === 'string' ? problem.code : undefined,
      Array.isArray(problem?.errors) ? (problem.errors as FieldError[]) : [],
    );
  } catch {
    return new ApiError(status);
  }
}
