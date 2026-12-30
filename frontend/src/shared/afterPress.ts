let pressing = false;
let waiting: (() => void)[] = [];

function release(): void {
  pressing = false;
  const actions = waiting;
  waiting = [];
  actions.forEach((action) => action());
}

document.addEventListener('pointerdown', () => (pressing = true), true);
document.addEventListener('pointerup', () => setTimeout(release), true);
document.addEventListener('pointercancel', () => setTimeout(release), true);

/**
 * Aplaza la acción hasta que termine el clic en curso.
 * Un error que aparece al perder el foco movería el botón antes de soltarlo y el clic se perdería.
 */
export function afterPress(action: () => void): void {
  if (pressing) waiting.push(action);
  else action();
}
