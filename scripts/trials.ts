import { readFile, writeFile } from 'node:fs/promises';
import { GAMES, type Studied, studied } from '../src/game/kin.ts';
import type { GameName } from '../src/game/rules.ts';
import { lessonsOf } from './courses.ts';

type Spots = Readonly<Record<string, string>>;

const SPOTS: Readonly<Record<Studied, Spots>> = {
  briscola: { 'la presa': 'carichi', 'chi vince': 'briscole' },
  'briscola-in-5': { 'la chiamata': 'chiamare', 'le prese': 'briscole' },
  scopa: { 'il turno': 'prendere', 'la scopa': 'vuota', 'i punti': 'lasciare' },
  'scopa-a-15': { 'come si prende?': 'prendere', 'quando si fa scopa?': 'vuota', 'i punti': 'lasciare' },
  'asso-piglia-tutto': { 'cosa prende l\'asso': 'prendere', 'e se la tavola è vuota?': 'vuota', 'i punti': 'lasciare' },
  'scopone-scientifico': { 'il turno': 'prendere', 'la scopa': 'vuota', 'i punti': 'lasciare' },
  cirulla: { 'come si prende?': 'prendere', 'i punti': 'lasciare' },
  rubamazzo: { 'quando si ruba il mazzo?': 'prendere', 'si è obbligati a prendere?': 'lasciare' },
  tressette: { 'l\'ordine': 'uscire', 'la presa': 'rispondere', 'quanto valgono': 'scartare' },
  'tressette-a-perdere': { 'la presa': 'rispondere', 'i punti da evitare': 'scartare' },
  'peppa-tencia': { 'quali carte si passano?': 'give', 'come si gioca?': 'rispondere', 'quanto valgono le carte?': 'scartare' },
  belote: { 'chi sceglie la briscola?': 'chiamare', 'che carta bisogna giocare?': 'rispondere' },
  tarocchino: { 'come si danno le carte?': 'bury', 'come si gioca?': 'rispondere', 'a cosa serve il matto?': 'scartare' },
  terziglio: { 'come si chiama?': 'chiamare', 'cosa si fa con il monte?': 'bury', 'come si gioca la mano?': 'uscire' },
  marafone: { 'chi sceglie la briscola?': 'name', 'si deve rispondere al seme?': 'rispondere', 'quanto valgono le carte?': 'scartare' },
  scala40: { 'il turno': 'raccogliere', 'la chiusura': 'scarto' },
  ramino: { 'il turno': 'scarto' },
  burraco: { 'il turno': 'raccogliere', 'la chiusura': 'scarto' },
  canasta: { 'il turno': 'pescare', 'quando si può prendere il pozzo?': 'raccogliere', 'come si chiude?': 'scarto' },
  pinnacola: { 'come si prende dagli scarti?': 'raccogliere', 'come si chiude?': 'scarto' },
  pinella: { 'come si prende dagli scarti?': 'raccogliere', 'come si chiude?': 'scarto' },
  machiavelli: { 'cosa si può fare con le carte sul tavolo?': 'calare' },
  'ramino-pokerato': { 'come si punta?': 'puntare', 'come si gioca la mano?': 'scarto' },
  stoppa: { 'le puntate': 'puntare', 'la stoppata': 'open' },
  telesina: { 'chi parla per primo?': 'parola', 'qual è l\'ordine dei punti?': 'puntare' },
  bestia: { 'chi gioca e chi passa?': 'entrare', 'si possono cambiare le carte?': 'change', 'si deve rispondere al seme?': 'uscire' },
  dubito: { 'cosa si deve calare?': 'calare', 'chi può dire dubito?': 'dubitare' },
  trentuno: { 'come si comincia?': 'monte', 'cosa si fa al proprio turno?': 'cambiare', 'cosa succede quando uno bussa?': 'bussare' },
  cucu: { 'qual è la carta più bassa?': 'hold', 'come si cambia la carta?': 'trade' },
  'sette-e-mezzo': { 'come si gioca una mano?': 'carta' },
  'la-fiera': { 'come funziona l\'asta?': 'puntare', 'si possono vendere le proprie carte?': 'offer' },
};

const SHOWN = 'Illustrate, con esempi di gioco interattivi.';
const LINKS = '\n<p><a href="/';
const FRAMES = "img-src 'self'; frame-src 'self'";

function trial(address: string, title: string, text: string): string {
  return `<figure class="trial"><figcaption><b>${title}</b> ${text}</figcaption><div class="stage"><a href="${address}"><span>tocca per provare</span></a></div></figure>\n`;
}

function replaced(html: string, old: string, next: string): string {
  if (html.split(old).length !== 2) throw new Error(`the rules should say "${old}" once`);
  return html.replace(old, () => next);
}

function placed(html: string, heading: string, shown: string): string {
  const title = `${heading}</h2>`;
  if (html.split(title).length !== 2) throw new Error(`the rules should have one section "${heading}"`);
  const start = html.indexOf(title);
  const next = html.indexOf('\n<h2', start);
  const end = next < 0 ? html.lastIndexOf(LINKS) : next;
  return `${html.slice(0, end + 1)}${shown}${html.slice(end + 1)}`;
}

async function trialsOf(game: GameName, html: string): Promise<string> {
  if (!studied(game)) {
    const end = html.lastIndexOf(LINKS) + 1;
    return `${html.slice(0, end)}${trial(`/${game}#prova`, 'prova una partita vera', 'contro il computer, senza uscire da questa pagina.')}${html.slice(end)}`;
  }
  const { course: { themes } } = await lessonsOf(game);
  return Object.entries(SPOTS[game]).reduce((page, [heading, theme]) => {
    const lesson = themes.find(({ id }) => id === theme);
    if (lesson === undefined) throw new Error(`${game} has no exercises about ${theme}`);
    return placed(page, heading, trial(`/${game}#esercizi-${theme}`, `prova tu: ${lesson.title}.`, lesson.text));
  }, html);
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
    ["img-src 'self'", FRAMES],
    ['</h1>\n', `</h1>\n<p>${heading.charAt(0).toUpperCase()}${heading.slice(1)}, illustrate e con esempi di gioco interattivi: si provano in questa pagina, sul tavolo vero.</p>\n`],
  ];
  return changes.reduce((page, [old, next]) => replaced(page, old, next), html);
}

export async function writeTrials(folder: string): Promise<void> {
  await Promise.all(GAMES.map(async game => {
    const file = `${folder}/${game}/regole.html`;
    const html = await readFile(file, 'utf8');
    await writeFile(file, announced(await trialsOf(game, html)));
  }));
}
