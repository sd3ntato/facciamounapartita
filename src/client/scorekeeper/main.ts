import { blankSheet, isBlank, isDropped, isStarted, record, reopen, type Round, type Sheet, type Tally, totalsOf, winnerOf, worth } from '../../burraco/reckoning.ts';
import { element, make, show } from '../dom.ts';
import { wireVisits } from '../visits.ts';
import { onSheetSaved, savedSheet, saveSheet } from './saved.ts';

const COUNTED = ['clean', 'half', 'dirty'] as const;
const TYPED = ['laid', 'held'] as const;
const TICKED = ['closed', 'potless'] as const;
const SIDES = [0, 1] as const;
const NAMES = ['noi', 'loro'] as const;
const ASKING = 4000;

wireVisits();
let sheet = opened();
let asked: number | null = null;

function opened(): Sheet {
  try {
    return savedSheet() ?? blankSheet(['', '']);
  } catch (error) {
    reportError(error);
    return blankSheet(['', '']);
  }
}

function input(id: string): HTMLInputElement {
  return element(id, HTMLInputElement);
}

function button(id: string): HTMLButtonElement {
  return element(id, HTMLButtonElement);
}

function write(id: string, text: string): void {
  element(id, HTMLOutputElement).textContent = text;
}

function signed(points: number): string {
  return points < 0 ? `−${String(-points)}` : String(points);
}

function fill(field: HTMLInputElement, text: string): void {
  if (field.value !== text) field.value = text;
}

function renderTally(tally: Tally, side: number): void {
  for (const key of COUNTED) {
    write(`${key}-${String(side)}`, String(tally[key]));
    button(`${key}-${String(side)}-less`).disabled = tally[key] === 0;
  }
  for (const key of TYPED) {
    const field = input(`${key}-${String(side)}`);
    if (Number(field.value) !== tally[key]) field.value = tally[key] === 0 ? '' : String(tally[key]);
  }
  for (const key of TICKED) input(`${key}-${String(side)}`).checked = tally[key];
  write(`round-${String(side)}`, signed(worth(tally)));
}

function renderRound(round: Round, index: number): HTMLElement[] {
  const label = make('span', 'label', `mano ${String(index + 1)}`);
  if (index === sheet.rounds.length - 1) {
    const correct = make('button', 'link', 'correggi');
    correct.type = 'button';
    correct.id = 'correct';
    correct.addEventListener('click', () => { change(() => { reopen(sheet); }); });
    label.append(correct);
  }
  return [label, ...round.map(tally => make('span', '', signed(worth(tally))))];
}

function render(): void {
  const winner = winnerOf(sheet.rounds);
  for (const side of SIDES) fill(input(`name-${String(side)}`), sheet.names[side]);
  totalsOf(sheet.rounds).forEach((total, side) => { write(`total-${String(side)}`, signed(total)); });
  sheet.draft.forEach(renderTally);
  element('current', HTMLElement).textContent = `mano ${String(sheet.rounds.length + 1)}`;
  button('add').disabled = isBlank(sheet.draft) && !isDropped(sheet);
  button('add').textContent = isDropped(sheet) ? 'togli la mano' : 'segna la mano';
  element('rounds', HTMLElement).replaceChildren(...sheet.rounds.flatMap(renderRound));
  element('won', HTMLElement).textContent = winner === null ? '' : `vittoria: ${SIDES.filter(side => side === winner).map(side => sheet.names[side].trim() || NAMES[side]).join('')}`;
  show('won', winner !== null);
  show('draft', winner === null);
  show('add', winner === null);
  show('restart', isStarted(sheet) && asked === null);
  show('sure', isStarted(sheet) && asked !== null);
}

function ask(asking: boolean): void {
  if (asked !== null) clearTimeout(asked);
  asked = asking ? window.setTimeout(() => { ask(false); render(); }, ASKING) : null;
}

function change(alter: () => void): void {
  ask(false);
  alter();
  saveSheet(sheet);
  render();
}

function wireSide(side: 0 | 1): void {
  for (const key of COUNTED) {
    button(`${key}-${String(side)}-less`).addEventListener('click', () => { change(() => { sheet.draft[side][key] -= 1; }); });
    button(`${key}-${String(side)}-more`).addEventListener('click', () => { change(() => { sheet.draft[side][key] += 1; }); });
  }
  for (const key of TYPED) {
    const field = input(`${key}-${String(side)}`);
    field.addEventListener('input', () => {
      if (/\D/u.test(field.value)) field.value = field.value.replace(/\D/gu, '');
      change(() => { sheet.draft[side][key] = Number(field.value); });
    });
  }
  for (const key of TICKED) {
    const box = input(`${key}-${String(side)}`);
    box.addEventListener('change', () => {
      change(() => {
        sheet.draft[side][key] = box.checked;
        if (key === 'closed' && box.checked) sheet.draft[side === 0 ? 1 : 0].closed = false;
      });
    });
  }
  const field = input(`name-${String(side)}`);
  field.addEventListener('input', () => { change(() => { sheet.names[side] = field.value; }); });
}

for (const side of SIDES) wireSide(side);
button('restart').addEventListener('click', () => {
  ask(true);
  render();
});
button('erase').addEventListener('click', () => {
  change(() => { sheet = blankSheet(sheet.names); });
});
onSheetSaved(() => {
  sheet = opened();
  render();
});
button('add').addEventListener('click', () => {
  change(() => { record(sheet); });
  scrollTo({ top: 0 });
});
button('print').addEventListener('click', () => { print(); });
render();
