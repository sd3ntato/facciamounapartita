import { TITLES } from '../game/kin.ts';
import { send } from './channel.ts';
import { deviceKind } from './device.ts';
import { element, show } from './dom.ts';
import { openTable, tableCode, tableLink } from './link.ts';
import { forgetSeat, forgetSeeking, lastTable, savedGrant } from './memory.ts';
import { chosenName } from './naming.ts';
import { page } from './page.ts';
import { changed, store } from './store.ts';

function click(id: string, action: () => void): void {
  element(id, HTMLButtonElement).addEventListener('click', action);
}

async function handled(data: ShareData): Promise<boolean> {
  try {
    await navigator.share(data);
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return true;
    console.error(error);
    return false;
  }
  return true;
}

async function shareLink(): Promise<void> {
  if (!await handled({ text: `facciamo una partita a ${element('title', HTMLHeadingElement).textContent}?`, url: tableLink() })) await copyLink();
}

async function recommend(shares: boolean): Promise<void> {
  const url = `${location.origin}${location.pathname}`;
  if (shares && await handled({ text: `${TITLES[page().game]} online gratis, senza pubblicità e senza registrazione`, url })) return;
  element('recommend', HTMLButtonElement).textContent = await navigator.clipboard.writeText(url).then(() => 'link copiato', (error: unknown) => {
    console.error(error);
    return url;
  });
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
    openTable(page().game, code);
  });
  const shares = deviceKind() !== 'computer' && 'share' in navigator;
  show('share', shares);
  show('copy', !shares);
  click('share', () => { void shareLink(); });
  click('copy', () => { void copyLink(); });
  click('recommend', () => { void recommend(shares); });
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
