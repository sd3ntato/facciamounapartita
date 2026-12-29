import { allWon, type Deck, decksWon } from './decks.ts';
import { dealtFamily, sample, tellDeck, wear } from './decking.ts';
import { element, make, show } from './dom.ts';
import { savedGrant } from './memory.ts';
import { me, refreshMe, watchMe } from './social/me.ts';
import { changed } from './store.ts';

const COUNTED = 1500;

let before: number | null = null;
let won: readonly Deck[] = [];
let worn = false;
let asked = false;

export function forgetPrize(): void {
  if (!element('prize', HTMLElement).hidden) won = [];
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
  const days = won[0]?.days;
  if (!over || days === undefined) {
    show('prize', false);
    return;
  }
  const decks = won;
  if (!place.hidden && place.dataset.days === String(days) && place.dataset.worn === String(worn)) return;
  if (place.hidden) for (const deck of decks) tellDeck('won', deck);
  place.dataset.days = String(days);
  place.dataset.worn = String(worn);
  const line = make('p', '', 'hai sbloccato le ');
  line.append(...decks.flatMap((deck, index) => [...(index === 0 ? [] : [' e le ']), make('b', '', `${deck.region} ${deck.name}`)]));
  const why = make('p', 'quiet small', `hai giocato ${String(days)} giorni di fila${dealtFamily() === null ? ', le trovi negli altri giochi' : ''}`);
  const use = make('button', '', worn ? 'fatto' : 'usale');
  use.type = 'button';
  use.disabled = worn;
  use.dataset.label = `usa ${decks.map(({ folder }) => folder).join(' ')}`;
  use.addEventListener('click', () => {
    decks.forEach(wear);
    worn = true;
    changed();
  });
  const samples = make('div', 'samples', '');
  samples.append(...decks.map(sample));
  place.replaceChildren(samples, line, why, use);
  show('prize', true);
}

export function wirePrize(): void {
  watchMe(known => {
    const streak = known?.streak ?? null;
    const gained = streak === null || before === null ? [] : decksWon(before, streak);
    if (gained.length > 0) won = gained;
    before = streak?.best ?? null;
    if (won.length > 0) changed();
  });
}
