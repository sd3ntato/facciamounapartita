import { readFile, writeFile } from 'node:fs/promises';
import { GAMES, studied } from '../src/game/kin.ts';
import type { GameName } from '../src/game/rules.ts';
import type { Theme } from '../src/review/report.ts';
import { lessonsOf } from './courses.ts';
import { ABROAD, addressIn, type Foreign } from './places.ts';
import { trial } from './trial.ts';

type Spots = Readonly<Record<string, string>>;

const WHOLE = 'partita';

const RULES: Readonly<Record<GameName, Spots>> = {
  briscola: { 'la presa': 'carichi', 'chi vince': 'briscole' },
  'briscola-in-5': { 'la chiamata': 'chiamare', 'le prese': 'briscole' },
  scopa: { 'il turno': 'prendere', 'la scopa': 'vuota', 'i punti': 'lasciare' },
  'scopa-a-15': { 'come si prende?': 'prendere', 'quando si fa scopa?': 'vuota', 'i punti': 'lasciare' },
  'asso-piglia-tutto': { 'cosa prende l\'asso': 'prendere', 'e se la tavola è vuota?': 'vuota', 'i punti': 'lasciare' },
  'scopone-scientifico': { 'il turno': 'prendere', 'la scopa': 'vuota', 'i punti': 'lasciare' },
  cirulla: { 'cosa prende l\'asso?': 'prendere', 'i punti': 'lasciare' },
  rubamazzo: { 'quando si ruba il mazzo?': 'prendere', 'si è obbligati a prendere?': 'lasciare' },
  tressette: { 'la presa': 'rispondere', 'quanto valgono': 'scartare', 'in due': 'uscire' },
  'tressette-a-perdere': { 'la presa': 'rispondere', 'i punti da evitare': 'scartare' },
  'peppa-tencia': { 'quali carte si passano?': 'give', 'come si gioca?': 'rispondere', 'quanto valgono le carte?': 'scartare' },
  belote: { 'chi sceglie la briscola?': 'chiamare', 'che carta bisogna giocare?': 'rispondere' },
  tarocchino: { 'come si gioca?': 'rispondere', 'a cosa serve il matto?': 'scartare', 'cosa sono le cricche?': 'bury' },
  'terziglio-bolognese': { 'come si chiama?': 'chiamare', 'cosa si fa con il pozzo?': 'bury', 'come si gioca la mano?': 'uscire' },
  terziglio: { 'come si chiama?': 'chiamare', 'cosa si fa con il monte?': 'bury', 'come si gioca la mano?': 'uscire' },
  marafone: { 'l\'ordine delle carte': 'name', 'si deve rispondere al seme?': 'rispondere', 'quanto valgono le carte?': 'scartare' },
  scala40: { 'il turno': 'raccogliere', 'dopo l\'apertura': 'scarto', 'la chiusura': WHOLE },
  ramino: { 'il turno': 'scarto', 'la chiusura': WHOLE },
  burraco: { 'il turno': 'raccogliere', 'le combinazioni': 'scarto', 'la chiusura': WHOLE },
  canasta: { 'il turno': 'pescare', 'le combinazioni': 'scarto', 'quando si può prendere il pozzo?': 'raccogliere', 'come si chiude?': WHOLE },
  pinnacola: { 'come si prende dagli scarti?': 'raccogliere', 'le combinazioni': 'scarto', 'come si chiude?': WHOLE },
  pinella: { 'come si prende dagli scarti?': 'raccogliere', 'cosa si può calare?': 'scarto', 'come si chiude?': WHOLE },
  machiavelli: { 'cosa si può fare con le carte sul tavolo?': 'calare', 'chi vince?': WHOLE },
  'ramino-pokerato': { 'come si punta?': 'puntare', 'quali combinazioni valgono?': 'scarto' },
  stoppa: { 'le puntate': 'puntare', 'la stoppata': 'open' },
  telesina: { 'chi parla per primo?': 'parola', 'qual è l\'ordine dei punti?': 'puntare' },
  bestia: { 'chi gioca e chi passa?': 'entrare', 'si possono cambiare le carte?': 'change', 'si deve rispondere al seme?': 'uscire' },
  dubito: { 'quando si può mentire?': 'calare', 'chi può dire dubito?': 'dubitare' },
  trentuno: { 'come si comincia?': 'monte', 'cosa si fa al proprio turno?': 'cambiare', 'cosa succede quando uno bussa?': 'bussare' },
  cucu: { 'come si cambia la carta?': 'trade', 'chi perde la vita?': 'hold' },
  'sette-e-mezzo': { 'come si gioca una mano?': WHOLE, 'come gioca il banco?': 'carta' },
  'la-fiera': { 'quanti sono i premi?': 'puntare', 'si possono vendere le proprie carte?': 'offer' },
  asino: { 'chi è l\'asino?': WHOLE },
  'uomo-nero': { 'chi perde?': WHOLE },
  zecchinetta: { 'cosa succede dopo?': WHOLE },
};

const DOUBTS = {
  briscola: { 'è obbligatorio rispondere al seme?': 'lasciare', 'vale di più il 3 o il 7?': 'carichi' },
  burraco: { 'si prende una carta o tutti gli scarti?': 'raccogliere', 'si può scartare la pinella? e il jolly?': 'scarto' },
  scala40: { 'si può prendere dal pozzo prima di aprire?': 'raccogliere', 'si può scartare il jolly?': 'scarto' },
  scopa: { 'si prende la carta uguale o la somma?': 'prendere', 'si è obbligati a prendere?': 'lasciare' },
  tressette: { 'bisogna sempre rispondere al seme?': 'rispondere', 'che fine fanno i terzi?': 'scartare' },
} as const satisfies Partial<Record<GameName, Spots>>;

interface Speech {
  readonly tap: string;
  readonly yours: (title: string) => string;
}

const ITALIAN: Speech = { tap: 'tocca per provare', yours: title => `prova tu: ${title}.` };
const ENTIRE = '<b>prova una partita vera</b> contro il computer, senza uscire da questa pagina.';
const SHOWN = 'Illustrate, con esempi di gioco interattivi.';
const DESCRIBED = 'name="description" content="';
const LINKS = '\n<p><a href="/';
const FRAMES = "img-src 'self'; frame-src 'self'";

function replaced(html: string, old: string, next: string): string {
  if (html.split(old).length !== 2) throw new Error(`the rules should say "${old}" once`);
  return html.replace(old, () => next);
}

function placed(html: string, heading: string, shown: string): string {
  const title = `>${heading}</h2>`;
  if (html.split(title).length !== 2) throw new Error(`the rules should have one section "${heading}"`);
  const start = html.indexOf(title);
  const next = html.indexOf('\n<h2', start);
  const end = next < 0 ? html.lastIndexOf(LINKS) : next;
  return `${html.slice(0, end + 1)}${shown}${html.slice(end + 1)}`;
}

function exercise(address: string, themes: readonly Theme[], theme: string, { tap, yours }: Speech): string {
  const lesson = themes.find(({ id }) => id === theme);
  if (lesson === undefined) throw new Error(`${address} has no exercises about ${theme}`);
  return trial({ address: `${address}#esercizi-${theme}`, caption: `<b>${yours(lesson.title)}</b> ${lesson.text}`, tap });
}

async function themesOf(game: GameName): Promise<readonly Theme[]> {
  return studied(game) ? (await lessonsOf(game)).course.themes : [];
}

async function trialsOf(game: GameName, html: string, spots: Spots): Promise<string> {
  const themes = await themesOf(game);
  return Object.entries(spots).reduce((page, [heading, theme]) => placed(page, heading, theme === WHOLE ? trial({ address: `/${game}#prova`, caption: ENTIRE, tap: ITALIAN.tap }) : exercise(`/${game}`, themes, theme, ITALIAN)), html);
}

function announced(html: string): string {
  const [, title = ''] = /<title>([^<]+)<\/title>/u.exec(html) ?? [];
  const [, heading = ''] = /<h1>([^<]+)<\/h1>/u.exec(html) ?? [];
  const [, about = ''] = /<meta name="description" content="([^"]+)">/u.exec(html) ?? [];
  const words = title.split(/\b(regole)\b/iu);
  if (words.length !== 3) throw new Error(`the title "${title}" should say regole once`);
  const [before, rules, after] = words;
  const changes: readonly (readonly [string, string])[] = [
    [`<title>${title}</title>`, `<title>${String(before)}${String(rules)} illustrate e interattive${String(after)}</title>`],
    [`name="description" content="${about}"`, `name="description" content="${about} ${SHOWN}"`],
    ['</h1>\n', `</h1>\n<p>${heading.charAt(0).toUpperCase()}${heading.slice(1)}, illustrate e con esempi di gioco interattivi: si provano in questa pagina, sul tavolo vero.</p>\n`],
  ];
  return changes.reduce((page, [old, next]) => replaced(page, old, next), html);
}

function framing(html: string): string {
  return replaced(html, "img-src 'self'", FRAMES);
}

async function rewrite(file: string, change: (html: string) => string | Promise<string>): Promise<void> {
  await writeFile(file, await change(await readFile(file, 'utf8')));
}

export async function writeTrials(folder: string): Promise<void> {
  await Promise.all([
    ...GAMES.map(game => rewrite(`${folder}/${game}/regole.html`, async html => framing(announced(await trialsOf(game, html, RULES[game]))))),
    ...Object.entries(DOUBTS).map(([game, spots]) => rewrite(`${folder}/${game}/dubbi.html`, async html => framing(replaced(await trialsOf(game as keyof typeof DOUBTS, html, spots), DESCRIBED, `${DESCRIBED}Con esempi interattivi. `)))),
  ]);
}

export interface Abroad extends Speech {
  readonly rules: Readonly<Partial<Record<GameName, Spots>>>;
}

export async function writeTrialsAbroad(folder: string, language: Foreign, speech: Abroad, themesIn: (game: GameName) => readonly Theme[]): Promise<void> {
  await Promise.all(ABROAD[language].map(game => rewrite(`${folder}${addressIn(language, game, '/regole')}.html`, html => {
    const spots = speech.rules[game];
    if (spots === undefined) throw new Error(`the rules of ${game} have no exercises in ${language}`);
    return framing(Object.entries(spots).reduce((page, [heading, theme]) => placed(page, heading, exercise(addressIn(language, game, ''), themesIn(game), theme, speech)), html));
  })));
}
