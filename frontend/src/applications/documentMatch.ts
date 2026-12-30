import type { ClientInput } from '../api/types';
import { DOCUMENT_LABEL } from '../shared/labels';

type Document = Pick<ClientInput, 'documentType' | 'documentNumber'>;

export const documentText = ({ documentType, documentNumber }: Document) =>
  `${DOCUMENT_LABEL[documentType]} ${documentNumber}`;

/** Una persona puede declarar su pasaporte y estar registrada con DPI, por eso una diferencia solo se advierte. */
export const sameDocument = (declared: Document, registered: Document) =>
  documentText(declared).toLowerCase() === documentText(registered).toLowerCase();
