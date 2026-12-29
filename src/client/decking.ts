import type { Streak } from '../social.ts';
import type { DeckAct } from '../visiting.ts';
import { chosenDeck, condition, type Deck, deckNamed, DECKS, isOpen, saveDeck } from './decks.ts';
import { element, make } from './dom.ts';
import { savedGrant, saveLeft } from './memory.ts';
import { me, refreshMe, watchMe } from './social/me.ts';
import { tell } from './visits.ts';

const WISH_KEY = 'scala40-wish';
const SAMPLES = ['D10', 'C1', 'S8'];
const DRESSED = '.fan img, .card img, .pile img';
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 11h14v9H5ZM8 11V7.5a4 4 0 0 1 8 0V11"/></svg>';

function streak(): Streak | null {
  if (savedGrant() === null) return null;
  return me()?.streak ?? { days: 0, best: 0 };
}

export function tellDeck(act: DeckAct, { folder }: Deck): void {
  tell('deck', `${act} ${folder}`);
}

function whenBack(act: () => void): void {
  act();
  addEventListener('pageshow', ({ persisted }) => { if (persisted) act(); });
}

function dress(): void {
  for (const image of document.querySelectorAll<HTMLImageElement>(DRESSED)) {
    const [, folder, file] = new URL(image.src).pathname.split('/');
    if (folder === undefined || file === undefined || deckNamed(folder) === null || folder === chosenDeck().folder) continue;
    image.src = `/${chosenDeck().folder}/${file}`;
  }
}

export function wireDress(): void {
  whenBack(dress);
}

function reread(): void {
  refreshMe().catch((error: unknown) => { console.error(error); });
}

export function wear(deck: Deck): void {
  sessionStorage.removeItem(WISH_KEY);
  if (deck !== chosenDeck()) tellDeck('chosen', deck);
  saveDeck(deck);
  dress();
}

export function sample({ folder }: Deck): HTMLSpanElement {
  const trio = make('span', 'trio', '');
  trio.ariaHidden = 'true';
  trio.append(...SAMPLES.map(card => {
    const image = make('img', '', '');
    image.alt = '';
    image.width = 300;
    image.height = 484;
    image.src = `/${folder}/${card}.webp`;
    return image;
  }));
  return trio;
}

function progress(days: number, of: number): HTMLElement[] {
  const bar = make('progress', '', '');
  bar.max = of;
  bar.value = days;
  bar.ariaHidden = 'true';
  return [make('small', '', `${String(days)} su ${String(of)}`), bar];
}

function wish(deck: Deck): void {
  tellDeck('wanted', deck);
  sessionStorage.setItem(WISH_KEY, deck.folder);
  saveLeft(`${location.pathname}${location.hash}`);
  location.assign('/accedi');
}

function grantWish(): void {
  const wished = deckNamed(sessionStorage.getItem(WISH_KEY));
  if (wished === null || savedGrant() === null) return;
  if (isOpen(wished, streak())) wear(wished);
  else if (me() === null) reread();
  else sessionStorage.removeItem(WISH_KEY);
}

function choice(deck: Deck, renew: () => void): HTMLLIElement {
  const known = streak();
  const open = isOpen(deck, known) || deck === chosenDeck();
  const button = make('button', '', '');
  button.type = 'button';
  button.dataset.label = `mazzo ${deck.folder}`;
  button.ariaPressed = String(deck === chosenDeck());
  button.append(sample(deck), make('span', '', deck.name));
  if (!open) {
    button.classList.add('locked');
    button.disabled = known !== null;
    button.insertAdjacentHTML('afterbegin', LOCK);
    button.append(make('small', '', condition(deck, known !== null)));
    if (known !== null && known.days > 0 && deck.days !== null) button.append(...progress(known.days, deck.days));
  }
  button.addEventListener('click', () => {
    if (!open) {
      wish(deck);
      return;
    }
    wear(deck);
    renew();
  });
  const item = make('li', '', '');
  item.append(button);
  return item;
}

export function renderDecks(place: HTMLElement): void {
  const focused = [...place.querySelectorAll('button')].findIndex(button => button === document.activeElement);
  place.replaceChildren(...[...new Set(DECKS.map(({ region }) => region))].flatMap(region => {
    const list = make('ul', 'decks', '');
    list.ariaLabel = region;
    list.append(...DECKS.filter(deck => deck.region === region).map(deck => choice(deck, () => { renderDecks(place); })));
    return [make('h3', '', region), list];
  }));
  if (focused >= 0) place.querySelectorAll('button')[focused]?.focus({ preventScroll: true });
}

export function wireWishes(): void {
  watchMe(known => { if (known !== null) grantWish(); });
  whenBack(grantWish);
}

export function changeable(): boolean {
  return document.getElementById('change-deck') !== null;
}

export function tellPlayed(): void {
  if (changeable()) tellDeck('played', chosenDeck());
}

export function wireDecks(note: string): void {
  wireDress();
  wireWishes();
  const dialog = make('dialog', '', '');
  dialog.id = 'choosing';
  dialog.setAttribute('aria-labelledby', 'choosing-title');
  const title = make('h2', '', 'cambia le carte');
  title.id = 'choosing-title';
  const close = make('button', 'link quiet small', 'chiudi');
  close.type = 'button';
  close.dataset.label = 'chiudi i mazzi';
  close.addEventListener('click', () => { dialog.close(); });
  const place = make('div', '', '');
  dialog.append(title, close, place, make('p', 'quiet small', note));
  dialog.addEventListener('click', ({ target }) => { if (target === dialog) dialog.close(); });
  document.body.append(dialog);
  watchMe(() => { if (dialog.open) renderDecks(place); });
  element('change-deck', HTMLButtonElement).addEventListener('click', () => {
    renderDecks(place);
    dialog.showModal();
    reread();
  });
}
