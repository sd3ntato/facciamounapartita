import { isStarted } from '../../game/ledger.ts';
import { blankSheet, canReturn, FEWEST, giveBack, isBlank, LIMITS, MOST, progressOf, record, reopen, seat, type Sheet, standingOf, withdraw } from '../../scala40/reckoning.ts';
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
  record,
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

function lines(current: Sheet): Line<Sheet>[] {
  const { rounds } = current;
  const steps = progressOf(current);
  const lastHand = rounds.map(({ back }) => back).lastIndexOf(null);
  return rounds.map(({ back }, index): Line<Sheet> => {
    const before = steps[index] ?? [];
    const points = (steps[index + 1] ?? []).map((total, player) => total - (before[player] ?? 0));
    if (back !== null) return { label: 'rientro', undo: index === rounds.length - 1 ? { id: 'withdraw', label: 'togli', act: withdraw } : null, points };
    const hand = rounds.slice(0, index + 1).filter(round => round.back === null).length;
    return { label: `mano ${String(hand)}`, undo: index === lastHand ? { id: 'correct', label: 'correggi', act: reopen } : null, points };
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
  element('current', HTMLElement).textContent = winners.length > 0 ? '' : `mano ${String(rounds.filter(({ back }) => back === null).length + 1)}`;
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
