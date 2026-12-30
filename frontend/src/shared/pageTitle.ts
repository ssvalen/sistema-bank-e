export const PAGE_TITLE_ID = 'titulo-pagina';

/** Lleva el foco al título si el control que lo tenía ya no existe, para no perder el lugar. */
export function recoverFocus(): void {
  if (document.activeElement === document.body) document.getElementById(PAGE_TITLE_ID)?.focus();
}
