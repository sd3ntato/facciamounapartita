import { ACE, card, DECKS, HIGH_ACE, isPlain, type Suit, SUITS } from '../game/french.ts';
import { SHORTEST_MELD } from '../game/meld.ts';

interface Stack {
  readonly laid: readonly number[];
  readonly held: readonly number[];
}

interface Link {
  readonly suit: Suit;
  readonly going: readonly boolean[];
  readonly started: number;
}

interface Node {
  readonly runs: readonly (readonly number[])[];
  readonly aces: readonly number[];
  readonly gain: number;
  readonly from: Node | null;
  readonly sets: readonly (readonly Suit[])[];
  readonly link: Link | null;
  readonly rank: number;
}

interface Step {
  readonly runs: readonly number[];
  readonly link: Link;
}

const LENGTHS = SHORTEST_MELD + 1;
const RUN_KEYS = LENGTHS ** 2;
const MOST_NODES = 1000;
const SETS = Array.from({ length: 2 ** SUITS.length }, (_, mask) => SUITS.filter(suit => (mask >> suit) % 2 === 1)).filter(suits => suits.length >= SHORTEST_MELD);

function sizeOf({ laid, held }: Stack): number {
  return laid.length + held.length;
}

function used(sets: readonly (readonly Suit[])[]): number[] {
  return SUITS.map(suit => sets.filter(suits => suits.includes(suit)).length);
}

function choices(): (readonly (readonly Suit[])[])[] {
  const all = [[], ...SETS.map(set => [set]), ...SETS.flatMap((one, index) => SETS.slice(index).map(other => [one, other]))];
  const known = new Set<string>();
  return all.filter(sets => {
    const key = used(sets).join('');
    const fresh = !known.has(key);
    known.add(key);
    return fresh;
  });
}

const CHOICES = choices().map(sets => ({ sets, used: used(sets) }));

function stacked(cards: readonly number[]): Map<string, number[]> {
  const stacks = new Map<string, number[]>();
  for (const id of cards) {
    const held = card(id);
    if (!isPlain(held)) throw new Error('there are no jokers in this game');
    const key = `${String(held.suit)} ${String(held.rank)}`;
    stacks.set(key, [...stacks.get(key) ?? [], id]);
  }
  return stacks;
}

function steps(suit: Suit, runs: readonly number[], count: number): Step[] {
  const goings = runs.reduce<boolean[][]>((all, length) => all.flatMap(going => (length < SHORTEST_MELD ? [[...going, true]] : [[...going, true], [...going, false]])), [[]]);
  return goings.flatMap((going): Step[] => {
    const continued = runs.filter((_, index) => going[index] === true).map(length => Math.min(length + 1, SHORTEST_MELD));
    const started = count - continued.length;
    if (started < 0) return [];
    return [{ runs: [...continued, ...Array.from({ length: started }, () => 1)], link: { suit, going, started } }];
  });
}

function keyOf({ runs, aces }: Node): number {
  const lengths = runs.reduce((key, [one = 0, other = 0]) => key * RUN_KEYS + one * LENGTHS + other, 0);
  return aces.reduce((key, count) => key * (DECKS + 1) + count, lengths);
}

function kept(nodes: readonly Node[]): Node[] {
  const best = new Map<number, Node>();
  for (const node of nodes) {
    const key = keyOf(node);
    const known = best.get(key);
    if (known === undefined || node.gain > known.gain) best.set(key, node);
  }
  const found = [...best.values()];
  return found.length <= MOST_NODES ? found : found.sort((one, other) => other.gain - one.gain).slice(0, MOST_NODES);
}

function finishable(runs: readonly number[], ahead: readonly number[]): boolean {
  return ahead.every((count, step) => runs.filter(length => length + step < SHORTEST_MELD).length <= count);
}

function grown(node: Node, suit: Suit, inSets: number, stack: Stack, rank: number, ahead: readonly number[]): Node[] {
  const ace = rank === ACE || rank === HIGH_ACE;
  const spent = ace ? node.aces[suit] ?? 0 : 0;
  const least = rank === ACE ? 0 : Math.max(stack.laid.length - spent, 0);
  const most = Math.min(stack.laid.length + stack.held.length - spent, DECKS);
  const found: Node[] = [];
  for (let count = Math.max(least, inSets); count <= most; count += 1) {
    const total = spent + count;
    const gain = Math.max(total - stack.laid.length, 0) - Math.max(spent - stack.laid.length, 0);
    for (const { runs, link } of steps(suit, node.runs[suit] ?? [], count - inSets)) {
      if (finishable(runs, ahead)) found.push({
        runs: node.runs.map((lengths, other) => (other === suit ? runs : lengths)),
        aces: ace ? node.aces.map((others, other) => (other === suit ? total : others)) : node.aces,
        gain: node.gain + gain, from: node, sets: [], link, rank,
      });
    }
  }
  return found;
}

function searched(stackAt: (suit: Suit, rank: number) => Stack): Node | null {
  let nodes: Node[] = [{ runs: SUITS.map(() => []), aces: SUITS.map(() => 0), gain: 0, from: null, sets: [], link: null, rank: 0 }];
  for (let rank = ACE; rank <= HIGH_ACE; rank += 1) {
    const stacks = SUITS.map(suit => stackAt(suit, rank));
    const ahead = SUITS.map(suit => [1, 2].map(step => (rank + step > HIGH_ACE ? 0 : sizeOf(stackAt(suit, rank + step)))));
    const possible = CHOICES.filter(choice => (rank < HIGH_ACE || choice.sets.length === 0) && choice.used.every((count, suit) => {
      const stack = stacks[suit];
      return stack !== undefined && count <= sizeOf(stack);
    }));
    nodes = kept(possible.flatMap(choice => {
      let layer: Node[] = choice.sets.length === 0 ? nodes : nodes.map(node => ({ ...node, from: node, sets: choice.sets, link: null, rank }));
      for (const suit of SUITS) {
        const stack = stacks[suit];
        if (stack !== undefined) layer = kept(layer.flatMap(node => grown(node, suit, choice.used[suit] ?? 0, stack, rank, ahead[suit] ?? [])));
      }
      return layer;
    }));
  }
  const ended = nodes.filter(({ runs }) => runs.every(lengths => lengths.every(length => length === SHORTEST_MELD)));
  return ended.reduce<Node | null>((top, node) => (top === null || node.gain > top.gain ? node : top), null);
}

export function solve(laid: readonly number[], held: readonly number[]): number[][] | null {
  const onTable = stacked(laid);
  const inHand = stacked(held);
  const stackAt = (suit: Suit, rank: number): Stack => {
    const key = `${String(suit)} ${String(rank === HIGH_ACE ? ACE : rank)}`;
    return { laid: onTable.get(key) ?? [], held: inHand.get(key) ?? [] };
  };
  const last = searched(stackAt);
  if (last === null) return null;
  const path: Node[] = [];
  for (let node: Node | null = last; node !== null; node = node.from) path.unshift(node);
  const taken = new Set<number>();
  const take = (suit: Suit, rank: number): number => {
    const stack = stackAt(suit, rank);
    const id = [...stack.laid, ...stack.held].find(other => !taken.has(other));
    if (id === undefined) throw new Error('the solution uses a card that is not there');
    taken.add(id);
    return id;
  };
  const groups: number[][] = [];
  const open: number[][][] = SUITS.map(() => []);
  for (const { sets, link, rank } of path) {
    for (const suits of sets) groups.push(suits.map(suit => take(suit, rank)));
    if (link === null) continue;
    const { suit, going, started } = link;
    const running = (open[suit] ?? []).filter((_, index) => going[index] === true);
    for (const run of running) run.push(take(suit, rank));
    const fresh = Array.from({ length: started }, () => [take(suit, rank)]);
    groups.push(...fresh);
    open[suit] = [...running, ...fresh];
  }
  return groups;
}
