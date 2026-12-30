import { GameError, present, refuse } from '../game/errors.ts';
import { isJoker } from '../game/french.ts';
import { remove } from '../game/hand.ts';
import { type Draft, lifted, place, stage, UNFIT } from '../game/laid.ts';
import type { Meld } from '../game/meld.ts';
import { meldsOf, sideOf } from '../game/sides.ts';
import { acting } from '../game/turns.ts';
import { extendMeld, isGrand, isPoker, longRunOf, makeMeld, swapJoker } from './meld.ts';
import type { Play } from './moves.ts';
import { CLOSING, IN_ONE_GO, settle } from './score.ts';
import { type Game, playerAt } from './state.ts';
import { takenFromRivals, type Variant } from './variant.ts';

export const NEEDED = 'per chiudere servono una pinnacola e un poker';

export function closable(variant: Variant, melds: readonly Meld[]): boolean {
  return variant.freeClosing || (melds.some(meld => longRunOf(variant, meld) !== null) && melds.some(isPoker));
}

export function stuck(variant: Variant, hand: readonly number[], melds: readonly Meld[]): string | null {
  if (melds.some(meld => isGrand(variant, meld))) return null;
  if (hand.length === 0) return 'devi tenere una carta da scartare';
  return hand.length === 1 && !closable(variant, melds) ? `${NEEDED}: tieni almeno due carte` : null;
}

function draw(game: Game, seat: number): void {
  const player = acting(game, seat, 'draw');
  const id = game.stock.pop();
  if (id === undefined) throw new Error('the stock ran out during a hand');
  player.hand.push(id);
  game.fresh = meldsOf(game, sideOf(seat)).length === 0;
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
  game.fresh = false;
  game.phase = 'play';
}

function undo(game: Game, seat: number): Game {
  acting(game, seat, 'play');
  return present(game.before, 'non c’è niente da rimettere a posto');
}

function settled(variant: Variant, game: Game, seat: number): void {
  const { hand } = playerAt(game, seat);
  const melds = meldsOf(game, sideOf(seat));
  const reason = stuck(variant, hand, melds);
  if (reason !== null) throw new GameError(reason);
  game.must = game.must.filter(id => hand.includes(id));
  if (melds.some(meld => isGrand(variant, meld))) settle(variant, game, seat, CLOSING);
}

function commit(variant: Variant, game: Game, seat: number, groups: readonly Pick<Draft, 'cards' | 'at'>[]): void {
  if (groups.length === 0) return;
  remove(playerAt(game, seat), groups.flatMap(({ cards }) => cards));
  const melds = groups.map(({ cards }) => present(makeMeld(variant, cards), UNFIT));
  game.melds.push(...melds);
  game.places.push(...groups.map(({ at }) => at));
  game.owners.push(...melds.map(() => sideOf(seat)));
  game.draft = [];
  settled(variant, game, seat);
}

function attach(variant: Variant, game: Game, seat: number, index: number, ids: readonly number[]): void {
  const player = acting(game, seat, 'play');
  const meld = present(game.melds[index], 'quella combinazione non esiste');
  refuse(game.owners[index] !== sideOf(seat), 'quella combinazione è degli avversari');
  remove(player, ids);
  game.melds[index] = present(extendMeld(variant, meld, ids), 'quelle carte non si attaccano lì');
  game.draft = lifted(game.draft, ids);
  settled(variant, game, seat);
}

function swap(variant: Variant, game: Game, seat: number, index: number, id: number): void {
  const player = acting(game, seat, 'play');
  const meld = present(game.melds[index], 'quella combinazione non esiste');
  const joker = present(meld.cards.find(isJoker), 'lì non c’è un jolly');
  const own = game.owners[index] === sideOf(seat);
  refuse(!own && !takenFromRivals(joker), 'la pinella degli avversari non si prende');
  remember(game);
  remove(player, [id]);
  game.melds[index] = present(swapJoker(variant, meld, id, own), 'quella carta non prende il posto del jolly');
  game.draft = lifted(game.draft, [id]);
  player.hand.push(joker);
  game.fresh = false;
  game.must = [...game.must.filter(other => other !== id), joker];
  if (meldsOf(game, sideOf(seat)).some(held => isGrand(variant, held))) settle(variant, game, seat, CLOSING);
}

function discard(variant: Variant, game: Game, seat: number, id: number): void {
  const player = acting(game, seat, 'play');
  refuse(!player.hand.includes(id), 'quella carta non è nella tua mano');
  refuse(game.must.includes(id), 'quella carta va giocata, non scartata');
  game.draft = lifted(game.draft, [id]);
  commit(variant, game, seat, game.draft);
  if (game.outcome !== null) return;
  refuse(game.must.some(isJoker), 'il jolly preso va giocato subito');
  refuse(game.must.length > 0, 'devi giocare la carta presa dagli scarti');
  const closing = player.hand.length === 1;
  refuse(closing && !closable(variant, meldsOf(game, sideOf(seat))), NEEDED);
  remove(player, [id]);
  game.pile.push(id);
  game.before = null;
  if (closing || game.stock.length === 0) {
    settle(variant, game, closing ? seat : null, variant.freeClosing && game.fresh ? IN_ONE_GO : CLOSING);
    return;
  }
  game.turn = (seat + 1) % game.players.length;
  game.phase = 'draw';
}

export function perform(variant: Variant, game: Game, seat: number, move: Play): Game {
  switch (move.type) {
    case 'draw': draw(game, seat); return game;
    case 'take': take(game, seat, move.card); return game;
    case 'undo': return undo(game, seat);
    case 'lay': acting(game, seat, 'play'); commit(variant, game, seat, [move]); return game;
    case 'stage': stage(game, acting(game, seat, 'play'), move.groups); return game;
    case 'place': place(game, move.meld, move.at); return game;
    case 'attach': attach(variant, game, seat, move.meld, move.cards); return game;
    case 'swap': swap(variant, game, seat, move.meld, move.card); return game;
    case 'discard': discard(variant, game, seat, move.card); return game;
  }
}
