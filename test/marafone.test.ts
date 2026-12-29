import assert from 'node:assert/strict';
import test from 'node:test';
import { entry } from '../src/game/errors.ts';
import { cardAt, type Suit } from '../src/game/neapolitan.ts';
import { shuffledAs } from '../src/game/random.ts';
import { newGame, nextHand } from '../src/marafone/deal.ts';
import { decide } from '../src/marafone/decide.ts';
import { collect, perform } from '../src/marafone/play.ts';
import { MARAFONE } from '../src/marafone/rules.ts';
import type { Game } from '../src/marafone/state.ts';
import { tableView } from '../src/marafone/table.ts';

const [DENARI, COPPE, SPADE] = [0, 1, 2] as const;

function game(hands: number[][], trump: Suit): Game {
  return { players: hands.map(hand => ({ hand, won: [], called: 0, score: 0 })), quick: false, dealer: 3, turn: 0, phase: 'play', stock: [], trump, namer: 0, trick: [], word: null, asked: null, cricca: null, outcome: null, ready: [] };
}

function thrown(current: Game, seat: number, card: number): Game {
  return perform(current, seat, { type: 'throw', card });
}

function played(start: Game): Game {
  let current = start;
  while (current.outcome === null) {
    if (current.phase === 'taken') current = collect(current);
    else current = perform(current, current.turn, decide(tableView(current, current.turn), current.turn));
  }
  return current;
}

test('the holder of the 4 of denari names the first trumps and leads, then the next player does', () => {
  const first = newGame(4, false, cards => shuffledAs(cards, 'one'));
  const namer = first.players.findIndex(({ hand }) => hand.includes(cardAt(4, DENARI)));
  assert.deepEqual([first.turn, first.dealer, first.phase], [namer, (namer + 3) % 4, 'name']);
  assert.throws(() => thrown(first, namer, entry(entry(first.players, namer, 'player').hand, 0, 'card')), /prima si sceglie la briscola/);
  perform(first, namer, { type: 'name', suit: COPPE });
  assert.deepEqual([first.turn, first.trump], [namer, COPPE]);
  const next = nextHand(Object.assign(played(first), { phase: 'scored' }), cards => shuffledAs(cards, 'two'));
  assert.deepEqual([next.turn, next.dealer], [(namer + 1) % 4, namer]);
});

test('a suit must be followed, and whoever has none of it may trump or not', () => {
  const current = game([[cardAt(1, DENARI), 30], [cardAt(4, DENARI), cardAt(3, COPPE)], [cardAt(4, COPPE), cardAt(3, SPADE)], [cardAt(3, DENARI), 31]], COPPE);
  thrown(current, 0, cardAt(1, DENARI));
  assert.throws(() => thrown(current, 1, cardAt(3, COPPE)), /devi rispondere a denari/);
  thrown(current, 1, cardAt(4, DENARI));
  const free = structuredClone(current);
  thrown(free, 2, cardAt(3, SPADE));
  thrown(free, 3, cardAt(3, DENARI));
  assert.equal(collect(free).turn, 3);
  thrown(current, 2, cardAt(4, COPPE));
  thrown(current, 3, cardAt(3, DENARI));
  assert.equal(collect(current).turn, 2);
});

test('ace, 2 and 3 of trumps are worth 3 points to the pair, whoever holds them, and only in the first trick', () => {
  const current = game([[10, 11], [cardAt(1, SPADE), cardAt(2, SPADE), cardAt(3, SPADE)], [12, 13], [14, 15]], SPADE);
  thrown(current, 0, 10);
  assert.equal(current.cricca, null);
  thrown(current, 1, cardAt(1, SPADE));
  assert.deepEqual([current.cricca, current.players.map(({ score }) => score)], [1, [0, 3, 0, 3]]);
});

test('striscio and volo are only said when they are true, and only by whoever leads', () => {
  const hands = [[cardAt(4, DENARI), cardAt(5, DENARI), cardAt(7, COPPE)], [cardAt(6, DENARI)], [cardAt(7, DENARI)], [cardAt(8, DENARI)]];
  const start = (): Game => game(structuredClone(hands), SPADE);
  assert.throws(() => perform(start(), 0, { type: 'lead', card: cardAt(4, DENARI), word: 'volo' }), /non puoi dire volo/);
  assert.throws(() => perform(start(), 0, { type: 'lead', card: cardAt(7, COPPE), word: 'striscio' }), /non puoi dire striscio/);
  const current = perform(start(), 0, { type: 'lead', card: cardAt(4, DENARI), word: 'busso' });
  assert.deepEqual([current.word, current.asked], ['busso', { seat: 0, suit: DENARI }]);
  assert.throws(() => perform(current, 1, { type: 'lead', card: cardAt(6, DENARI), word: 'busso' }), /parla solo chi apre la presa/);
});

test('a bot answers a busso with its highest card and comes back in that suit', () => {
  const current = game([[cardAt(4, DENARI), cardAt(5, DENARI), 12], [cardAt(6, DENARI), 13, 14], [cardAt(2, DENARI), cardAt(7, DENARI), cardAt(4, COPPE)], [cardAt(8, DENARI), 15, 16]], SPADE);
  perform(current, 0, { type: 'lead', card: cardAt(4, DENARI), word: 'busso' });
  thrown(current, 1, cardAt(6, DENARI));
  assert.deepEqual(decide(tableView(current, 2), 2), { type: 'throw', card: cardAt(2, DENARI) });
  thrown(current, 2, cardAt(2, DENARI));
  thrown(current, 3, cardAt(8, DENARI));
  const back = decide(tableView(collect(current), 2), 2);
  assert.equal(back.type === 'name' ? null : back.card, cardAt(7, DENARI));
});

test('a hand is worth 11 points plus a maraffa, and the match ends at 41', () => {
  let current = newGame(4, false, cards => shuffledAs(cards, 'match'));
  for (let hand = 0; hand < 40; hand += 1) {
    const before = current.players.map(({ score }) => score);
    current = played(current);
    const gains = current.players.map(({ score }, seat) => score - entry(before, seat, 'score'));
    const total = entry(gains, 0, 'gain') + entry(gains, 1, 'gain');
    assert.ok([10, 11, 13, 14].includes(total), String(total));
    if (current.phase === 'over') break;
    current = nextHand(current, cards => shuffledAs(cards, `match ${String(hand)}`));
  }
  const scores = current.players.map(({ score }) => score);
  assert.equal(current.phase, 'over');
  assert.ok(Math.max(...scores) >= 41);
  assert.deepEqual(MARAFONE.winners(current), (scores[0] ?? 0) > (scores[1] ?? 0) ? [0, 2] : [1, 3]);
});

test('nobody is shown the hand of somebody else', () => {
  const dealt = newGame(4, false, cards => shuffledAs(cards, 'secret'));
  const shown = JSON.stringify({ ...tableView(dealt, null), players: [] });
  assert.equal(tableView(dealt, null).hand, null);
  assert.ok(!shown.includes('"hand":['));
});
