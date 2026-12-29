import { allWon, type Deck, deckWon } from './decks.ts';
import { changeable, sample, tellDeck, wear } from './decking.ts';
import { element, make, show } from './dom.ts';
import { savedGrant } from './memory.ts';
import { me, refreshMe, watchMe } from './social/me.ts';
import { changed } from './store.ts';

const COUNTED = 1500;

let before: number | null = null;
let won: Deck | null = null;
let worn = false;
let asked = false;

export function forgetPrize(): void {
  if (!element('prize', HTMLElement).hidden) won = null;
  show('prize', false);
  worn = false;
  asked = false;
}

function ask(): void {
  asked = true;
  const known = me();
  if (savedGrant() === null || (known !== null && allWon(known.streak))) return;
  setTimeout(() => { refreshMe().catch((error: unknown) => { console.error(error); }); }, COUNTED);
}

export function renderPrize(over: boolean): void {
  if (over && !asked) ask();
  const place = element('prize', HTMLElement);
  if (!over || won === null) {
    show('prize', false);
    return;
  }
  if (!place.hidden && place.dataset.deck === won.folder && place.dataset.worn === String(worn)) return;
  const deck = won;
  if (place.hidden) tellDeck('won', deck);
  place.dataset.deck = deck.folder;
  place.dataset.worn = String(worn);
  const line = make('p', '', 'hai sbloccato le ');
  line.append(make('b', '', `${deck.region} ${deck.name}`));
  const why = make('p', 'quiet small', `hai giocato ${String(deck.days)} giorni di fila`);
  const use = make('button', '', worn ? 'fatto' : 'usale');
  use.type = 'button';
  use.disabled = worn;
  use.dataset.label = `usa ${deck.folder}`;
  use.addEventListener('click', () => {
    wear(deck);
    worn = true;
    changed();
  });
  place.replaceChildren(sample(deck), line, why, use);
  if (!changeable()) place.append(make('p', 'quiet small', 'le trovi nei giochi con le carte italiane'));
  show('prize', true);
}

export function wirePrize(): void {
  watchMe(known => {
    const streak = known?.streak ?? null;
    if (streak !== null && before !== null) won = deckWon(before, streak) ?? won;
    before = streak?.best ?? null;
    if (won !== null) changed();
  });
}
