import { SIGHT as BOLOGNESE_SIGHT } from '../bolognese/foresee.ts';
import { BOLOGNESE } from '../bolognese/rules.ts';
import { SIGHT as TAROCCHINO_SIGHT } from '../tarocchino/foresee.ts';
import { TAROCCHINO } from '../tarocchino/rules.ts';
import { SIGHT as BELOTE_SIGHT } from '../belote/foresee.ts';
import { BELOTE_RULES } from '../belote/rules.ts';
import { BESTIA } from '../bestia/rules.ts';
import { SIGHT as BESTIA_SIGHT } from '../bestia/foresee.ts';
import { SIGHT as BRISCOLA_SIGHT } from '../briscola/foresee.ts';
import { BRISCOLA } from '../briscola/rules.ts';
import { BURRACO_RULES } from '../burraco/rules.ts';
import type { Play as CanastaPlay } from '../canasta/moves.ts';
import type { Game as CanastaGame } from '../canasta/state.ts';
import type { TableView as CanastaTable } from '../canasta/table.ts';
import { isRedThree } from '../canasta/meld.ts';
import { CANASTA_RULES } from '../canasta/rules.ts';
import { CHIAMATA } from '../chiamata/rules.ts';
import { RAISES as CALLS } from '../chiamata/moves.ts';
import type { Play as CucuPlay } from '../cucu/moves.ts';
import type { Game as CucuGame } from '../cucu/state.ts';
import type { TableView as CucuTable } from '../cucu/table.ts';
import { CUCU } from '../cucu/rules.ts';
import { DUBITO } from '../dubito/rules.ts';
import { FIERA } from '../fair/rules.ts';
import { RAISES } from '../game/betting.ts';
import { SUITS } from '../game/neapolitan.ts';
import { single } from '../game/pairing.ts';
import type { Studied } from '../game/kin.ts';
import { ponder } from '../machiavelli/decide.ts';
import type { Game as MachiavelliGame } from '../machiavelli/state.ts';
import { tableView } from '../machiavelli/table.ts';
import type { Play as MachiavelliPlay } from '../machiavelli/moves.ts';
import { MACHIAVELLI_RULES } from '../machiavelli/rules.ts';
import { MARAFONE } from '../marafone/rules.ts';
import { SIGHT as MARAFONE_SIGHT } from '../marafone/foresee.ts';
import { SIGHT as PEPPA_SIGHT } from '../peppa/foresee.ts';
import { PEPPA_TENCIA } from '../peppa/rules.ts';
import { barters } from '../petrangola/decide.ts';
import type { Play as PetrangolaPlay } from '../petrangola/moves.ts';
import { SIGHT as TERZIGLIO_SIGHT } from '../terziglio/foresee.ts';
import { TERZIGLIO } from '../terziglio/rules.ts';
import { TRENTUNO } from '../petrangola/rules.ts';
import type { Play as PinnacolaPlay } from '../pinnacola/moves.ts';
import { PINELLA_RULES, PINNACOLA_RULES } from '../pinnacola/rules.ts';
import type { Game as PokeratoGame } from '../pokerato/state.ts';
import type { TableView as PokeratoTable } from '../pokerato/table.ts';
import { RAMINO_POKERATO } from '../pokerato/rules.ts';
import { RAMINO } from '../ramino/rules.ts';
import { RUBAMAZZO, SIGHT as RUBAMAZZO_SIGHT } from '../rubamazzo/rules.ts';
import { SCALA40 } from '../scala40/rules.ts';
import { sightOf as scopaSight } from '../scopa/foresee.ts';
import { ASSO, CIRULLA, QUINDICI, SCOPA, SCOPONE } from '../scopa/rules.ts';
import { SETTE_E_MEZZO } from '../seven/rules.ts';
import { STOPPA } from '../stoppa/rules.ts';
import type { Play as TelesinaPlay } from '../telesina/moves.ts';
import { TELESINA } from '../telesina/rules.ts';
import type { Game as TelesinaGame } from '../telesina/state.ts';
import type { TableView as TelesinaTable } from '../telesina/table.ts';
import { sightOf as tressetteSight } from '../tressette/foresee.ts';
import { PERDERE, TRESSETTE } from '../tressette/rules.ts';

import { rankOf } from '../dubito/cards.ts';
import type { Play as ChiamataPlay } from '../chiamata/moves.ts';
import { entry } from '../game/errors.ts';
import { shuffleTogether } from '../game/foresight.ts';
import { shuffledAs } from '../game/random.ts';
import { LADDER } from '../chiamata/calling.ts';
import type { Play as PokeratoPlay } from '../pokerato/moves.ts';
import { type Reviewer, reviewed } from './review.ts';
import { legal, others, seen, type Study, tried } from './study.ts';

type Turning = { readonly type: 'draw' | 'take' } | { readonly type: 'discard'; readonly card: number };

function stockOf({ stock }: { readonly stock: number[] }): number[][] {
  return [stock];
}

function turning(hand: readonly number[]): Turning[] {
  return [{ type: 'draw' }, { type: 'take' }, ...hand.map(card => ({ type: 'discard' as const, card }))];
}

function picking(hand: readonly number[], { pile }: { readonly pile: readonly number[] }): PinnacolaPlay[] {
  return [{ type: 'draw' }, ...pile.map(card => ({ type: 'take' as const, card })), ...hand.map(card => ({ type: 'discard' as const, card }))];
}

function betting(): ({ readonly type: 'pass' | 'stay' } | { readonly type: 'raise'; readonly by: (typeof RAISES)[number] })[] {
  return [{ type: 'pass' }, { type: 'stay' }, ...RAISES.map(by => ({ type: 'raise' as const, by }))];
}

function claims(hand: readonly number[], rank: number): number[][] {
  const honest = hand.filter(id => rankOf(id) === rank);
  return [...honest.map((_, count) => honest.slice(0, count + 1)), ...hand.filter(id => rankOf(id) !== rank).map(id => [id])];
}

export const CANASTA_STUDY = {
  ...tried('canasta', CANASTA_RULES, turning, stockOf),
  veil: (game, seat, seed) => { shuffleTogether([...others(game, seat), game.stock], game.stock.filter(isRedThree), seed); },
} satisfies Study<CanastaGame, CanastaPlay, CanastaTable>;

const CALLED = tried('briscola-in-5', CHIAMATA, (hand, { phase }): ChiamataPlay[] => {
  if (phase === 'call') return [{ type: 'pass' }, ...LADDER.map(rank => ({ type: 'call' as const, rank })), ...CALLS.map(by => ({ type: 'raise' as const, by }))];
  return phase === 'name' ? SUITS.map(suit => ({ type: 'name', suit })) : hand.map(card => ({ type: 'throw', card }));
}, () => []);

const DOUBTED = tried('dubito', DUBITO, (hand, { rank, claim }) => [...claim === null ? [] : [{ type: 'doubt' as const, rank: claim.rank }], ...claims(hand, rank).map(cards => ({ type: 'claim' as const, cards }))], ({ pile }) => [pile]);

const TRADED: Study<CucuGame, CucuPlay, CucuTable> = {
  rules: CUCU,
  bond: single,
  options: () => [{ type: 'hold' }, { type: 'trade' }],
  veil: (game, seat, seed) => {
    const held = game.players.flatMap(({ card }, other) => (card === null || other === seat ? [] : [card]));
    const cards = shuffledAs([...held, ...game.stock], seed);
    game.players.forEach((player, other) => { if (player.card !== null && other !== seat) player.card = cards.pop() ?? player.card; });
    game.stock = cards;
  },
};

const SHOWING: Study<TelesinaGame, TelesinaPlay, TelesinaTable> = {
  rules: TELESINA,
  bond: single,
  options: (game, seat) => [TELESINA.decide(TELESINA.table(game, seat), seat, []), { type: 'check' as const }, ...betting()].filter(play => legal(TELESINA, game, seat, play)),
  veil: (game, seat, seed) => { shuffleTogether([...others(game, seat), game.stock], game.players.flatMap(({ hand }) => hand.slice(1)), seed); },
};

const POKERATO: Study<PokeratoGame, PokeratoPlay, PokeratoTable> = {
  rules: RAMINO_POKERATO,
  bond: single,
  options: (game, seat) => {
    const offered: PokeratoPlay[] = game.phase === 'bet' ? betting() : turning(entry(game.laid.players, seat, 'player').hand);
    return [RAMINO_POKERATO.decide(RAMINO_POKERATO.table(game, seat), seat, []), ...offered].filter(play => legal(RAMINO_POKERATO, game, seat, play));
  },
  veil: ({ laid }, seat, seed) => { shuffleTogether([...others(laid, seat), laid.stock], [], seed); },
};

export function pondered(game: MachiavelliGame, seat: number): MachiavelliPlay {
  return ponder(tableView(game, seat), seat, [seat]);
}

export const REVIEWERS: Readonly<Record<Studied, Reviewer>> = {
  scala40: reviewed(tried('scala40', SCALA40, turning, stockOf)),
  ramino: reviewed(tried('ramino', RAMINO, turning, stockOf)),
  burraco: reviewed(tried('burraco', BURRACO_RULES, turning, ({ stock, pots }) => [stock, ...pots])),
  canasta: reviewed(CANASTA_STUDY),
  pinnacola: reviewed(tried('pinnacola', PINNACOLA_RULES, picking, stockOf)),
  pinella: reviewed(tried('pinella', PINELLA_RULES, picking, stockOf)),
  'ramino-pokerato': reviewed(POKERATO),
  machiavelli: reviewed(tried('machiavelli', MACHIAVELLI_RULES, (_, game) => [{ type: 'draw' as const }, { type: 'done' as const }, pondered(game, game.turn)], stockOf)),
  briscola: reviewed(seen('briscola', BRISCOLA, BRISCOLA_SIGHT)),
  'briscola-in-5': reviewed(CALLED),
  scopa: reviewed(seen('scopa', SCOPA, scopaSight('scopa'))),
  'scopa-a-15': reviewed(seen('scopa-a-15', QUINDICI, scopaSight('scopa-a-15'))),
  'asso-piglia-tutto': reviewed(seen('asso-piglia-tutto', ASSO, scopaSight('asso-piglia-tutto'))),
  'scopone-scientifico': reviewed(seen('scopone-scientifico', SCOPONE, scopaSight('scopone-scientifico'))),
  cirulla: reviewed(seen('cirulla', CIRULLA, scopaSight('cirulla'))),
  rubamazzo: reviewed(seen('rubamazzo', RUBAMAZZO, RUBAMAZZO_SIGHT)),
  tressette: reviewed(seen('tressette', TRESSETTE, tressetteSight('tressette'))),
  'tressette-a-perdere': reviewed(seen('tressette-a-perdere', PERDERE, tressetteSight('tressette-a-perdere'))),
  'peppa-tencia': reviewed(seen('peppa-tencia', PEPPA_TENCIA, PEPPA_SIGHT)),
  tarocchino: reviewed(seen('tarocchino', TAROCCHINO, TAROCCHINO_SIGHT)),
  belote: reviewed(seen('belote', BELOTE_RULES, BELOTE_SIGHT)),
  terziglio: reviewed(seen('terziglio', TERZIGLIO, TERZIGLIO_SIGHT)),
  'terziglio-bolognese': reviewed(seen('terziglio-bolognese', BOLOGNESE, BOLOGNESE_SIGHT)),
  marafone: reviewed(seen('marafone', MARAFONE, MARAFONE_SIGHT)),
  bestia: reviewed(seen('bestia', BESTIA, BESTIA_SIGHT)),
  stoppa: reviewed(tried('stoppa', STOPPA, hand => [...betting(), ...hand.map(card => ({ type: 'open' as const, card }))], stockOf)),
  telesina: reviewed(SHOWING),
  'la-fiera': reviewed(tried('la-fiera', FIERA, hand => [{ type: 'pass' as const }, ...RAISES.map(by => ({ type: 'raise' as const, by })), ...hand.map(card => ({ type: 'offer' as const, card }))], stockOf)),
  'sette-e-mezzo': reviewed(tried('sette-e-mezzo', SETTE_E_MEZZO, () => [{ type: 'more' as const }, { type: 'stay' as const }, ...RAISES.map(chips => ({ type: 'stake' as const, chips }))], stockOf)),
  dubito: reviewed(DOUBTED),
  cucu: reviewed(TRADED),
  trentuno: reviewed(tried('trentuno', TRENTUNO, (hand, { monte, phase }): PetrangolaPlay[] => (phase === 'peek' ? [{ type: 'keep' }, { type: 'switch' }] : [{ type: 'knock' }, { type: 'rest' }, ...barters(hand, monte)]), stockOf)),
};
