import { make } from './dom.ts';

export function closing(label: string): HTMLButtonElement {
  const close = make('button', 'link quiet small', 'chiudi');
  close.type = 'button';
  close.dataset.label = label;
  return close;
}

export function modal(id: string, heading: string, label: string, content: readonly HTMLElement[]): HTMLDialogElement {
  const dialog = make('dialog', 'modal', '');
  dialog.id = id;
  const title = make('h2', '', heading);
  title.id = `${id}-title`;
  dialog.setAttribute('aria-labelledby', title.id);
  const close = closing(label);
  close.addEventListener('click', () => { dialog.close(); });
  dialog.append(title, close, ...content);
  dialog.addEventListener('click', ({ target }) => { if (target === dialog) dialog.close(); });
  document.body.append(dialog);
  return dialog;
}
