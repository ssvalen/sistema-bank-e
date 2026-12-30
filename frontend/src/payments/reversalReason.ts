import { maxLength, required, rules } from '../shared/forms';

/** Motivo obligatorio, con el largo que acepta el servidor. */
export const REASON_RULES = rules(required, maxLength(500));
