import { build, type BuildOptions } from 'esbuild';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { POINTER_COLORS, pointerFile, pointerSvg } from '../src/pointers.ts';
import { writeCourses } from './courses.ts';
import { scriptsAbroad, writeAbroad } from './abroad/pages.ts';
import { writeDonations } from './goals.ts';
import { gamePages } from './pages.ts';
import { writePictures } from './pictures.ts';
import { SOCIAL_PAGES, socialPages } from './social/pages.ts';
import { writeSolitaires } from './solitaires.ts';
import { filled } from './template.ts';
import { homeTiles } from './tiles.ts';
import { writeTrials } from './trials.ts';
import { tournamentsPage } from './tournaments/page.ts';

await rm('dist', { recursive: true, force: true });
await cp('site', 'dist', { recursive: true });
await mkdir('dist/pointers');
await mkdir('dist/tornei');
await Promise.all([...await gamePages(), ...await socialPages()].map(({ file, html }) => writeFile(`dist/${file}`, html)));
await writeFile('dist/index.html', filled(await readFile('site/index.html', 'utf8'), { games: homeTiles() }));
await writeCourses('dist');
await writeTrials('dist');
await writeSolitaires('dist');
await writeAbroad();
await writeDonations('dist');
await writeFile('dist/tornei.html', await tournamentsPage());
await writePictures('dist');
await Promise.all(POINTER_COLORS.map(async (color, seat) => { await writeFile(`dist${pointerFile(seat)}`, pointerSvg(color)); }));
const ENTRIES: Readonly<Record<string, string>> = { ...Object.fromEntries(SOCIAL_PAGES.map(({ script }) => [script, `src/client/social/${script}.ts`])), fiches: 'src/client/chips/main.ts', scala40: 'src/client/scala40/main.ts', briscola: 'src/client/briscola/main.ts', scopa: 'src/client/scopa/main.ts', burraco: 'src/client/burraco/main.ts', tressette: 'src/client/tressette/main.ts', 'asso-piglia-tutto': 'src/client/scopa/asso.ts', 'scopone-scientifico': 'src/client/scopa/scopone.ts', ramino: 'src/client/scala40/ramino.ts', stoppa: 'src/client/stoppa/main.ts', 'briscola-in-5': 'src/client/chiamata/main.ts', 'tressette-a-perdere': 'src/client/tressette/perdere.ts', cirulla: 'src/client/scopa/cirulla.ts', rubamazzo: 'src/client/rubamazzo/main.ts', 'la-fiera': 'src/client/fair/main.ts', canasta: 'src/client/canasta/main.ts', pinnacola: 'src/client/pinnacola/main.ts', machiavelli: 'src/client/machiavelli/main.ts', bestia: 'src/client/bestia/main.ts', 'ramino-pokerato': 'src/client/pokerato/main.ts', pinella: 'src/client/pinella/main.ts', dubito: 'src/client/dubito/main.ts', cucu: 'src/client/cucu/main.ts', 'sette-e-mezzo': 'src/client/seven/main.ts', marafone: 'src/client/marafone/main.ts', 'scopa-a-15': 'src/client/scopa/quindici.ts', asino: 'src/client/asino/main.ts', 'uomo-nero': 'src/client/asino/uomo-nero.ts', 'peppa-tencia': 'src/client/peppa/main.ts', trentuno: 'src/client/petrangola/main.ts', zecchinetta: 'src/client/zecchinetta/main.ts', telesina: 'src/client/telesina/main.ts', terziglio: 'src/client/terziglio/main.ts', 'terziglio-bolognese': 'src/client/bolognese/main.ts', belote: 'src/client/belote/main.ts', tarocchino: 'src/client/tarocchino/main.ts', pyramid: 'src/client/solitaire/pyramid.ts', spider: 'src/client/solitaire/spider.ts', hub: 'src/client/hub.ts', review: 'src/client/review/worker.ts', theme: 'src/client/theming.ts', pages: 'src/client/pages.ts', donating: 'src/client/donating.ts', 'burraco-scorekeeper': 'src/client/scorekeeper/burraco.ts', 'scala40-scorekeeper': 'src/client/scorekeeper/scala40.ts', primiera: 'src/client/primiera.ts', tornei: 'src/client/tornei.ts', solitaire: 'src/client/solitaire/napoleon.ts' };
const COMMON: BuildOptions = {
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2022',
};
await Promise.all([{ entryPoints: ENTRIES, outdir: 'dist' }, ...scriptsAbroad(ENTRIES)].map(options => build({ ...COMMON, ...options })));
