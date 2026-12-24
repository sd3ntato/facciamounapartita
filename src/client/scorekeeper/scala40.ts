import { isStarted } from '../../game/ledger.ts';
import { blankLoss, blankSheet, canReturn, FEWEST, giveBack, isBlank, LIMITS, MOST, reopen, seat, type Sheet, standingOf } from '../../scala40/reckoning.ts';
import { element, make, show } from '../dom.ts';
import { button, fillName, fillPoints, input, keep, type Line, onPoints, write } from './keep.ts';
import { scala40Sheet } from './saved.ts';

const PLAYERS = 4;
const SEATS = Array.from({ length: MOST }, (_, player) => player);

const { change } = keep({
  key: 'scala40-scorekeeper',
  read: scala40Sheet,
  first: () => blankSheet(PLAYERS, LIMITS[0]),
  renewed: ({ names, limit }) => ({ ...blankSheet(names.length, limit), names }),
  isBlank,
  blank: ({ names }) => blankLoss(names.length),
  reopen,
  winner: current => {
    const { winners } = standingOf(current);
    return winners.length === 0 ? null : `vittoria: ${winners.map(player => called(current, player)).join(' e ')}`;
  },
  lines,
  render,
});

function called({ names }: Sheet, player: number): string {
  return (names[player] ?? '').trim() || `giocatore ${String(player + 1)}`;
}

function lines({ rounds }: Sheet): Line[] {
  let hand = 0;
  return rounds.map(({ points, back }): Line => {
    if (back) return { label: 'rientro', undo: 'togli', points };
    hand += 1;
    return { label: `mano ${String(hand)}`, undo: 'correggi', points };
  });
}

function render(current: Sheet): void {
  const { names, limit, rounds, draft } = current;
  const { totals, out, winners } = standingOf(current);
  for (const player of SEATS) {
    const id = String(player);
    show(`player-${id}`, player < names.length);
    fillName(`name-${id}`, names[player] ?? '');
    write(`total-${id}`, String(totals[player] ?? 0));
    fillPoints(`points-${id}`, draft.points[player] ?? 0);
    const gone = out[player] === true;
    element(`player-${id}`, HTMLElement).classList.toggle('gone', gone);
    show(`points-${id}`, winners.length === 0 && (!gone || draft.points[player] !== 0));
    show(`back-${id}`, winners.length === 0 && draft.points[player] === 0 && canReturn(current, player));
  }
  for (const known of LIMITS) button(`limit-${String(known)}`).ariaPressed = String(known === limit);
  write('players', String(names.length));
  button('players-less').disabled = names.length === FEWEST;
  button('players-more').disabled = names.length === MOST;
  show('seating', !isStarted(current));
  element('current', HTMLElement).textContent = winners.length > 0 ? '' : `mano ${String(rounds.filter(({ back }) => !back).length + 1)}`;
  const history = element('rounds', HTMLElement);
  history.style.setProperty('--players', String(names.length));
  if (rounds.length > 0) history.prepend(make('span', '', ''), ...names.map((_, player) => make('span', 'who', called(current, player))));
}

for (const player of SEATS) {
  const field = input(`name-${String(player)}`);
  field.addEventListener('input', () => { change(({ names }) => { names[player] = field.value; }); });
  onPoints(`points-${String(player)}`, points => { change(({ draft }) => { draft.points[player] = points; }); });
  button(`back-${String(player)}`).addEventListener('click', () => { change(current => { giveBack(current, player); }); });
}
for (const limit of LIMITS) button(`limit-${String(limit)}`).addEventListener('click', () => { change(current => { current.limit = limit; }); });
button('players-less').addEventListener('click', () => { change(current => { seat(current, current.names.length - 1); }); });
button('players-more').addEventListener('click', () => { change(current => { seat(current, current.names.length + 1); }); });
