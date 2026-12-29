import type { Shuffle } from '../../game/random.ts';
import { shuffled } from '../../game/random.ts';
import { tellDeck } from '../decking.ts';
import { chosenDeck } from '../decks.ts';
import { element, show } from '../dom.ts';
import { tell } from '../visits.ts';
import { type Match, savedMatch, saveMatch } from './saved.ts';

export interface Solitaire<Table, Move> {
  readonly name: 'solitaire' | 'pyramid';
  readonly cards: readonly number[];
  readonly dealt: (shuffle: Shuffle) => number[];
  readonly laidOut: (deck: readonly number[]) => Table;
  readonly moved: (table: Table, move: Move) => Table;
  readonly moveOf: (value: unknown) => Move;
  readonly isWon: (table: Table) => boolean;
  readonly isStuck: (table: Table) => boolean;
  readonly render: (table: Table) => void;
}

export interface Playing<Table, Move> {
  readonly table: () => Table;
  readonly play: (move: Move) => void;
}

function refocus(held: Element | null): void {
  if (!(held instanceof HTMLButtonElement)) return;
  const buttons = [held, ...element('table', HTMLElement).querySelectorAll('button'), element('another', HTMLButtonElement)];
  buttons.find(button => button.isConnected && !button.disabled)?.focus({ preventScroll: true });
}

export function playing<Table, Move>({ name, cards, dealt, laidOut, moved, moveOf, isWon, isStuck, render }: Solitaire<Table, Move>): Playing<Table, Move> {
  const tableOf = ({ deck, moves }: Match<Move>): Table => moves.reduce(moved, laidOut(deck));
  const fresh = (): Match<Move> => {
    const dealing = { deck: dealt(shuffled), moves: [], begun: false };
    saveMatch(name, dealing);
    return dealing;
  };
  const opened = (): Match<Move> => {
    try {
      const saved = savedMatch(name, cards, moveOf);
      if (saved !== null) tableOf(saved);
      return saved ?? fresh();
    } catch (error) {
      reportError(error);
      return fresh();
    }
  };
  let match = opened();
  let table = tableOf(match);
  const paint = (): void => {
    const won = isWon(table);
    const held = document.activeElement;
    render(table);
    element('end', HTMLElement).textContent = won ? `hai vinto in ${String(match.moves.length)} mosse` : isStuck(table) ? 'non ci sono più mosse' : '';
    element('undo', HTMLButtonElement).disabled = match.moves.length === 0 || won;
    element('restart', HTMLButtonElement).disabled = match.moves.length === 0;
    show('table', true);
    refocus(held);
  };
  const change = (next: Match<Move>): void => {
    match = next;
    table = tableOf(match);
    saveMatch(name, match);
    paint();
  };
  element('undo', HTMLButtonElement).addEventListener('click', () => { change({ ...match, moves: match.moves.slice(0, -1) }); });
  element('restart', HTMLButtonElement).addEventListener('click', () => { change({ ...match, moves: [] }); });
  element('another', HTMLButtonElement).addEventListener('click', () => { change(fresh()); });
  paint();
  return {
    table: () => table,
    play: move => {
      if (!match.begun) {
        tell('click', `${name}-begun`);
        tellDeck('played', chosenDeck());
      }
      change({ ...match, moves: [...match.moves, move], begun: true });
      if (isWon(table)) tell('click', `${name}-won`);
    },
  };
}
