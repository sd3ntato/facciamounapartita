import { readFile, writeFile } from 'node:fs/promises';
import { type Language, LANGUAGES } from '../src/languages.ts';
import { donationsIn } from './places.ts';
import { filled } from './template.ts';

const RAISED = 0;

interface Goal {
  readonly names: Readonly<Record<Language, string>>;
  readonly euros: number;
}

const GOALS: readonly Goal[] = [
  { names: { it: 'Pubblicare sul Play Store', en: 'Publish on the Play Store', fr: 'Publier sur le Play Store' }, euros: 25 },
  { names: { it: 'Pubblicare sull’App Store', en: 'Publish on the App Store', fr: 'Publier sur l’App Store' }, euros: 99 },
];
const OUT_OF: Readonly<Record<Language, string>> = { it: 'su', en: 'of', fr: 'sur' };

export function reached(raised: number, euros: readonly number[]): number[] {
  let left = raised;
  return euros.map(wanted => {
    const given = Math.min(left, wanted);
    left -= given;
    return given;
  });
}

function goalsIn(language: Language): string {
  const given = reached(RAISED, GOALS.map(({ euros }) => euros));
  return GOALS.map(({ names, euros }, index) => {
    const [name, sum] = [names[language], String(given[index])];
    return `<li><span>${name}</span> <span>${sum} ${OUT_OF[language]} ${String(euros)} €</span><progress value="${sum}" max="${String(euros)}" aria-label="${name}"></progress></li>`;
  }).join('');
}

export async function writeDonations(out: string): Promise<void> {
  await Promise.all(LANGUAGES.map(async language => {
    const file = `${donationsIn(language)}.html`;
    await writeFile(`${out}${file}`, filled(await readFile(`site${file}`, 'utf8'), { goals: goalsIn(language) }));
  }));
}
