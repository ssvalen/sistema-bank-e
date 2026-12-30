import type { FieldError } from './types';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string | undefined;
  readonly fieldErrors: FieldError[];

  constructor(status: number, code?: string, fieldErrors: FieldError[] = []) {
    super(`HTTP ${status}`);
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

/** No llegó una respuesta utilizable y la operación pudo haberse ejecutado. */
export class NoResponseError extends Error {}

/** La petición no se envió porque no hay una sesión vigente. */
export class SessionError extends Error {}

const BY_CODE: Record<string, string> = {
  VALIDATION_ERROR: 'Hay datos no válidos. Revise la información e intente de nuevo.',
  IDEMPOTENCY_KEY_REQUIRED: 'No se pudo identificar el intento de pago. Vuelva a iniciar el cobro.',
  IDENTITY_UNAVAILABLE:
    'No se pudo comprobar su sesión porque el servicio de identidad no responde. Intente de nuevo en unos momentos.',
  UNAUTHENTICATED: 'Su sesión no es válida. Cierre sesión e ingrese de nuevo.',
  FORBIDDEN: 'No tiene permiso para esta operación.',
  NOT_FOUND: 'El registro no existe o ya no está disponible.',
  DUPLICATE_DOCUMENT: 'Ya existe un cliente con ese documento.',
  VERSION_CONFLICT: 'Otro usuario modificó este registro. Sus cambios no se guardaron.',
  CLIENT_HAS_BALANCE: 'El cliente tiene préstamos con saldo pendiente y no puede eliminarse.',
  APPLICATION_ALREADY_DECIDED: 'Esta solicitud ya fue aprobada o rechazada por otra persona.',
  ALREADY_VERIFIED: 'Esta solicitud ya tenía un cliente vinculado.',
  APPLICANT_NOT_VERIFIED: 'Verifique la identidad y vincule la solicitud a un cliente antes de aprobarla.',
  APPLICATION_ALREADY_ASSIGNED: 'Otra persona ya tiene asignada esta solicitud.',
  NOT_ASSIGNEE: 'Ya no tiene asignada esta solicitud. Solo quien la tiene asignada puede aprobarla o rechazarla.',
  DUPLICATE_PRODUCT_NAME: 'Ya existe un modelo con ese nombre.',
  PRODUCT_INACTIVE: 'El modelo se desactivó y ya no admite solicitudes nuevas. Elija otro modelo.',
  IDEMPOTENCY_KEY_REUSED: 'Este intento de pago no coincide con uno anterior. Vuelva a previsualizar el pago.',
  OUT_OF_PRODUCT_LIMITS: 'El monto o el plazo están fuera de los límites permitidos.',
  TOO_MANY_OPEN_APPLICATIONS:
    'El cliente ya tiene el máximo de solicitudes en proceso. Primero hay que aprobar o rechazar alguna de las pendientes.',
  PAYMENT_EXCEEDS_MAXIMUM: 'El monto supera el máximo aceptado para este préstamo.',
  PAYMENT_ALREADY_REVERSED: 'Este pago ya fue revertido.',
  NOT_LAST_PAYMENT: 'Este pago ya no es el último del préstamo. Primero hay que revertir el que se registró después.',
  SETTLEMENT_AMOUNT_CHANGED: 'El importe para liquidar cambió. Consulte el importe actual antes de cobrar.',
  SETTLEMENT_NOT_APPLICABLE: 'No quedan cuotas después de la cuota en curso. Basta un pago normal.',
  PREPAYMENT_NOT_ALLOWED:
    'El préstamo no admite abonos ahora. No debe tener cuotas vencidas, la cuota en curso debe estar pagada y deben quedar cuotas después de ella.',
  PREPAYMENT_EXCEEDS_BALANCE: 'El abono debe ser menor que el saldo pendiente.',
  LOAN_NOT_ACTIVE: 'El préstamo ya no está activo y no admite pagos.',
};

const BY_STATUS: Record<number, string> = {
  401: BY_CODE.UNAUTHENTICATED,
  403: BY_CODE.FORBIDDEN,
  404: BY_CODE.NOT_FOUND,
  413: 'La información enviada es demasiado grande. Reduzca los textos e intente de nuevo.',
  429: 'Hay demasiadas peticiones en este momento. Espere unos segundos e intente de nuevo.',
};

export function errorMessage(error: unknown): string {
  if (error instanceof SessionError) return error.message;
  if (error instanceof NoResponseError) {
    return 'No se recibió respuesta del servidor. Revise la conexión e intente de nuevo.';
  }
  if (error instanceof ApiError) {
    if (error.code && Object.hasOwn(BY_CODE, error.code)) return BY_CODE[error.code];
    if (error.status in BY_STATUS) return BY_STATUS[error.status];
    if (error.status >= 500) return 'El servidor tuvo un problema. Intente de nuevo en unos momentos.';
  }
  return 'No se pudo completar la operación. Intente de nuevo.';
}

export function hasCode(error: unknown, ...codes: string[]): boolean {
  return error instanceof ApiError && error.code !== undefined && codes.includes(error.code);
}

/** Indica si el servidor pudo haber ejecutado la operación pese al error. */
export function isOutcomeUnknown(error: unknown): boolean {
  return error instanceof NoResponseError || (error instanceof ApiError && error.status >= 500);
}
