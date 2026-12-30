import { build } from 'esbuild';
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { POINTER_COLORS, pointerFile, pointerSvg } from '../src/pointers.ts';
import { gamePages } from './pages.ts';
import { SOCIAL_PAGES, socialPages } from './social/pages.ts';
import { tournamentsPage } from './tournaments/page.ts';

await rm('dist', { recursive: true, force: true });
await cp('site', 'dist', { recursive: true });
await mkdir('dist/pointers');
await mkdir('dist/tornei');
await Promise.all([...await gamePages(), ...await socialPages()].map(({ file, html }) => writeFile(`dist/${file}`, html)));
await writeFile('dist/tornei.html', await tournamentsPage());
await Promise.all(POINTER_COLORS.map(async (color, seat) => { await writeFile(`dist/${pointerFile(seat)}`, pointerSvg(color)); }));
await build({
  entryPoints: { ...Object.fromEntries(SOCIAL_PAGES.map(({ script }) => [script, `src/client/social/${script}.ts`])), scala40: 'src/client/scala40/main.ts', briscola: 'src/client/briscola/main.ts', scopa: 'src/client/scopa/main.ts', burraco: 'src/client/burraco/main.ts', tressette: 'src/client/tressette/main.ts', 'asso-piglia-tutto': 'src/client/scopa/asso.ts', 'scopone-scientifico': 'src/client/scopa/scopone.ts', ramino: 'src/client/scala40/ramino.ts', stoppa: 'src/client/stoppa/main.ts', 'briscola-in-5': 'src/client/chiamata/main.ts', 'tressette-a-perdere': 'src/client/tressette/perdere.ts', cirulla: 'src/client/scopa/cirulla.ts', rubamazzo: 'src/client/rubamazzo/main.ts', 'la-fiera': 'src/client/fair/main.ts', canasta: 'src/client/canasta/main.ts', pinnacola: 'src/client/pinnacola/main.ts', machiavelli: 'src/client/machiavelli/main.ts', bestia: 'src/client/bestia/main.ts', 'ramino-pokerato': 'src/client/pokerato/main.ts', pinella: 'src/client/pinella/main.ts', dubito: 'src/client/dubito/main.ts', cucu: 'src/client/cucu/main.ts', 'sette-e-mezzo': 'src/client/seven/main.ts', marafone: 'src/client/marafone/main.ts', pyramid: 'src/client/solitaire/pyramid.ts', spider: 'src/client/solitaire/spider.ts', hub: 'src/client/hub.ts', theme: 'src/client/theming.ts', pages: 'src/client/pages.ts', 'burraco-scorekeeper': 'src/client/scorekeeper/burraco.ts', 'scala40-scorekeeper': 'src/client/scorekeeper/scala40.ts', primiera: 'src/client/primiera.ts', tornei: 'src/client/tornei.ts', solitaire: 'src/client/solitaire/napoleon.ts' },
  outdir: 'dist',
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2022',
});
