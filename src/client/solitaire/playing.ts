import { shuffled } from '../../game/random.ts';
import { deckOfDay, type Puzzle, type SolitaireName, writtenMoves } from '../../solitaire/puzzle.ts';
import { tellPlayed } from '../decking.ts';
import { element, show } from '../dom.ts';
import { tell } from '../visits.ts';
import { wireDaily } from './daily.ts';
import { wireGuide } from '../guide.ts';
import { type Match, savedMatch, saveMatch } from './saved.ts';

export interface Solitaire<Table, Move> {
  readonly name: 'solitaire' | 'pyramid' | 'spider';
  readonly slot: () => SolitaireName;
  readonly puzzle: () => Puzzle<Table, Move>;
  readonly moveOf: (value: unknown) => Move;
  readonly render: (table: Table) => void;
}

export interface Playing<Table, Move> {
  readonly table: () => Table;
  readonly play: (move: Move) => void;
  readonly reopen: () => void;
}

function refocus(held: Element | null): void {
  if (!(held instanceof HTMLButtonElement)) return;
  const buttons = [held, ...element('table', HTMLElement).querySelectorAll('button'), element('another', HTMLButtonElement)];
  buttons.find(button => button.isConnected && !button.disabled)?.focus({ preventScroll: true });
}

export function playing<Table, Move>({ name, slot, puzzle, moveOf, render }: Solitaire<Table, Move>): Playing<Table, Move> {
  let day: string | null = null;
  const place = (): string => (day === null ? slot() : `${slot()}-day`);
  const tableOf = ({ deck, moves }: Match<Move>): Table => moves.reduce(puzzle().moved, puzzle().laidOut(deck));
  const fresh = (): Match<Move> => {
    const dealing = { deck: day === null ? puzzle().dealt(shuffled) : deckOfDay(puzzle(), slot(), day), moves: [], begun: false };
    saveMatch(place(), dealing);
    return dealing;
  };
  const current = ({ deck }: Match<Move>): boolean => day === null || deck.join() === deckOfDay(puzzle(), slot(), day).join();
  const opened = (): Match<Move> => {
    try {
      const saved = savedMatch(place(), puzzle().cards, moveOf);
      if (saved !== null) tableOf(saved);
      return saved === null || !current(saved) ? fresh() : saved;
    } catch (error) {
      reportError(error);
      return fresh();
    }
  };
  let match = opened();
  let table = tableOf(match);
  const paint = (): void => {
    const won = puzzle().isWon(table);
    const held = document.activeElement;
    render(table);
    element('end', HTMLElement).textContent = won ? `hai vinto in ${String(match.moves.length)} mosse` : puzzle().isStuck(table) ? 'non ci sono più mosse' : '';
    element('undo', HTMLButtonElement).disabled = match.moves.length === 0 || won;
    element('restart', HTMLButtonElement).disabled = match.moves.length === 0;
    show('another', day === null);
    show('table', true);
    refocus(held);
  };
  const turnTo = (next: Match<Move>): void => {
    match = next;
    table = tableOf(match);
    paint();
  };
  const change = (next: Match<Move>): void => {
    saveMatch(place(), next);
    turnTo(next);
  };
  const daily = wireDaily(slot, chosen => {
    day = chosen;
    turnTo(opened());
  });
  element('undo', HTMLButtonElement).addEventListener('click', () => { change({ ...match, moves: match.moves.slice(0, -1) }); });
  element('restart', HTMLButtonElement).addEventListener('click', () => { change({ ...match, moves: [] }); });
  element('another', HTMLButtonElement).addEventListener('click', () => { change(fresh()); });
  paint();
  wireGuide(name);
  return {
    table: () => table,
    reopen: () => {
      turnTo(opened());
      daily.look();
    },
    play: move => {
      if (!match.begun) {
        tell('click', `${name}-begun`);
        tellPlayed();
      }
      change({ ...match, moves: [...match.moves, move], begun: true });
      if (!puzzle().isWon(table)) return;
      tell('click', `${name}-won`);
      if (day !== null) daily.won(day, writtenMoves(puzzle(), match.moves));
    },
  };
}
