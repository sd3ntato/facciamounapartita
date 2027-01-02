import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { GAMES, othersThan, type Studied, studied, TITLES } from '../src/game/kin.ts';
import type { Course, Exercise } from '../src/review/report.ts';
import { REVIEWERS } from '../src/review/studies.ts';
import { PAGES } from './pages.ts';
import { type Strategy, STRATEGIES } from './strategies.ts';
import { type Place, placeIn } from './places.ts';
import { filled } from './template.ts';
import { trial } from './trial.ts';

export interface Lessons {
  readonly game: Studied;
  readonly course: Course;
}

function spread(exercises: readonly Exercise[]): Exercise[] {
  const themes = new Set(exercises.map(({ theme }) => theme));
  return [...themes].flatMap(id => {
    const own = exercises.filter(({ theme }) => theme === id);
    return [...own.filter((_, at) => at % 2 === 0), ...own.filter((_, at) => at % 2 === 1)];
  });
}

export async function lessonsOf(game: Studied): Promise<Lessons> {
  const exercises = JSON.parse(await readFile(new URL(`../exercises/${game}.json`, import.meta.url), 'utf8')) as Exercise[];
  const positions = spread(exercises).map(({ theme, game: state, choices }) => ({ theme, game: state, choices, table: REVIEWERS[game].picture(state) }));
  const themes = STRATEGIES[game].themes.filter(({ id }) => positions.some(({ theme }) => theme === id));
  if (themes.length === 0) throw new Error(`${game} has no exercises: run scripts/exercises.ts`);
  return { game, course: { themes, positions } };
}

async function lessons(): Promise<Lessons[]> {
  return Promise.all(GAMES.filter(studied).map(lessonsOf));
}

export const TEMPLATE = new URL('strategy.html', import.meta.url);
const NEIGHBOURS = 2;
const GLI: ReadonlySet<number> = new Set([8, 11]);

function counted(count: number): string {
  return count === 1 ? 'prova l’esercizio' : `prova ${GLI.has(count) ? 'gli' : 'i'} ${String(count)} esercizi`;
}

export interface Pieces {
  readonly strategy: Strategy;
  readonly art: string;
  readonly place: Place;
  readonly others: string;
  readonly practise: (count: number) => string;
  readonly tap: string;
}

export function lessonsPage(template: string, { game, course }: Lessons, { strategy: { heading, description, intro, themes }, art, place, others, practise, tap }: Pieces): string {
  const told = themes.map(({ id, title, text }) => {
    const count = course.positions.filter(({ theme }) => theme === id).length;
    return count === 0 ? [] : [`<h2 id="${id}">${title}</h2>\n<p>${text}</p>\n${trial({ address: `${place.address}#esercizi-${id}`, caption: practise(count), tap })}`];
  });
  return filled(template, { ...place, game, heading, description, intro, art, others, title: TITLES[game].toLowerCase(), themes: told.flat().join('\n') });
}

function italian({ game }: Lessons): Pieces {
  return {
    strategy: STRATEGIES[game],
    art: PAGES[game].art,
    place: placeIn('it', game, '/strategia'),
    others: othersThan(game).filter(studied).slice(0, NEIGHBOURS).map(other => `<a href="/${other}/strategia">strategia: ${TITLES[other].toLowerCase()}</a>`).join(' · '),
    practise: counted,
    tap: 'tocca per provare',
  };
}

export async function writeCourses(folder: string): Promise<void> {
  const template = await readFile(TEMPLATE, 'utf8');
  await mkdir(`${folder}/esercizi`);
  await Promise.all((await lessons()).flatMap(one => [
    writeFile(`${folder}/esercizi/${one.game}.json`, JSON.stringify(one.course)),
    writeFile(`${folder}/${one.game}/strategia.html`, lessonsPage(template, one, italian(one))),
  ]));
}
