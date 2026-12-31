import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { shufflesOf, token } from '../src/game/random.ts';
import { rested } from '../src/game/replaying.ts';
import type { Studied } from '../src/game/kin.ts';
import { MACHIAVELLI_RULES } from '../src/machiavelli/rules.ts';
import type { Choice, Exercise } from '../src/review/report.ts';
import { named } from '../src/review/naming.ts';
import { LEARNER } from '../src/review/review.ts';
import { pondered, REVIEWERS } from '../src/review/studies.ts';
import { type Strategy, STRATEGIES } from './strategies.ts';

const EACH = 8;
const WORLDS = 60;
const HANDS = 2;
const LAYING: readonly string[] = ['lay', 'stage', 'attach', 'swap'];

function rearranging(seed: string): Exercise[] {
  const rules = MACHIAVELLI_RULES;
  let game = rules.begin(2, false, shufflesOf(seed));
  const found: Exercise[] = [];
  for (;;) {
    game = rested(rules, game);
    const seat = rules.turn(game);
    if (seat === null) return found;
    const table = rules.table(game, seat);
    const play = rules.decide(table, seat, []);
    const best = pondered(game, seat);
    if (seat === LEARNER && play.type === 'draw' && best.type === 'stage') {
      const choices: Choice[] = [{ move: named(best), grade: 'best', cost: 0 }, { move: named(play), grade: 'mistake', cost: 0 }];
      found.push({ theme: 'calare', game: structuredClone(game), choices });
    }
    game = rules.play(game, seat, play);
  }
}

function taught({ theme, choices }: Exercise, { themes }: Strategy, game: Studied): boolean {
  if (!themes.some(({ id }) => id === theme)) return false;
  return game === 'machiavelli' || !choices.some(({ move, grade }) => LAYING.includes(move.type) && grade !== 'mistake' && theme === 'scarto');
}

async function gather(game: Studied, seconds: number): Promise<void> {
  const strategy = STRATEGIES[game];
  const file = `exercises/${game}.json`;
  const known = existsSync(file) ? JSON.parse(await readFile(file, 'utf8')) as Exercise[] : [];
  const kept = new Map(strategy.themes.map(({ id }): [string, Exercise[]] => [id, known.filter(({ theme }) => theme === id)]));
  const fresh = token();
  const until = performance.now() + seconds * 1000;
  for (let hand = 0; performance.now() < until && [...kept.values()].some(({ length }) => length < EACH); hand += 1) {
    const seed = `${fresh} ${String(hand)}`;
    const found = game === 'machiavelli' ? rearranging(seed) : REVIEWERS[game].hunt({ seed, hands: HANDS, worlds: WORLDS });
    for (const [theme, positions] of kept) {
      const next = found.filter(position => position.theme === theme && taught(position, strategy, game));
      if (positions.length < EACH) positions.push(...next.slice(0, 2));
    }
  }
  const positions = [...kept.values()].flatMap(all => all.slice(0, EACH));
  await writeFile(file, `${JSON.stringify(positions)}\n`);
  process.stdout.write(`${game} ${[...kept].map(([theme, { length }]) => `${theme} ${String(Math.min(length, EACH))}`).join(', ')}\n`);
}

const [seconds, ...games] = process.argv.slice(2);
if (seconds === undefined || games.length === 0) throw new Error('usage: exercises.ts <seconds for each game> <game>…');
await mkdir('exercises', { recursive: true });
for (const game of games) await gather(game as Studied, Number(seconds));
