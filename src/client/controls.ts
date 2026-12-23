import { send } from './channel.ts';
import { deviceKind } from './device.ts';
import { element } from './dom.ts';
import { openTable, tableCode, tableLink } from './link.ts';
import { forgetSeat, forgetSeeking, lastTable, savedGrant } from './memory.ts';
import { chosenName } from './naming.ts';
import { changed, store } from './store.ts';

function click(id: string, action: () => void): void {
  element(id, HTMLButtonElement).addEventListener('click', action);
}

function shares(): boolean {
  return deviceKind() !== 'computer' && 'share' in navigator;
}

async function shareLink(): Promise<void> {
  const game = element('title', HTMLHeadingElement).textContent;
  try {
    await navigator.share({ text: `facciamo una partita a ${game}?`, url: tableLink() });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return;
    console.error(error);
    await copyLink();
  }
}

async function copyLink(): Promise<void> {
  const link = tableLink();
  store.notice = await navigator.clipboard.writeText(link).then(
    () => ({ text: 'link copiato, mandalo agli amici', lasting: false }),
    (error: unknown) => {
      console.error(error);
      return { text: `copia tu il link: ${link}`, lasting: true };
    },
  );
  changed();
}

function leave(): void {
  const code = tableCode();
  if (code === null) throw new Error('there is no table to leave');
  forgetSeeking(code);
  if (store.view?.table === null && store.view.you !== null && send({ type: 'leave' })) forgetSeat(code);
  location.assign(location.pathname);
}

export function wire(): void {
  element('title', HTMLHeadingElement).addEventListener('click', () => { element('glyph', HTMLImageElement).classList.toggle('shown'); });
  click('return', () => {
    const code = lastTable();
    if (code === null) throw new Error('there is no table to return to');
    openTable(code);
  });
  if (shares()) element('copy', HTMLButtonElement).textContent = 'manda il link';
  click('copy', () => { void (shares() ? shareLink() : copyLink()); });
  click('bot', () => { send({ type: 'bot' }); });
  click('start', () => { send({ type: 'start' }); });
  click('leave', leave);
  click('order', () => {
    store.order = store.order === 'suit' ? 'rank' : 'suit';
    store.arranged = null;
    changed();
  });
  click('next', () => { send({ type: 'next' }); });
  element('sit', HTMLFormElement).addEventListener('submit', event => {
    event.preventDefault();
    const name = chosenName('name');
    if (name !== null) send({ type: 'join', name, session: savedGrant()?.session ?? null });
  });
}
