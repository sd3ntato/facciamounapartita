import { type Advice, alike, called, type Naming, told } from '../game/advice.ts';
import { cardsOf } from '../game/laid.ts';
import { arranged, fullest } from './decide.ts';
import type { Play } from './moves.ts';
import { sound } from './play.ts';
import type { TableView } from './table.ts';

export function suggested(table: TableView, seat: number): Play {
  const { hand, settled, draft } = table;
  if (hand === null) throw new Error('there is no hand to advise');
  const laid = cardsOf(settled).length;
  const target = fullest(table, hand);
  const best = target.flat().length;
  const now = cardsOf(draft).length;
  if (now > laid && now >= best && sound(draft)) return { type: 'done' };
  if (now === laid && best === laid) return { type: 'draw' };
  return { type: 'stage', groups: arranged(table, target, { own: seat, watching: [] }), live: false };
}

export function advise(table: TableView, seat: number, naming: Naming): Advice {
  const move = suggested(table, seat);
  if (move.type === 'draw') return { text: 'pesca dal mazzo', cards: [], spot: 'stock' };
  if (move.type === 'done') return told('finisci il turno', []);
  const used = cardsOf(move.groups);
  const stray = cardsOf(table.draft).filter(id => !used.includes(id));
  if (stray.length > 0) return told(`riprendi in mano ${called(stray, naming)}`, stray);
  const missing = move.groups.find(group => !table.draft.some(other => alike(other, group)));
  if (missing === undefined) throw new Error('the advice is to lay what is already laid');
  return told('metti insieme sul tavolo le carte segnate', missing.cards);
}
