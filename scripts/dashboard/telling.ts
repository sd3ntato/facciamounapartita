import { DECKS } from '../../src/client/decks.ts';
import { atGame, GAMES, TITLES } from '../../src/game/kin.ts';
import type { EventRow } from './rows.ts';
import { OWN_TABLE } from '../../src/visiting.ts';

const CLICKS = new Map([
  ['share', 'condivide il link'],
  ['copy', 'copia il link'],
  ['/donazioni', 'apre le donazioni'],
  ['recommend', 'condivide il sito'],
  ['save-app', 'vuole salvare l’app'],
  ['to-message', 'condivide il risultato con un messaggio'],
  ['to-story', 'condivide il risultato in una storia'],
  ['to-whatsapp', 'condivide il risultato su WhatsApp'],
  ['to-telegram', 'condivide il risultato su Telegram'],
  ['to-facebook', 'condivide il gioco su Facebook'],
  ['to-copy', 'copia il risultato'],
  ['to-picture', 'salva l’immagine del risultato'],
  ['solitaire-begun', 'comincia un solitario'],
  ['solitaire-won', 'vince il solitario'],
  ['pyramid-begun', 'comincia una piramide'],
  ['pyramid-won', 'vince la piramide'],
  ['spider-begun', 'comincia uno spider'],
  ['spider-won', 'vince uno spider'],
  ['elsewhere-home', 'a fine mano o partita va a vedere gli altri giochi'],
  ...GAMES.map((game): [string, string] => [`elsewhere-${game}`, `a fine mano o partita passa ${atGame(TITLES[game])}`]),
  ['unseek', 'smette di cercare'],
]);
const WITH = new Map([
  ['ai', 'sceglie il computer'],
  ['friends', 'apre un tavolo per gli amici'],
  ['search', 'cerca un avversario'],
  ['invite', 'invita un amico'],
]);
const SWAPS = new Map([
  ['shown', 'vede che c’è qualcuno all’altro gioco'],
  ['taken', 'passa all’altro gioco'],
  ['refused', 'preferisce il suo gioco'],
]);
const PRIMED = new Map([
  ['shown', 'è alla prima partita e vede come si gioca'],
  ['hidden', 'è alla prima partita e non vede come si gioca'],
  ['skipped', 'salta come si gioca'],
]);
const RETURNED = new Map([
  ['yesterday', 'era già passato ieri'],
  ['week', 'era già passato in settimana'],
  ['longer', 'era già passato più di una settimana fa'],
]);
const DEALT = new Map([
  ['chosen', 'sceglie le carte'],
  ['wanted', 'vorrebbe le carte'],
  ['won', 'sblocca le carte'],
]);
const CLOSERS = new Map([
  ['io', 'chiude una mano'],
  ['bot', 'il bot chiude una mano'],
  ['altro', 'l’altro chiude una mano'],
]);

function opened(detail: string): string {
  if (detail.startsWith('daily ')) return 'apre la sfida del giorno';
  const [mode, size] = detail.split(' ');
  return `${WITH.get(mode ?? '') ?? detail}, in ${size ?? '?'}`;
}

function dealt(detail: string): string | null {
  const [act, folder] = detail.split(' ');
  const deck = DECKS.find(one => one.folder === folder);
  const does = DEALT.get(act ?? '');
  return deck === undefined || does === undefined ? null : `${does} ${deck.region} ${deck.name}`;
}

function began(detail: string): string {
  const [people, bots] = detail.split(', ');
  return people === '1 persone' ? `inizia contro ${bots ?? '?'}` : `inizia in ${detail}`;
}

function arrived(detail: string): string {
  if (detail === OWN_TABLE) return 'torna al suo tavolo';
  return detail === '' ? 'arriva' : `arriva da ${detail}`;
}

export function told({ kind, detail }: Pick<EventRow, 'kind' | 'detail'>): string | null {
  switch (kind) {
    case 'entered': return arrived(detail);
    case 'familiar': return RETURNED.get(detail) ?? null;
    case 'opened': return opened(detail);
    case 'started': return began(detail);
    case 'hand': return CLOSERS.get(detail) ?? 'finisce una mano';
    case 'over': return `partita ${detail}`;
    case 'offered': return 'riceve una proposta';
    case 'swap': return SWAPS.get(detail) ?? null;
    case 'primer': return PRIMED.get(detail) ?? null;
    case 'found': return 'trova un avversario!';
    case 'installed': return 'installa il sito';
    case 'signed': return 'accede';
    case 'error': return `errore: ${detail}`;
    case 'click': return CLICKS.get(detail) ?? null;
    case 'deck': return dealt(detail);
    case 'elsewhere':
    case 'theme':
    case 'machine':
    case 'moved':
    case 'playing':
    case 'returned':
    case 'seeking':
    case 'seconds':
    case 'depth': return null;
  }
}
