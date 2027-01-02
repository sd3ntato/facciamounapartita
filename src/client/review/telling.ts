import { entry } from '../../game/errors.ts';
import * as french from '../../game/french.ts';
import { suitName, SUITS } from '../../game/neapolitan.ts';
import { topOf } from '../../game/betting.ts';
import type { GameName } from '../../game/rules.ts';
import { BIDS } from '../../review/naming.ts';
import type { Grade, Named, Verdict } from '../../review/report.ts';
import type { AnyTable } from '../../views.ts';
import { listed } from '../listing.ts';

type Voice = 'you' | 'they' | 'plain';
type Forms = readonly [string, string, string];

const VOICES: Readonly<Record<Voice, number>> = { you: 0, they: 1, plain: 2 };

const VERBS: Readonly<Record<string, Forms>> = {
  draw: ['peschi dal mazzo', 'pesca dal mazzo', 'pescare dal mazzo'],
  take: ['prendi dagli scarti', 'prende dagli scarti', 'prendere dagli scarti'],
  pozzo: ['prendi dal pozzo', 'prende dal pozzo', 'prendere dal pozzo'],
  discard: ['scarti', 'scarta', 'scartare'],
  throw: ['giochi', 'gioca', 'giocare'],
  open: ['apri con', 'apre con', 'aprire con'],
  attach: ['attacchi', 'attacca', 'attaccare'],
  swap: ['prendi il jolly con', 'prende il jolly con', 'prendere il jolly con'],
  stage: ['cali', 'cala', 'calare'],
  rearrange: ['riordini il tavolo e cali', 'riordina il tavolo e cala', 'riordinare il tavolo e calare'],
  offer: ['metti all’asta', 'mette all’asta', 'mettere all’asta'],
  raise: ['rilanci di', 'rilancia di', 'rilanciare di'],
  stake: ['punti', 'punta', 'puntare'],
  call: ['chiami il', 'chiama il', 'chiamare il'],
  bid: ['dici', 'dice', 'dire'],
  accept: ['prendi, briscola', 'prende, briscola', 'prendere, briscola'],
  ask: ['chiedi', 'chiede', 'chiedere'],
  repay: ['ridai', 'ridà', 'ridare'],
  bury: ['scarti', 'scarta', 'scartare'],
  name: ['scegli', 'sceglie', 'scegliere'],
  pass: ['passi', 'passa', 'passare'],
  allow: ['dici va bene', 'dice va bene', 'dire va bene'],
  check: ['dici parola', 'dice parola', 'dire parola'],
  fold: ['lasci', 'lascia', 'lasciare'],
  see: ['vedi', 'vede', 'vedere'],
  propose: ['offri', 'offre', 'offrire'],
  withhold: ['non vendi', 'non vende', 'non vendere'],
  more: ['chiedi carta', 'chiede carta', 'chiedere carta'],
  hold: ['tieni la carta', 'tiene la carta', 'tenere la carta'],
  trade: ['scambi la carta', 'scambia la carta', 'scambiare la carta'],
  give: ['passi', 'passa', 'passare'],
  keep: ['tieni le tue carte', 'tiene le sue carte', 'tenere le proprie carte'],
  switch: ['prendi il monte', 'prende il monte', 'prendere il monte'],
  knock: ['bussi', 'bussa', 'bussare'],
  rest: ['stai', 'sta', 'stare'],
  barter: ['cambi', 'cambia', 'cambiare'],
  enter: ['giochi', 'gioca', 'giocare'],
  change: ['cambi le carte', 'cambia le carte', 'cambiare le carte'],
  doubt: ['dubiti', 'dubita', 'dubitare'],
  capture: ['e prendi', 'e prende', 'e prendere'],
  recall: ['riprendi in mano', 'riprende in mano', 'riprendere in mano'],
  undo: ['rimetti a posto', 'rimette a posto', 'rimettere a posto'],
  done: ['finisci il turno', 'finisce il turno', 'finire il turno'],
  steal: ['rubi il mazzo con', 'ruba il mazzo con', 'rubare il mazzo con'],
  pull: ['peschi una carta', 'pesca una carta', 'pescare una carta'],
  nudge: ['alzi', 'alza', 'alzare'],
  relinquished: ['lasci il turno', 'lascia il turno', 'lasciare il turno'],
};

const FEW = 3;

const POZZO: ReadonlySet<GameName> = new Set<GameName>(['scala40', 'ramino', 'ramino-pokerato', 'canasta']);

const CAPTURING: ReadonlySet<GameName> = new Set<GameName>(['scopa', 'asso-piglia-tutto', 'scopone-scientifico', 'scopa-a-15', 'cirulla', 'rubamazzo']);

const LABELS: Readonly<Record<Grade, string>> = { best: 'la mossa migliore', good: 'va bene', inaccurate: 'imprecisa', mistake: 'sbagliata' };

const UNITS: Partial<Readonly<Record<GameName, Forms>>> = {
  cucu: ['vita', 'vite', ''],
  rubamazzo: ['carta', 'carte', ''],
  trentuno: ['gettone', 'gettoni', ''],
  dubito: ['carta', 'carte', ''],
  stoppa: ['fiche', 'fiches', ''],
  'terziglio-bolognese': ['posta', 'poste', ''],
  telesina: ['fiche', 'fiches', ''],
  bestia: ['fiche', 'fiches', ''],
  'la-fiera': ['fiche', 'fiches', ''],
  'sette-e-mezzo': ['fiche', 'fiches', ''],
  'ramino-pokerato': ['fiche', 'fiches', ''],
};

function cardsOf(cards: readonly number[], naming: (id: number) => string): string {
  return cards.length > FEW ? `${String(cards.length)} carte` : listed(cards.map(naming));
}

function spoken(type: string, table: AnyTable): string {
  switch (table.game) {
    case 'stoppa':
    case 'telesina':
    case 'ramino-pokerato': {
      const opened = topOf(table.players) > 0;
      if (type === 'raise') return opened ? 'raise' : 'stake';
      if (type === 'pass') return opened ? 'fold' : 'pass';
      return type === 'stay' ? opened ? 'see' : 'check' : type;
    }
    case 'sette-e-mezzo': return type === 'raise' ? 'stake' : type === 'stay' ? 'rest' : type;
    case 'la-fiera':
      if (type === 'raise') return table.lot?.best === null ? 'propose' : 'raise';
      return type === 'pass' && table.phase === 'market' ? 'withhold' : type;
    case 'cucu': return type === 'trade' && table.turn === table.dealer ? 'pull' : type;
    default: return type;
  }
}

export function moveText({ type, cards, amount }: Named, voice: Voice, naming: (id: number) => string, game: GameName, before: AnyTable): string {
  const form = VOICES[voice];
  const verb = (key: string): string => {
    const forms = VERBS[spoken(key, before)];
    if (forms === undefined) throw new Error(`the review has no word for ${key}`);
    return entry(forms, form, 'form');
  };
  if (type === 'lay' && !CAPTURING.has(game)) return `${verb('stage')} ${cardsOf(cards, naming)}`;
  if (type === 'lay') {
    const [card, ...taken] = cards;
    if (card === undefined) throw new Error('a card is played without a card');
    if (taken.length > FEW) return `${verb('throw')} ${naming(card)} ${verb('capture')} ${cardsOf(taken, naming)}`;
    return taken.length === 0 ? `${verb('throw')} ${naming(card)}` : `${verb('throw')} ${naming(card)} su ${listed(taken.map(naming))}`;
  }
  if (type === 'barter') {
    const given = cards.slice(0, cards.length / 2);
    return `${verb(type)} ${listed(given.map(naming))} con ${listed(cards.slice(given.length).map(naming))}`;
  }
  if (type === 'stage') return verb('rearrange');
  if (type === 'claim') return `${verb('stage')} ${cards.length === 1 ? 'una carta' : `${String(cards.length)} carte`}`;
  if (type === 'name' && amount !== null) return `${verb(type)} ${suitName(entry(SUITS, amount, 'suit'))}`;
  if (type === 'accept' && amount !== null) return `${verb(type)} ${french.suitName(entry(french.SUITS, amount, 'suit'))}`;
  if (type === 'bid' && amount !== null) return `${verb(type)} ${entry(BIDS, amount, 'contract')}`;
  if (type === 'take' && POZZO.has(game)) return verb('pozzo');
  if (type === 'take' && cards.length > 0) return `${verb(type)} fino a ${listed(cards.map(naming))}`;
  if (type === 'doubt') return verb(type);
  return [verb(type), ...cards.length === 0 ? [] : [cardsOf(cards, naming)], ...amount === null ? [] : [String(amount)]].join(' ');
}

export function gradeText({ grade, cost }: Pick<Verdict, 'grade' | 'cost'>, game: GameName): string {
  if (grade === 'best' || grade === 'good' || cost === 0) return LABELS[grade];
  const [one, many] = UNITS[game] ?? ['punto', 'punti', ''];
  const rounded = Math.round(cost * (cost < 10 ? 10 : 1)) / (cost < 10 ? 10 : 1);
  return `${LABELS[grade]}, in media ti costa ${rounded.toLocaleString('it')} ${rounded === 1 ? one : many}`;
}
