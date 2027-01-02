import { present } from '../game/errors.ts';
import type { GameName } from '../game/rules.ts';
import { plain } from '../game/french.ts';
import { card } from '../game/neapolitan.ts';
import { card as tarot, TRUMP } from '../tarocchino/cards.ts';
import type { AnyTable } from '../views.ts';
import type { Choice } from './report.ts';

const HEAVY: readonly number[] = [1, 3];
const TAKING = 1;
const OFFERED: readonly string[] = ['offer', 'change'];
type Read = (id: number) => { readonly suit: number };

const READERS: ReadonlyMap<GameName, Read> = new Map<GameName, Read>([['peppa-tencia', plain], ['belote', plain], ['tarocchino', tarot], ['terziglio-bolognese', tarot]]);
const BIDS: ReadonlyMap<GameName, string> = new Map([['bestia', 'entrare'], ['sette-e-mezzo', 'carta'], ['briscola-in-5', 'chiamare'], ['terziglio', 'chiamare'], ['terziglio-bolognese', 'chiamare'], ['belote', 'chiamare']]);

function moved(choices: readonly Choice[]): Choice {
  return present(choices.find(({ grade }) => grade === 'best'), 'no choice is the best');
}

function heavy(id: number): boolean {
  return HEAVY.includes(card(id).rank);
}

function thrown(table: AnyTable, id: number): string {
  if (!('trick' in table)) return 'giocare';
  if (table.trick.length === 0) return 'uscire';
  if (table.game === 'briscola') return briscola(table.trump, id);
  if (table.game === 'briscola-in-5' && table.called !== null) return briscola(table.called, id);
  const answering = follows(table.trick.map(({ card: laid }) => laid), id, READERS.get(table.game) ?? card);
  if (!answering && ((table.game === 'belote' && plain(id).suit === table.trump) || ((table.game === 'tarocchino' || table.game === 'terziglio-bolognese') && tarot(id).suit === TRUMP))) return 'briscole';
  return answering ? 'rispondere' : 'scartare';
}

function follows([lead]: readonly number[], id: number, read: Read): boolean {
  return lead !== undefined && read(lead).suit === read(id).suit;
}

function briscola(trump: number, id: number): string {
  if (follows([trump], id, card)) return 'briscole';
  return heavy(id) ? 'carichi' : 'lasciare';
}

function laid(table: AnyTable, cards: readonly number[]): string {
  if ('lying' in table && table.lying.length === 0) return 'vuota';
  return cards.length > TAKING ? 'prendere' : 'lasciare';
}

function offered(choices: readonly Choice[]): string | null {
  return choices.find(({ move }) => OFFERED.includes(move.type))?.move.type ?? null;
}

function staked({ game }: AnyTable, choices: readonly Choice[]): string {
  return choices.some(({ move }) => move.type === 'check') ? 'parola' : BIDS.get(game) ?? 'puntare';
}

export function decisionOf(table: AnyTable, choices: readonly Choice[]): string {
  const { move: { type, cards } } = moved(choices);
  const [first] = cards;
  if (type === 'throw' && first !== undefined) return thrown(table, first);
  if (type === 'lay' && 'lying' in table) return laid(table, cards);
  switch (type) {
    case 'lay':
    case 'stage':
    case 'attach': return 'calare';
    case 'draw': return 'pescare';
    case 'take': return 'raccogliere';
    case 'discard': return 'scarto';
    case 'claim': return choices.some(({ move }) => move.type === 'doubt') ? 'fidarsi' : 'calare';
    case 'doubt': return 'dubitare';
    case 'more': return 'carta';
    case 'keep':
    case 'switch': return 'monte';
    case 'knock': return 'bussare';
    case 'rest':
    case 'barter': return choices.some(({ move }) => move.type === 'knock') ? 'cambiare' : 'ultimo';
    case 'accept':
    case 'allow':
    case 'bid':
    case 'call': return 'chiamare';
    case 'check': return 'parola';
    case 'pass': return offered(choices) ?? staked(table, choices);
    case 'stay':
    case 'enter':
    case 'raise': return staked(table, choices);
    default: return type;
  }
}
