import { best } from '../game/best.ts';
import { entry, GameError, Stranded } from '../game/errors.ts';
import { followed } from '../game/foresight.ts';
import { type Shuffle, shufflesOf, token } from '../game/random.ts';
import type { Recording } from '../game/recording.ts';
import { lineOf, type Moment, playedOn, rested } from '../game/replaying.ts';
import type { Rules } from '../game/rules.ts';
import { sameCards } from '../game/steps.ts';
import type { AnyTable } from '../views.ts';
import type { Answer, Assignment, Choice, Grade, Exercise, Named, Report, Request, Shot, Trial, Verdict } from './report.ts';
import { laidNow, named, sameness } from './naming.ts';
import type { Study } from './study.ts';
import { decisionOf } from './deciding.ts';

export const LEARNER = 0;

export interface Hunt {
  readonly seed: string;
  readonly hands: number;
  readonly worlds: number;
}

export interface Reviewer {
  readonly review: (assignment: Assignment, tell: (report: Report) => void, patience: Patience) => void;
  readonly attempt: (trial: Trial) => Answer;
  readonly show: (request: Request) => Answer;
  readonly hunt: (hunt: Hunt) => Exercise[];
  readonly picture: (state: unknown) => AnyTable;
}

export interface Patience {
  readonly time: number;
  readonly total: number;
  readonly least: number;
  readonly most: number;
}

export const USUAL: Patience = { time: 550, total: 26_000, least: 8, most: 90 };

const LONGEST = 500;
const LINE = 2;
const SURE = 1.6;
const CERTAIN = 1.5;
const GLANCE = 5;
const HINT = 1;
const DEEPER = 2;
const PROMISING = 0.8;
const TELLING = 0.5;
const LEAST = 8;
const GLIMPSE = 4000;
const STUDY = 40_000;
const BIDS: readonly string[] = ['pass', 'allow', 'stay', 'raise', 'enter', 'call'];
const TRIFLE = 0.05;
const GRAVE = 0.24;
const STEEP = 1.7;

interface Care {
  readonly worlds: number;
  readonly caution: number;
  readonly time: number;
}

interface Weighed {
  readonly chance: number;
  readonly swing: number;
  readonly verdict: Omit<Verdict, 'line'>;
}

function keyOf(play: unknown): string {
  return sameness(named(play));
}

function mean(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0) / values.length;
}

function spread(values: readonly number[]): number {
  const middle = mean(values);
  return Math.sqrt(mean(values.map(value => (value - middle) ** 2)));
}

function chanceOf(margin: number): number {
  return margin > 0 ? 1 : margin === 0 ? 0.5 : 0;
}

export function marginOf<G, P, T>({ rules, bond }: Study<G, P, T>, start: readonly number[], end: G, seat: number): number {
  const gains = rules.scores(end).map((score, other) => (score - entry(start, other, 'score')) * (rules.fewest ? -1 : 1));
  const rivals = gains.filter((_, other) => !bond(seat, other, gains.length));
  return entry(gains, seat, 'gain') - mean(rivals);
}

export function gradeOf(cost: number, error: number, swing: number, chosen: boolean): Grade {
  if (chosen) return 'best';
  const share = cost / swing;
  if (cost < error * SURE || share < TRIFLE) return 'good';
  return share < GRAVE ? 'inaccurate' : 'mistake';
}

function faulty(grade: Grade): boolean {
  return grade === 'inaccurate' || grade === 'mistake';
}

function finished<G, P, T>({ rules }: Study<G, P, T>, game: G, seat: number, option: P): G | null {
  try {
    return followed(rules, rules.play(game, seat, option), LONGEST);
  } catch (error) {
    if (error instanceof GameError || error instanceof Stranded) return null;
    throw error;
  }
}

function credible<G, P, T>({ rules }: Study<G, P, T>, game: G, seat: number, advice: Named): boolean {
  return !BIDS.includes(advice.type) || keyOf(rules.decide(rules.table(game, seat), seat, [])) === sameness(advice);
}

function likely(margins: readonly number[]): number {
  const range = spread(margins);
  return range === 0 ? chanceOf(mean(margins)) : 1 / (1 + Math.exp(-STEEP * mean(margins) / range));
}

function choicesOf<G, P, T>(study: Study<G, P, T>, game: G, seat: number): P[] {
  return [...new Map(study.options(game, seat).map(option => [keyOf(option), option])).values()];
}

function simulated<G, P, T>(study: Study<G, P, T>, start: readonly number[], game: G, seat: number, options: readonly P[], enough: (world: number) => boolean): (readonly number[] | null)[] {
  const margins: number[][] = options.map(() => []);
  const dead = new Set<number>();
  const seed = token();
  for (let world = 0; !enough(world); world += 1) {
    const guess = structuredClone(game);
    study.veil(guess, seat, `${seed} ${String(world)}`);
    options.forEach((option, order) => {
      const end = dead.has(order) ? null : finished(study, structuredClone(guess), seat, option);
      if (end === null) dead.add(order);
      else entry(margins, order, 'option').push(marginOf(study, start, end, seat));
    });
  }
  return margins.map((found, order) => (dead.has(order) ? null : found));
}

function lossOf(best: readonly number[], other: readonly number[]): { readonly cost: number; readonly error: number } {
  const losses = best.map((margin, world) => margin - entry(other, world, 'margin'));
  return { cost: mean(losses), error: spread(losses) / Math.sqrt(losses.length) };
}

function weighed<G, P, T>(study: Study<G, P, T>, start: readonly number[], { game, seat, play }: Moment<G>, swing: number | null, patience: Patience): Weighed | null {
  const chosen = keyOf(play);
  const options = choicesOf(study, game, seat);
  const index = options.findIndex(option => keyOf(option) === chosen);
  if (index < 0 || options.length < 2) return null;
  const until = performance.now() + patience.time;
  const margins = simulated(study, start, game, seat, options, world => world >= patience.least && (world >= patience.most || performance.now() >= until));
  const own = entry(margins, index, 'option');
  const alive = [...margins.entries()].flatMap(([order, found]) => (found === null ? [] : [{ order, found }]));
  const top = best(alive, ({ order, found }) => mean(found) + (order === index ? Number.EPSILON : 0));
  if (own === null || top === null || alive.length < 2) return null;
  const { cost, error } = lossOf(top.found, own);
  const range = swing ?? Math.max(spread(own), Number.EPSILON);
  const better = named(entry(options, top.order, 'option'));
  const found = gradeOf(cost, error, range, top.order === index || cost === 0);
  const grade = faulty(found) && !credible(study, game, seat, better) ? 'good' : found;
  return { chance: likely(own), swing: range, verdict: { grade, cost, better: faulty(grade) ? better : null } };
}

function shotOf<G, P, T extends AnyTable>(rules: Rules<G, P, T>, { game, seat, play }: Omit<Moment<G>, 'by'>, you: number): { readonly shot: Shot; readonly next: G } {
  const after = playedOn(rules, structuredClone(game), seat, play);
  const next = rested(rules, structuredClone(after));
  return { shot: { seat, move: laidNow(named(play), rules.table(game, seat)), before: rules.table(game, you), after: rules.table(after, you), rested: rules.table(next, you) }, next };
}

function lineFrom<G, P, T extends AnyTable>({ rules }: Study<G, P, T>, game: G, seat: number, first: P, you: number, seats: number): Shot[] {
  const shots: Shot[] = [];
  let [state, turn, play]: [G, number | null, P] = [structuredClone(game), seat, first];
  while (turn !== null && shots.length < seats * LINE) {
    const { shot, next } = shotOf(rules, { game: state, seat: turn, play }, you);
    shots.push(shot);
    state = next;
    turn = rules.turn(state);
    if (turn !== null) play = rules.decide(rules.table(state, turn), turn, []);
  }
  return shots;
}

function graded<G, P, T>(study: Study<G, P, T>, start: readonly number[], game: G, seat: number, options: readonly P[], { worlds, caution, time }: Care): Choice[] {
  if (options.length < 2) return [];
  const until = performance.now() + time;
  const late = (): boolean => performance.now() > until;
  const found = simulated(study, start, game, seat, options, world => world >= worlds || (world >= LEAST && late()));
  const alive = found.flatMap((margins, order) => (margins === null ? [] : [{ move: named(entry(options, order, 'option')), margins }]));
  const top = best(alive, ({ margins }) => mean(margins));
  if (top === null || alive.length < 2) return [];
  const swing = Math.max(spread(top.margins), Number.EPSILON);
  return alive.map(({ move, margins }) => {
    const { cost, error } = lossOf(top.margins, margins);
    return { move, cost, grade: gradeOf(cost, error * caution, swing, move === top.move) };
  });
}

function teaching(choices: readonly Choice[], share: number): boolean {
  const right = choices.filter(({ grade }) => !faulty(grade)).length;
  return right < choices.length && (choices.length === 2 || right <= choices.length * share);
}

function examined<G, P, T>(study: Study<G, P, T>, start: readonly number[], game: G, seat: number, worlds: number): Choice[] {
  const options = choicesOf(study, game, seat);
  const glance = graded(study, start, game, seat, options, { worlds: Math.ceil(worlds / GLANCE), caution: HINT, time: GLIMPSE });
  if (!teaching(glance, PROMISING)) return [];
  return graded(study, start, game, seat, options, { worlds: worlds * DEEPER, caution: CERTAIN, time: STUDY });
}

function hunted<G, P, T extends AnyTable>(study: Study<G, P, T>, { seed, hands, worlds }: Hunt): Exercise[] {
  const { rules } = study;
  const found: Exercise[] = [];
  const shuffled = (hand: number): Shuffle => shufflesOf(`${seed} ${String(hand)}`);
  let game = rules.begin(entry(rules.seats, 0, 'size'), false, shuffled(0));
  for (let hand = 0; hand < hands; hand += 1) {
    if (hand > 0) game = rules.again(game, shuffled(hand));
    const start = rules.scores(game);
    for (;;) {
      game = rested(rules, game);
      const seat = rules.turn(game);
      if (seat === null) break;
      const table = rules.table(game, seat);
      const play = rules.decide(table, seat, []);
      const choices = seat === LEARNER ? examined(study, start, game, seat, worlds) : [];
      if (teaching(choices, TELLING) && choices.every(({ grade, move }) => grade !== 'best' || credible(study, game, seat, move))) found.push({ theme: decisionOf(table, choices), game: structuredClone(game), choices });
      game = rules.play(game, seat, play);
    }
  }
  return found;
}

interface Hand<G> {
  readonly deal: number;
  readonly told: readonly { readonly moment: Moment<G>; readonly shot: Shot }[];
  readonly start: readonly number[];
  readonly own: number;
}

export function reviewed<G, P, T extends AnyTable>(study: Study<G, P, T>): Reviewer {
  const { rules } = study;
  const chosen = (game: G, seat: number, move: Named): P | undefined => study.options(game, seat).find(option => keyOf(option) === sameness(move));
  const judge = ({ deal, told, start, own }: Hand<G>, you: number, tell: (report: Report) => void, patience: Patience): void => {
    const hurried = { ...patience, time: Math.min(patience.time, patience.total / Math.max(own, 1)) };
    let swing: number | null = null;
    told.forEach(({ moment }, index) => {
      if (moment.seat !== you) return;
      const judged = weighed(study, start, moment, swing, hurried);
      if (judged === null) return;
      swing = judged.swing;
      const better = judged.verdict.better === null ? undefined : chosen(moment.game, you, judged.verdict.better);
      const line = better === undefined ? [] : lineFrom(study, moment.game, you, better, you, start.length);
      tell({ type: 'judged', index: deal + index, chance: judged.chance, verdict: { ...judged.verdict, line } });
    });
  };
  const review: Reviewer['review'] = ({ recordings, you }, tell, patience) => {
    let length = 0;
    const hands = recordings.map(recording => {
      const { moments, end } = lineOf(rules, recording as Recording<G>);
      const [opening] = moments;
      if (opening === undefined) throw new Error('there is nothing to review');
      const told = moments.map(moment => ({ moment, shot: shotOf(rules, moment, you).shot })).filter(({ shot }) => !sameCards(shot.before, shot.after));
      const deal = length;
      length += told.length;
      return { deal, told, end, start: rules.scores(opening.game), own: told.filter(({ moment: { game, seat } }) => seat === you && choicesOf(study, game, seat).length > 1).length };
    });
    const last = hands.at(-1);
    if (last === undefined) throw new Error('there is nothing to review');
    tell({ type: 'shots', shots: hands.flatMap(({ told }) => told.map(({ shot }) => shot)), deals: hands.map(({ deal }) => deal), judged: hands.reduce((sum, { own }) => sum + own, 0) });
    for (const hand of hands) judge(hand, you, tell, patience);
    tell({ type: 'judged', index: length, chance: chanceOf(marginOf(study, last.start, last.end, you)), verdict: null });
    tell({ type: 'done' });
  };
  const attempt: Reviewer['attempt'] = ({ state, play }) => {
    try {
      const { shot, next } = shotOf(rules, { game: state as G, seat: LEARNER, play: play }, LEARNER);
      return { type: 'tried', shot, state: next };
    } catch (error) {
      if (error instanceof GameError) return { type: 'refused', reason: error.message };
      throw error;
    }
  };
  const show: Reviewer['show'] = ({ state, best: move }) => {
    const play = chosen(state as G, LEARNER, move);
    if (play === undefined) throw new Error('the best move of the exercise is not legal');
    return { type: 'shown', line: lineFrom(study, state as G, LEARNER, play, LEARNER, rules.scores(state as G).length) };
  };
  return { review, attempt, show, picture: state => rules.table(state as G, LEARNER), hunt: hunt => hunted(study, hunt) };
}
