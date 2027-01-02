import { readFile, writeFile } from 'node:fs/promises';
import { WAYS } from './pages.ts';
import { donationsIn } from './places.ts';
import { filled } from './template.ts';

const SOLITAIRES = ['solitario', 'solitario/piramide', 'solitario/spider'];

export async function writeSolitaires(out: string): Promise<void> {
  const outcome = filled((await readFile(new URL('solitaire-outcome.html', import.meta.url), 'utf8')).trim(), { ways: WAYS, donations: donationsIn('it') });
  await Promise.all(SOLITAIRES.map(async name => { await writeFile(`${out}/${name}.html`, filled(await readFile(`site/${name}.html`, 'utf8'), { outcome })); }));
}
