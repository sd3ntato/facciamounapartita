import { shuffled } from '../../game/random.ts';
import { deckOfDay, type Puzzle, type SolitaireName, writtenMoves } from '../../solitaire/puzzle.ts';
import { tellPlayed } from '../decking.ts';
import { element, show } from '../dom.ts';
import { send, tell } from '../visits.ts';
import { wireDaily } from './daily.ts';
import { wireGuide } from '../guide.ts';
import { fillOutcome, hideOutcome, wireOutcome } from './outcome.ts';
import { beaten, savedRecord } from './record.ts';
import { type Match, savedMatch, saveMatch } from './saved.ts';

const PAUSE = 60_000;
const EVERY = 60_000;
const SECOND = 1000;

export interface Solitaire<Table, Move> {
  readonly name: 'solitaire' | 'pyramid' | 'spider';
  readonly title: () => string;
  readonly fan: () => readonly HTMLImageElement[];
  readonly slot: () => SolitaireName;
  readonly puzzle: () => Puzzle<Table, Move>;
  readonly moveOf: (value: unknown) => Move;
  readonly render: (table: Table) => void;
}

export interface Playing<Table, Move> {
  readonly table: () => Table;
  readonly play: (move: Move) => (() => void) | null;
  readonly reopen: () => void;
}

function refocus(held: Element | null): void {
  if (!(held instanceof HTMLButtonElement)) return;
  const buttons = [held, ...element('table', HTMLElement).querySelectorAll('button'), element('another', HTMLButtonElement)];
  buttons.find(button => button.isConnected && !button.disabled)?.focus({ preventScroll: true });
}

export function playing<Table, Move>({ name, title, fan, slot, puzzle, moveOf, render }: Solitaire<Table, Move>): Playing<Table, Move> {
  let day: string | null = null;
  const place = (): string => (day === null ? slot() : `${slot()}-day`);
  const tableOf = ({ deck, moves }: Match<Move>): Table => moves.reduce(puzzle().moved, puzzle().laidOut(deck));
  const fresh = (): Match<Move> => {
    const dealing = { deck: day === null ? puzzle().dealt(shuffled) : deckOfDay(puzzle(), slot(), day), moves: [], begun: false, spent: 0 };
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
  let touched = Date.now();
  let told = -Infinity;
  const paint = (): void => {
    const won = puzzle().isWon(table);
    const held = document.activeElement;
    render(table);
    element('end', HTMLElement).textContent = !won && puzzle().isStuck(table) ? 'non ci sono più mosse' : '';
    element('undo', HTMLButtonElement).disabled = match.moves.length === 0 || won;
    element('restart', HTMLButtonElement).disabled = match.moves.length === 0;
    show('another', day === null);
    show('table', true);
    refocus(held);
    hideOutcome();
  };
  const turnTo = (next: Match<Move>): void => {
    match = next;
    table = tableOf(match);
    paint();
  };
  const reveal = (detail: string): void => {
    fillOutcome({ title: title(), moves: match.moves.length, spent: match.spent, record: savedRecord(slot()), day, next: element(day === null ? 'another' : 'challenge', HTMLButtonElement) }, detail);
    show('outcome', true);
  };
  const reopen = (): void => {
    turnTo(opened());
    if (puzzle().isWon(table)) reveal('');
  };
  const spent = (): number | null => {
    const since = Date.now() - touched;
    touched += since;
    return match.spent === null ? null : match.spent + Math.max(0, Math.min(since, PAUSE));
  };
  const change = (next: Match<Move>): void => {
    saveMatch(place(), next);
    turnTo(next);
  };
  const daily = wireDaily(slot, chosen => {
    day = chosen;
    touched = Date.now();
    reopen();
  });
  element('undo', HTMLButtonElement).addEventListener('click', () => { change({ ...match, moves: match.moves.slice(0, -1), spent: spent() }); });
  element('restart', HTMLButtonElement).addEventListener('click', () => {
    touched = Date.now();
    change({ ...match, moves: [], spent: 0 });
  });
  element('another', HTMLButtonElement).addEventListener('click', () => {
    touched = Date.now();
    change(fresh());
  });
  reopen();
  wireOutcome(fan);
  wireGuide(name);
  return {
    table: () => table,
    reopen: () => {
      reopen();
      daily.look();
    },
    play: move => {
      if (!match.begun) {
        tell('click', `${name}-begun`);
        tellPlayed();
      }
      change({ ...match, moves: [...match.moves, move], begun: true, spent: spent() });
      if (!puzzle().isWon(table)) {
        if (touched - told > EVERY) {
          told = touched;
          send('playing', name, Math.round((match.spent ?? 0) / SECOND));
        }
        return null;
      }
      told = -Infinity;
      tell('click', `${name}-won`);
      if (day !== null) {
        show('placing', false);
        daily.won(day, writtenMoves(puzzle(), match.moves));
      }
      const won = match;
      const detail = beaten(slot(), won.moves.length);
      return () => { if (match === won) reveal(detail); };
    },
  };
}
