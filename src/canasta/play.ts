import { GameError, invalid, present, refuse } from '../game/errors.ts';
import { isWild } from '../game/french.ts';
import { remove } from '../game/hand.ts';
import { cardsOf, type Draft, lifted, place, stage, UNFIT } from '../game/laid.ts';
import type { SetMeld } from '../game/meld.ts';
import { meldsOf, SIDES, sideOf } from '../game/sides.ts';
import { spots } from '../game/spots.ts';
import { acting, moving } from '../game/turns.ts';
import { claimed, type Heap } from './claim.ts';
import { canastaOf, extendMeld, isRedThree, makeMeld, rankOf, THREE } from './meld.ts';
import type { Play } from './moves.ts';
import { openingAt, settle, total } from './score.ts';
import { type Game, playerAt, sideAt } from './state.ts';

export function drawnBy(seats: number): number {
  return seats === SIDES ? 2 : 1;
}

export function canastasFor(seats: number): number {
  return seats === SIDES ? 2 : 1;
}

export function closable(melds: readonly SetMeld[], seats: number): boolean {
  return melds.filter(meld => canastaOf(meld) !== null).length >= canastasFor(seats);
}

export function stuck(hand: readonly number[], melds: readonly SetMeld[], seats: number): string | null {
  if (hand.length > 1 || closable(melds, seats)) return null;
  return `per chiudere ${canastasFor(seats) === 1 ? 'serve una canasta' : 'servono due canaste'}: tieni almeno due carte`;
}

function heapOf(game: Game, seat: number): Heap {
  return { top: game.pile.at(-1) ?? null, frozen: game.frozen, melds: meldsOf(game, sideOf(seat)), hand: playerAt(game, seat).hand, draft: game.draft };
}

function settled(game: Game, seat: number): void {
  const { hand } = playerAt(game, seat);
  const reason = stuck(hand, meldsOf(game, sideOf(seat)), game.players.length);
  if (reason !== null) throw new GameError(reason);
  if (hand.length === 0) settle(game, seat);
}

export function owes(heap: Heap, under: readonly number[], seats: number): boolean {
  return claimed({ ...heap, draft: [] })?.cards.length === 0 && stuck([...heap.hand, ...under], heap.melds, seats) === null;
}

function owed(game: Game, seat: number): boolean {
  return owes(heapOf(game, seat), game.pile.slice(0, -1).filter(id => !isRedThree(id)), game.players.length);
}

function draw(game: Game, seat: number): void {
  const player = acting(game, seat, 'draw');
  refuse(game.stock.length === 0 && owed(game, seat), 'il mazzo è finito e quella carta ti serve: devi prendere il pozzo');
  const drawn: number[] = [];
  let last = false;
  while (drawn.length < drawnBy(game.players.length) && !last) {
    const id = game.stock.pop();
    if (id === undefined) break;
    if (isRedThree(id)) {
      sideAt(game, seat).threes.push(id);
      last = game.stock.length === 0;
    } else drawn.push(id);
  }
  player.hand.push(...drawn);
  if (last || drawn.length === 0) settle(game, null);
  else game.phase = 'play';
}

function laid(game: Game, seat: number, groups: readonly Pick<Draft, 'cards' | 'at'>[]): void {
  const melds = groups.map(({ cards }) => present(makeMeld(cards), UNFIT));
  const ranks = [...meldsOf(game, sideOf(seat)), ...melds].map(({ rank }) => rank);
  refuse(new Set(ranks).size !== ranks.length, 'una combinazione di quel valore c’è già: attacca lì le carte');
  remove(playerAt(game, seat), cardsOf(groups));
  game.melds.push(...melds);
  game.places.push(...groups.map(({ at }) => at));
  game.owners.push(...melds.map(() => sideOf(seat)));
}

function opens(game: Game, seat: number, points: number): void {
  const needed = openingAt(sideAt(game, seat).score);
  refuse(points < needed, `per aprire servono ${String(needed)} punti: qui ce ne sono ${String(points)}`);
}

function ending(game: Game, seat: number): boolean {
  const melds = meldsOf(game, sideOf(seat));
  const last = closable(melds, game.players.length) && playerAt(game, seat).hand.length <= 1;
  refuse(!last && melds.some(({ rank }) => rank === THREE), 'i tre neri si calano solo per chiudere');
  return last;
}

function commit(game: Game, seat: number, groups: readonly Draft[]): void {
  if (groups.length === 0) return;
  const opening = meldsOf(game, sideOf(seat)).length === 0;
  laid(game, seat, groups);
  game.draft = [];
  if (!ending(game, seat) && opening) opens(game, seat, total(cardsOf(groups)));
  settled(game, seat);
}

function fly(game: Game, seat: number): void {
  const { hand } = playerAt(game, seat);
  const made = game.draft.map(({ cards }) => makeMeld(cards)).filter(meld => meld !== null);
  if (cardsOf(game.draft).length !== hand.length || made.length !== game.draft.length) return;
  const ranks = [...meldsOf(game, sideOf(seat)), ...made].map(({ rank }) => rank);
  if (closable([...meldsOf(game, sideOf(seat)), ...made], game.players.length) && new Set(ranks).size === ranks.length) commit(game, seat, game.draft);
}

function take(game: Game, seat: number): void {
  const player = acting(game, seat, 'draw');
  const top = present(game.pile.at(-1), 'il pozzo è vuoto');
  refuse(isWild(top), 'con una matta in cima il pozzo non si prende');
  refuse(rankOf(top) === THREE, 'con un tre nero in cima il pozzo non si prende');
  const own = meldsOf(game, sideOf(seat));
  const barred = game.frozen || own.length === 0;
  const claim = present(claimed(heapOf(game, seat)), barred ? 'per prendere il pozzo servono due carte uguali a quella in cima' : 'la carta in cima non si può usare subito');
  const staged = game.draft.find(({ cards }) => cards.some(id => claim.cards.includes(id)));
  const others = lifted(game.draft, claim.cards);
  if (own.length === 0) opens(game, seat, total([...claim.cards, top, ...cardsOf(others)]));
  if (claim.cards.length > 0) remove(player, claim.cards);
  if (claim.onto === null) {
    const at = staged?.at ?? present(spots(game, [claim.made], { own: seat, watching: [] })[0], 'non c’è posto sul tavolo');
    game.melds.push(claim.made);
    game.places.push(at);
    game.owners.push(sideOf(seat));
  } else {
    game.melds[game.melds.indexOf(claim.onto)] = claim.made;
    game.shared = true;
  }
  if (own.length === 0 && others.length > 0) laid(game, seat, others);
  game.draft = own.length === 0 ? [] : others;
  const under = game.pile.slice(0, -1);
  sideAt(game, seat).threes.push(...under.filter(isRedThree));
  player.hand.push(...under.filter(id => !isRedThree(id)));
  game.pile = [];
  game.frozen = false;
  game.phase = 'play';
  ending(game, seat);
  settled(game, seat);
  if (game.outcome === null) fly(game, seat);
}

function attach(game: Game, seat: number, index: number, ids: readonly number[]): void {
  const player = acting(game, seat, 'play');
  const meld = present(game.melds[index], 'quella combinazione non esiste');
  refuse(game.owners[index] !== sideOf(seat), 'quella combinazione è degli avversari');
  remove(player, ids);
  game.melds[index] = present(extendMeld(meld, ids), 'quelle carte non si attaccano lì');
  game.draft = lifted(game.draft, ids);
  game.shared ||= index < game.begun;
  settled(game, seat);
  if (game.outcome === null) fly(game, seat);
}

function follow(game: Game, seat: number): void {
  playerAt(game, seat).laid ||= game.shared || game.melds.length > game.begun;
  game.begun = game.melds.length;
  game.shared = false;
  game.turn = (seat + 1) % game.players.length;
  game.phase = 'draw';
  if (game.stock.length === 0 && claimed(heapOf(game, game.turn)) === null) settle(game, null);
}

function discard(game: Game, seat: number, id: number): void {
  const player = acting(game, seat, 'play');
  refuse(!player.hand.includes(id), 'quella carta non è nella tua mano');
  if (isRedThree(id)) throw invalid();
  game.draft = lifted(game.draft, [id]);
  commit(game, seat, game.draft);
  remove(player, [id]);
  game.pile.push(id);
  game.frozen ||= isWild(id);
  if (player.hand.length === 0) settle(game, seat);
  else follow(game, seat);
}

export function perform(game: Game, seat: number, move: Play): Game {
  switch (move.type) {
    case 'draw': draw(game, seat); return game;
    case 'take': take(game, seat); return game;
    case 'stage': stage(game, moving(game, seat), move.groups); if (!move.live && game.phase === 'play') fly(game, seat); return game;
    case 'place': place(game, move.meld, move.at); return game;
    case 'lay': acting(game, seat, 'play'); commit(game, seat, move.groups); return game;
    case 'attach': attach(game, seat, move.meld, move.cards); return game;
    case 'discard': discard(game, seat, move.card); return game;
  }
}
