import { make } from '../dom.ts';

export interface Side {
  readonly shown: readonly HTMLElement[];
  readonly won: boolean;
  readonly lost: boolean;
}

export interface Tie {
  readonly sides: readonly [Side, Side];
  readonly below: readonly HTMLElement[];
}

export interface Column {
  readonly title: string;
  readonly ties: readonly Tie[];
  readonly third: Tie | null;
}

const ROUNDS = ['finale', 'semifinali', 'quarti di finale', 'ottavi di finale', 'sedicesimi di finale'];

export function roundName(left: number): string {
  return ROUNDS[left] ?? 'primo turno';
}

export function drawSide({ shown, won, lost }: Side): HTMLElement {
  const line = make('div', 'side', '');
  line.append(...shown);
  line.classList.toggle('won', won);
  line.classList.toggle('lost', lost);
  return line;
}

export function drawTie({ sides, below }: Tie): HTMLLIElement {
  const tie = make('li', 'tie', '');
  const box = make('div', 'pair', '');
  box.append(...sides.map(drawSide));
  tie.append(box);
  if (below.length > 0) {
    const under = make('p', 'under', '');
    under.append(...below);
    tie.append(under);
  }
  return tie;
}

export function drawBracket(columns: readonly Column[]): HTMLElement {
  const bracket = make('div', 'bracket', '');
  bracket.append(...columns.map(({ title, ties, third }) => {
    const round = make('section', 'round', '');
    const list = make('ol', '', '');
    list.append(...ties.map(drawTie));
    round.append(make('h2', '', title), list);
    if (third !== null) {
      const small = make('ol', 'third', '');
      small.append(drawTie(third));
      round.append(make('h2', 'third', 'terzo posto'), small);
    }
    return round;
  }));
  return bracket;
}
