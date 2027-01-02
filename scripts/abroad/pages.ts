import { type BuildOptions } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { studied, TITLES } from '../../src/game/kin.ts';
import type { GameName } from '../../src/game/rules.ts';
import { type Lessons, lessonsOf, lessonsPage, TEMPLATE as LESSONS } from '../courses.ts';
import { ENGLISH } from '../english/tongue.ts';
import { FRENCH } from '../french/tongue.ts';
import { type GamePage, gameTemplate, PAGES, parts } from '../pages.ts';
import { ABROAD, addressIn, placeIn } from '../places.ts';
import { filled } from '../template.ts';
import { fanOf } from '../tiles.ts';
import { speaking, translatedPage } from './translating.ts';
import type { Told, Tongue } from './tongue.ts';
import { writeTrialsAbroad } from '../trials.ts';

const TONGUES: readonly Tongue[] = [ENGLISH, FRENCH];
const WRITTEN = ['decks', 'lengths', 'levels', 'saving', 'strategy', 'sizes', 'pairs', 'team', 'table'] as const;
const HIDING = '<link rel="stylesheet" href="/abroad.css">';

function toldIn({ games, language }: Tongue, game: GameName): Told {
  const told = games[game];
  if (told === undefined) throw new Error(`${game} has no words in ${language}`);
  return told;
}

function others({ language }: Tongue, game: GameName): GameName[] {
  return ABROAD[language].filter(other => other !== game);
}

function gamePage(template: string, tongue: Tongue, game: GameName): string {
  const { language, page: words, partners } = tongue;
  const page: GamePage = { ...PAGES[game], ...toldIn(tongue, game) };
  const made = parts(game, page, placeIn(language, game, ''), partners);
  const told = Object.fromEntries(WRITTEN.map(part => [part, translatedPage(made[part] ?? '', words)]));
  const elsewhere = others(tongue, game).map(other => `<a class="button" href="${addressIn(language, other, '')}" data-label="elsewhere-${other}">${TITLES[other].toLowerCase()}</a>`).join('');
  return filled(template, { ...made, ...told, elsewhere, styles: `${made.styles ?? ''}\n${HIDING}` });
}

function tile(tongue: Tongue, game: GameName): string {
  const { deck, cards } = PAGES[game];
  return `<a href="${addressIn(tongue.language, game, '')}">${fanOf({ deck, cards })}<span>${TITLES[game].toLowerCase()}</span><span class="quiet small">${toldIn(tongue, game).note}</span></a>`;
}

function strategyPage(template: string, tongue: Tongue, lessons: Lessons): string {
  const { game } = lessons;
  const { language, strategyOf, practise, trials: { tap } } = tongue;
  const { strategy, art } = toldIn(tongue, game);
  return lessonsPage(template, lessons, {
    strategy, art, practise, tap,
    place: placeIn(language, game, '/strategia'),
    others: others(tongue, game).map(other => `<a href="${addressIn(language, other, '/strategia')}">${strategyOf(TITLES[other].toLowerCase())}</a>`).join(' · '),
  });
}

async function writeTongue(tongue: Tongue): Promise<void> {
  const { language, page } = tongue;
  const folder = `dist/${language}`;
  const [game, lessons] = await Promise.all([gameTemplate(), readFile(LESSONS, 'utf8')].map(async file => translatedPage(await file, page)));
  if (game === undefined || lessons === undefined) throw new Error(`the pages in ${language} have no templates`);
  await mkdir(`${folder}/exercises`, { recursive: true });
  await Promise.all(ABROAD[language].map(async name => {
    await mkdir(`${folder}/${name}`, { recursive: true });
    await writeFile(`${folder}/${name}.html`, gamePage(game, tongue, name));
    if (!studied(name)) return;
    const taught = await lessonsOf(name);
    await writeFile(`dist${addressIn(language, name, '/strategia')}.html`, strategyPage(lessons, tongue, taught));
    await writeFile(`${folder}/exercises/${name}.json`, JSON.stringify({ ...taught.course, themes: toldIn(tongue, name).strategy.themes }));
  }));
  await writeTrialsAbroad('dist', language, tongue.trials, name => toldIn(tongue, name).strategy.themes);
  await writeFile(`${folder}.html`, filled(await readFile(`site/${language}.html`, 'utf8'), { games: ABROAD[language].map(name => tile(tongue, name)).join('\n') }));
}

export async function writeAbroad(): Promise<void> {
  await Promise.all(TONGUES.map(writeTongue));
}

export function scriptsAbroad(entries: Readonly<Record<string, string>>): BuildOptions[] {
  return TONGUES.map(({ language, code, wording }) => ({
    entryPoints: Object.fromEntries(ABROAD[language].map(game => [game, entries[game] ?? ''])),
    outdir: `dist/${language}`,
    plugins: [speaking(code, wording)],
  }));
}
