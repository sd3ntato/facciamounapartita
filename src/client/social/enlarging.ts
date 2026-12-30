import { make } from '../dom.ts';
import { closing } from '../modal.ts';

const OPEN = 'picture';

const dialog = make('dialog', '', '');
const picture = make('img', '', '');

export function enlarge(source: string, alt: string): void {
  picture.src = source;
  picture.alt = alt;
  history.pushState(OPEN, '');
  dialog.showModal();
}

export function wireEnlarging(): void {
  dialog.id = 'enlarged';
  dialog.ariaLabel = 'immagine';
  dialog.append(picture, closing('chiudi l’immagine'));
  dialog.addEventListener('click', () => { dialog.close(); });
  dialog.addEventListener('close', () => { if (!dialog.open && history.state === OPEN) history.back(); });
  addEventListener('popstate', () => { dialog.close(); });
  if (history.state === OPEN) history.replaceState(null, '');
  document.body.append(dialog);
}
