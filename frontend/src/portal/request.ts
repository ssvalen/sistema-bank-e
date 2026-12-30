import { createContext, use } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { ApiError, hasCode, isOutcomeUnknown } from '../api/errors';
import type { PublicApplicationInput } from './portalApi';
import type { RequestValues } from './requestForm';

/** Un envío con su clave. Se repite igual mientras no se sepa si llegó. */
export interface Submission {
  key: string;
  input: PublicApplicationInput;
}

export type Problem = 'unknown' | 'rate' | 'full' | 'privacy' | 'product' | 'data' | 'size' | 'consent' | 'other';

export function problemOf(error: unknown): Problem {
  if (hasCode(error, 'PORTAL_FULL')) return 'full';
  if (hasCode(error, 'PRIVACY_NOTICE_CHANGED')) return 'privacy';
  if (hasCode(error, 'PRODUCT_INACTIVE')) return 'product';
  if (hasCode(error, 'OUT_OF_PRODUCT_LIMITS')) return 'data';
  if (isOutcomeUnknown(error)) return 'unknown';
  if (error instanceof ApiError) {
    if (error.status === 429) return 'rate';
    if (error.status === 413) return 'size';
    if (error.fieldErrors.length > 0) return 'data';
  }
  return 'other';
}

/** El servidor atendió este envío y no lo guardó. Sin código, la respuesta es de Nginx y no dice nada del anterior. */
export const wasNotSaved = (error: unknown) =>
  problemOf(error) !== 'unknown' && error instanceof ApiError && error.code !== undefined;

export interface RequestState {
  form: UseFormReturn<RequestValues>;
  /** Paso más avanzado al que se puede ir. */
  reached: number;
  advance: (step: number) => void;
  /** Envío del que no se sabe si llegó. */
  doubtful: Submission | null;
  sending: boolean;
  /** Es un objeto nuevo en cada intento, para anunciar también el que se repite. */
  problem: { kind: Problem } | null;
  /** Versión del aviso que la persona aceptó. */
  accepted: string | null;
  accept: (version: string | null) => void;
  /** Versión que el servidor ya no admite. */
  outdated: string | null;
  submit: () => void;
  /** Código recibido. Solo existe aquí y se borra al terminar. */
  trackingCode: string | null;
  finish: () => void;
}

export const RequestContext = createContext<RequestState | null>(null);

export function useRequest(): RequestState {
  const state = use(RequestContext);
  if (!state) throw new Error('Falta RequestProvider');
  return state;
}
