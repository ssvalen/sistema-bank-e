import { ApiError, NoResponseError } from './errors';
import type { FieldError } from './types';

const BASE = '/api/v1';
const TIMEOUT_MS = 30_000;

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
}

/** Envía una petición a la API. No sabe de sesiones, por eso también la usa el portal público. */
export async function send<T>(path: string, { method = 'GET', body, headers }: RequestOptions = {}): Promise<T> {
  let response: Response;
  let text: string;
  try {
    response = await fetch(BASE + path, {
      method,
      headers: {
        Accept: 'application/json, application/problem+json',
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
