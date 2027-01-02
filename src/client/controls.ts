import { atGame, TITLES } from '../game/kin.ts';
import { wireBoasting } from './boasting.ts';
import { challengeOver, playAgain } from './challenging.ts';
import { send } from './channel.ts';
import { element, show } from './dom.ts';
import { openTable, tableCode, tableLink } from './link.ts';
import { forgetSeat, forgetSeeking, lastTable, savedGrant } from './memory.ts';
import { chosenName } from './naming.ts';
import { page } from './page.ts';
import { handed, shares } from './sending.ts';
import { changed, store } from './store.ts';

function click(id: string, action: () => void): void {
  element(id, HTMLButtonElement).addEventListener('click', action);
}

async function shareLink(): Promise<void> {
  if (!await handed({ text: `facciamo una partita ${atGame(TITLES[page().game].toLowerCase())}?`, url: tableLink() })) await copyLink();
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
  click('return', () => {
    const code = lastTable();
    if (code === null) throw new Error('there is no table to return to');
    openTable(page().game, code);
  });
  show('share', shares());
  show('copy', !shares());
  click('share', () => { void shareLink(); });
  click('copy', () => { void copyLink(); });
  wireBoasting({ game: () => page().game, fan: () => [...document.querySelectorAll<HTMLImageElement>('#home > .fan img')] });
  click('bot', () => { send({ type: 'bot', level: 'easy' }); });
  click('start', () => { send({ type: 'start' }); });
  click('leave', leave);
  click('order', () => {
    store.order = store.order === 'suit' ? 'rank' : 'suit';
    store.arranged = null;
    changed();
  });
  click('next', () => {
    if (challengeOver()) playAgain();
    else send({ type: 'next' });
  });
  element('sit', HTMLFormElement).addEventListener('submit', event => {
    event.preventDefault();
    const name = chosenName('name');
    if (name !== null) send({ type: 'join', name, session: savedGrant()?.session ?? null });
  });
}
