import { blankRound, blankSheet, isBlank, type Tally, totalsOf, winnerOf, worth } from '../../burraco/reckoning.ts';
import { record, reopen } from '../../game/ledger.ts';
import { element, show } from '../dom.ts';
import { button, fillName, fillPoints, input, keep, onPoints, write } from './keep.ts';
import { negative } from '../signed.ts';
import { burracoSheet } from './saved.ts';

const COUNTED = ['clean', 'half', 'dirty'] as const;
const TYPED = ['laid', 'held'] as const;
const TICKED = ['closed', 'potless'] as const;
const SIDES = [0, 1] as const;
const NAMES = ['noi', 'loro'] as const;

const { change } = keep({
  key: 'burraco-scorekeeper',
  read: burracoSheet,
  first: () => blankSheet(['', '']),
  renewed: ({ names }) => blankSheet(names),
  isBlank,
  record: current => { record(current, isBlank, blankRound); },
  winner: ({ names, rounds }) => {
    const winner = SIDES.find(side => side === winnerOf(rounds));
    return winner === undefined ? null : `vittoria: ${names[winner].trim() || NAMES[winner]}`;
  },
  lines: ({ rounds }) => rounds.map((round, index) => ({ label: `mano ${String(index + 1)}`, undo: index === rounds.length - 1 ? { id: 'correct', label: 'correggi', act: reopen } : null, points: round.map(worth) })),
  render: ({ names, rounds, draft }) => {
    for (const side of SIDES) fillName(`name-${String(side)}`, names[side]);
    totalsOf(rounds).forEach((total, side) => { write(`total-${String(side)}`, negative(total)); });
    draft.forEach(renderTally);
    element('current', HTMLElement).textContent = `mano ${String(rounds.length + 1)}`;
    show('draft', winnerOf(rounds) === null);
  },
});

function renderTally(tally: Tally, side: number): void {
  for (const key of COUNTED) {
    write(`${key}-${String(side)}`, String(tally[key]));
    button(`${key}-${String(side)}-less`).disabled = tally[key] === 0;
  }
  for (const key of TYPED) fillPoints(`${key}-${String(side)}`, tally[key]);
  for (const key of TICKED) input(`${key}-${String(side)}`).checked = tally[key];
  write(`round-${String(side)}`, negative(worth(tally)));
}

function wireSide(side: 0 | 1): void {
  for (const key of COUNTED) {
    button(`${key}-${String(side)}-less`).addEventListener('click', () => { change(({ draft }) => { draft[side][key] -= 1; }); });
    button(`${key}-${String(side)}-more`).addEventListener('click', () => { change(({ draft }) => { draft[side][key] += 1; }); });
  }
  for (const key of TYPED) onPoints(`${key}-${String(side)}`, points => { change(({ draft }) => { draft[side][key] = points; }); });
  for (const key of TICKED) {
    const box = input(`${key}-${String(side)}`);
    box.addEventListener('change', () => {
      change(({ draft }) => {
        draft[side][key] = box.checked;
        if (key === 'closed' && box.checked) draft[side === 0 ? 1 : 0].closed = false;
      });
    });
  }
  const field = input(`name-${String(side)}`);
  field.addEventListener('input', () => { change(({ names }) => { names[side] = field.value; }); });
}

for (const side of SIDES) wireSide(side);
