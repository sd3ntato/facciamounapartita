import { isDropped, isStarted, type Ledger, record } from '../../game/ledger.ts';
import { element, make, show } from '../dom.ts';
import { wireVisits } from '../visits.ts';

const ASKING = 4000;

export interface Line {
  readonly label: string;
  readonly undo: string;
  readonly points: readonly number[];
}

interface Keeping<T, S extends Ledger<T>> {
  readonly key: string;
  readonly read: (value: unknown) => S;
  readonly first: () => S;
  readonly renewed: (sheet: S) => S;
  readonly isBlank: (round: T) => boolean;
  readonly blank: (sheet: S) => T;
  readonly reopen: (sheet: S) => void;
  readonly winner: (sheet: S) => string | null;
  readonly lines: (sheet: S) => Line[];
  readonly render: (sheet: S) => void;
}

export interface Kept<S> {
  readonly sheet: () => S;
  readonly change: (alter: (sheet: S) => void) => void;
}

export function signed(points: number): string {
  return points < 0 ? `−${String(-points)}` : String(points);
}

export function input(id: string): HTMLInputElement {
  return element(id, HTMLInputElement);
}

export function button(id: string): HTMLButtonElement {
  return element(id, HTMLButtonElement);
}

export function write(id: string, text: string): void {
  element(id, HTMLOutputElement).textContent = text;
}

export function fillName(id: string, name: string): void {
  if (input(id).value !== name) input(id).value = name;
}

export function fillPoints(id: string, points: number): void {
  const field = input(id);
  if (Number(field.value) !== points || (points === 0 && field !== document.activeElement)) field.value = points === 0 ? '' : String(points);
}

export function onPoints(id: string, typed: (points: number) => void): void {
  const field = input(id);
  field.addEventListener('input', () => {
    if (/\D/u.test(field.value)) field.value = field.value.replace(/\D/gu, '');
    typed(Number(field.value));
  });
}

export function keep<T, S extends Ledger<T>>(keeping: Keeping<T, S>): Kept<S> {
  wireVisits();
  let sheet = opened();
  let asked: number | null = null;

  function opened(): S {
    const text = localStorage.getItem(keeping.key);
    if (text === null) return keeping.first();
    try {
      return keeping.read(JSON.parse(text));
    } catch (error) {
      reportError(error);
      return keeping.first();
    }
  }

  function row({ label, undo, points }: Line, last: boolean): HTMLElement[] {
    const name = make('span', 'label', label);
    if (last) {
      const correct = make('button', 'link', undo);
      correct.type = 'button';
      correct.id = 'correct';
      correct.addEventListener('click', () => { change(keeping.reopen); });
      name.append(correct);
    }
    return [name, ...points.map(own => make('span', '', signed(own)))];
  }

  function render(): void {
    const winner = keeping.winner(sheet);
    const lines = keeping.lines(sheet);
    const dropped = isDropped(sheet, keeping.isBlank);
    element('rounds', HTMLElement).replaceChildren(...lines.flatMap((line, index) => row(line, index === lines.length - 1)));
    button('add').disabled = keeping.isBlank(sheet.draft) && !dropped;
    button('add').textContent = dropped ? 'togli la mano' : 'segna la mano';
    element('won', HTMLElement).textContent = winner;
    show('won', winner !== null);
    show('add', winner === null);
    show('restart', isStarted(sheet) && asked === null);
    show('sure', isStarted(sheet) && asked !== null);
    keeping.render(sheet);
  }

  function ask(asking: boolean): void {
    if (asked !== null) clearTimeout(asked);
    asked = asking ? window.setTimeout(() => { ask(false); render(); }, ASKING) : null;
  }

  function change(alter: (sheet: S) => void): void {
    ask(false);
    alter(sheet);
    localStorage.setItem(keeping.key, JSON.stringify(sheet));
    render();
  }

  button('add').addEventListener('click', () => {
    change(() => { record(sheet, keeping.isBlank, () => keeping.blank(sheet)); });
    scrollTo({ top: 0 });
  });
  button('restart').addEventListener('click', () => {
    ask(true);
    render();
  });
  button('erase').addEventListener('click', () => {
    change(() => { sheet = keeping.renewed(sheet); });
  });
  button('print').addEventListener('click', () => { print(); });
  addEventListener('storage', ({ key }) => {
    if (key !== keeping.key && key !== null) return;
    sheet = opened();
    render();
  });
  queueMicrotask(render);
  return { sheet: () => sheet, change };
}
