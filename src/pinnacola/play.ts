import { GameError, present, refuse } from '../game/errors.ts';
import { isJoker } from '../game/french.ts';
import { remove } from '../game/hand.ts';
import { type Draft, lifted, place, stage, UNFIT } from '../game/laid.ts';
import type { Meld } from '../game/meld.ts';
import { meldsOf, sideOf } from '../game/sides.ts';
import { acting } from '../game/turns.ts';
import { swapJoker } from '../scala40/combine.ts';
import { extendMeld, isGrand, isPoker, makeMeld, pinnacolaOf } from './meld.ts';
import type { Play } from './moves.ts';
import { settle } from './score.ts';
import { type Game, playerAt } from './state.ts';

export const NEEDED = 'per chiudere servono una pinnacola e un poker';

export function closable(melds: readonly Meld[]): boolean {
  return melds.some(meld => pinnacolaOf(meld) !== null) && melds.some(isPoker);
}

export function stuck(hand: readonly number[], melds: readonly Meld[]): string | null {
  if (melds.some(isGrand)) return null;
  if (hand.length === 0) return 'devi tenere una carta da scartare';
  return hand.length === 1 && !closable(melds) ? `${NEEDED}: tieni almeno due carte` : null;
}

function draw(game: Game, seat: number): void {
  const player = acting(game, seat, 'draw');
  const id = game.stock.pop();
  if (id === undefined) throw new Error('the stock ran out during a hand');
  player.hand.push(id);
  game.phase = 'play';
}

function remember(game: Game): void {
  game.before ??= structuredClone(game);
}

function take(game: Game, seat: number, id: number): void {
  const player = acting(game, seat, 'draw');
  const from = game.pile.indexOf(id);
  refuse(from < 0, 'quella carta non è negli scarti');
  remember(game);
  player.hand.push(...game.pile.splice(from));
  game.must = [id];
  game.phase = 'play';
}

function undo(game: Game, seat: number): Game {
  acting(game, seat, 'play');
  return present(game.before, 'non c’è niente da rimettere a posto');
}

function settled(game: Game, seat: number): void {
  const { hand } = playerAt(game, seat);
  const melds = meldsOf(game, sideOf(seat));
  const reason = stuck(hand, melds);
  if (reason !== null) throw new GameError(reason);
  game.must = game.must.filter(id => hand.includes(id));
  if (melds.some(isGrand)) settle(game, seat);
}

function commit(game: Game, seat: number, groups: readonly Pick<Draft, 'cards' | 'at'>[]): void {
  if (groups.length === 0) return;
  remove(playerAt(game, seat), groups.flatMap(({ cards }) => cards));
  const melds = groups.map(({ cards }) => present(makeMeld(cards), UNFIT));
  game.melds.push(...melds);
  game.places.push(...groups.map(({ at }) => at));
  game.owners.push(...melds.map(() => sideOf(seat)));
  game.draft = [];
  settled(game, seat);
}

function attach(game: Game, seat: number, index: number, ids: readonly number[]): void {
  const player = acting(game, seat, 'play');
  const meld = present(game.melds[index], 'quella combinazione non esiste');
  refuse(game.owners[index] !== sideOf(seat), 'quella combinazione è degli avversari');
  remove(player, ids);
  game.melds[index] = present(extendMeld(meld, ids), 'quelle carte non si attaccano lì');
  game.draft = lifted(game.draft, ids);
  settled(game, seat);
}

function swap(game: Game, seat: number, index: number, id: number): void {
  const player = acting(game, seat, 'play');
  const meld = present(game.melds[index], 'quella combinazione non esiste');
  const joker = present(meld.cards.find(isJoker), 'lì non c’è un jolly');
  remember(game);
  remove(player, [id]);
  game.melds[index] = present(swapJoker(meld, id), 'quella carta non prende il posto del jolly');
  game.draft = lifted(game.draft, [id]);
  player.hand.push(joker);
  game.must = [...game.must.filter(other => other !== id), joker];
  if (meldsOf(game, sideOf(seat)).some(isGrand)) settle(game, seat);
}

function discard(game: Game, seat: number, id: number): void {
  const player = acting(game, seat, 'play');
  refuse(!player.hand.includes(id), 'quella carta non è nella tua mano');
  refuse(game.must.includes(id), 'quella carta va giocata, non scartata');
  game.draft = lifted(game.draft, [id]);
  commit(game, seat, game.draft);
  if (game.outcome !== null) return;
  refuse(game.must.some(isJoker), 'il jolly preso va giocato subito');
  refuse(game.must.length > 0, 'devi giocare la carta presa dagli scarti');
  const closing = player.hand.length === 1;
  refuse(closing && !closable(meldsOf(game, sideOf(seat))), NEEDED);
  remove(player, [id]);
  game.pile.push(id);
  game.before = null;
  if (closing || game.stock.length === 0) {
    settle(game, closing ? seat : null);
    return;
  }
  game.turn = (seat + 1) % game.players.length;
  game.phase = 'draw';
}

export function perform(game: Game, seat: number, move: Play): Game {
  switch (move.type) {
    case 'draw': draw(game, seat); return game;
    case 'take': take(game, seat, move.card); return game;
    case 'undo': return undo(game, seat);
    case 'lay': acting(game, seat, 'play'); commit(game, seat, [move]); return game;
    case 'stage': stage(game, acting(game, seat, 'play'), move.groups); return game;
    case 'place': place(game, move.meld, move.at); return game;
    case 'attach': attach(game, seat, move.meld, move.cards); return game;
    case 'swap': swap(game, seat, move.meld, move.card); return game;
    case 'discard': discard(game, seat, move.card); return game;
  }
}
