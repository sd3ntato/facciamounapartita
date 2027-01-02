import type { Streak } from '../social.ts';
import type { DeckAct } from '../visiting.ts';
import { CUTS } from '../phone.ts';
import { cardAddress, onPhone, savedWhole, saveWhole } from './cutting.ts';
import { chosenDeck, condition, type Deck, deckNamed, FAMILIES, type Family, familyOf, FRENCH, isOpen, saveDeck } from './decks.ts';
import { element, make } from './dom.ts';
import { savedGrant, saveLeft } from './memory.ts';
import { modal } from './modal.ts';
import { here } from './social/awaited.ts';
import { me, refreshMe, watchMe } from './social/me.ts';
import { tell } from './visits.ts';

const WISH_KEY = 'scala40-wish';
const DRESSED = '.fan img, .card img, .pile img, #done img';
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 11h14v9H5ZM8 11V7.5a4 4 0 0 1 8 0V11"/></svg>';

function streak(): Streak | null {
  if (savedGrant() === null) return null;
  return me()?.streak ?? { days: 0, best: 0 };
}

export function tellDeck(act: DeckAct, { folder }: Deck): void {
  tell('deck', `${act} ${folder}`);
}

export function whenBack(act: () => void): void {
  addEventListener('pageshow', ({ persisted }) => { if (persisted) act(); });
}

function redraw(images: Iterable<HTMLImageElement>, deckFor: (shown: Deck) => Deck): void {
  for (const image of images) {
    const { pathname } = new URL(image.src);
    const [, folder, ...path] = pathname.split('/');
    const file = path.at(-1);
    const shown = deckNamed(folder ?? null);
    if (shown === null || file === undefined) continue;
    const cut = image.closest<HTMLElement>('[data-cut]')?.dataset.cut;
    const address = cardAddress(deckFor(shown), file.replace('.webp', ''), CUTS.find(known => known === cut) ?? 'hand');
    const source = image.closest('picture')?.querySelector('source') ?? null;
    if (address === (source !== null && onPhone() ? source.srcset : pathname)) continue;
    source?.remove();
    image.src = address;
  }
}

function dress(): void {
  redraw(document.querySelectorAll<HTMLImageElement>(DRESSED), deck => chosenDeck(familyOf(deck)));
}

export function wireDress(): void {
  dress();
  whenBack(dress);
}

function reread(): void {
  refreshMe().catch((error: unknown) => { console.error(error); });
}

export function wear(deck: Deck): void {
  sessionStorage.removeItem(WISH_KEY);
  if (deck !== chosenDeck(familyOf(deck))) tellDeck('chosen', deck);
  saveDeck(deck);
  dress();
}

export function sample(deck: Deck): HTMLSpanElement {
  const { samples, height } = familyOf(deck);
  const trio = make('span', 'trio', '');
  trio.ariaHidden = 'true';
  trio.append(...samples.map(card => {
    const image = make('img', '', '');
    image.alt = '';
    image.width = 300;
    image.height = height;
    image.src = cardAddress(deck, card, 'hand');
    return image;
  }));
  return trio;
}

function labelOf({ folder }: Deck): string {
  return `mazzo ${folder}`;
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
  saveLeft(here());
  location.assign('/accedi');
}

function grantWish(): void {
  const wished = deckNamed(sessionStorage.getItem(WISH_KEY));
  if (wished === null || savedGrant() === null) return;
  if (isOpen(wished, streak())) wear(wished);
  else if (me() === null) reread();
  else sessionStorage.removeItem(WISH_KEY);
}

function mark(deck: Deck, place: HTMLElement): void {
  const family = familyOf(deck).decks.map(labelOf);
  for (const button of place.querySelectorAll('button')) {
    if (family.includes(button.dataset.label ?? '')) button.ariaPressed = String(button.dataset.label === labelOf(deck));
  }
}

function choice(deck: Deck, place: HTMLElement): HTMLLIElement {
  const known = streak();
  const chosen = deck === chosenDeck(familyOf(deck));
  const open = isOpen(deck, known) || chosen;
  const button = make('button', '', '');
  button.type = 'button';
  button.dataset.label = labelOf(deck);
  button.ariaPressed = String(chosen);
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
    mark(deck, place);
  });
  const item = make('li', '', '');
  item.append(button);
  return item;
}

function wholeness(place: HTMLElement): HTMLParagraphElement {
  const line = make('p', 'switch', '');
  line.role = 'radiogroup';
  line.ariaLabel = 'disegno delle carte';
  const choices = [{ whole: false, name: 'per telefono' }, { whole: true, name: 'intere' }].map(({ whole, name }) => {
    const radio = make('input', '', '');
    radio.type = 'radio';
    radio.name = 'whole';
    radio.autocomplete = 'off';
    radio.defaultChecked = whole === savedWhole();
    radio.addEventListener('change', () => {
      saveWhole(whole);
      for (const choice of choices) choice.radio.defaultChecked = choice.radio === radio;
      dress();
      redraw(place.querySelectorAll<HTMLImageElement>('.trio img'), deck => deck);
    });
    const label = make('label', '', '');
    label.append(radio, make('span', '', name));
    return { radio, label };
  });
  line.append(...choices.map(({ label }) => label));
  return line;
}

export function renderDecks(place: HTMLElement, families: readonly Family[]): void {
  const decks = families.flatMap(family => family.decks);
  const lists = [...new Set(decks.map(({ region }) => region))].flatMap(region => {
    const list = make('ul', 'decks', '');
    list.ariaLabel = region;
    list.append(...decks.filter(deck => deck.region === region).map(deck => choice(deck, place)));
    const sized = onPhone() && decks.some(deck => deck.region === region && FRENCH.decks.includes(deck));
    return [make('h3', '', region), ...(sized ? [wholeness(place)] : []), list];
  });
  if (lists.length === place.children.length && lists.every((list, index) => list.isEqualNode(place.children[index] ?? null))) return;
  const focused = [...place.querySelectorAll<HTMLElement>('button, input')].findIndex(control => control === document.activeElement);
  place.replaceChildren(...lists);
  if (focused >= 0) place.querySelectorAll<HTMLElement>('button, input')[focused]?.focus({ preventScroll: true });
}

export function wireWishes(): void {
  watchMe(known => { if (known !== null) grantWish(); });
  grantWish();
  whenBack(grantWish);
}

export function dealtFamily(): Family | null {
  const button = document.getElementById('change-deck');
  if (button === null) return null;
  const family = FAMILIES.find(({ name }) => name === button.dataset.family);
  if (family === undefined) throw new Error('the page deals an unknown family of cards');
  return family;
}

export function tellPlayed(): void {
  const family = dealtFamily();
  if (family !== null) tellDeck('played', chosenDeck(family));
}

export function wireDecks(note: string | null): void {
  wireDress();
  wireWishes();
  const family = dealtFamily();
  if (family === null) return;
  const place = make('div', '', '');
  const dialog = modal('choosing', 'cambia aspetto carte', 'chiudi i mazzi', [place, ...(note === null ? [] : [make('p', 'quiet small', note)])]);
  watchMe(() => { if (dialog.open) renderDecks(place, [family]); });
  element('change-deck', HTMLButtonElement).addEventListener('click', () => {
    renderDecks(place, [family]);
    dialog.showModal();
    reread();
  });
}
