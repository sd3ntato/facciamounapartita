import { readFile } from 'node:fs/promises';
import { othersThan, studied, TITLES } from '../src/game/kin.ts';
import { PAIRED, paired } from '../src/game/pairing.ts';
import type { GameName } from '../src/game/rules.ts';
import type { Size } from '../src/game/room.ts';
import { sizesOf, smallest } from '../src/game/seating.ts';
import { RAISES } from '../src/game/betting.ts';
import { type Place, placeIn } from './places.ts';
import { filled } from './template.ts';

interface Lengths {
  readonly full: string;
  readonly short: string;
}

interface SeatedLine {
  readonly seats: readonly Size[];
  readonly text: string;
}

export type GuideLine = string | SeatedLine;

export interface GamePage {
  readonly heading: string;
  readonly description: string;
  readonly art: string;
  readonly tagline: string;
  readonly deck: keyof typeof DECKS;
  readonly cards: readonly [string, string, string];
  readonly styles: readonly string[];
  readonly lengths: Lengths | null;
  readonly leveled: boolean;
  readonly table: string;
  readonly guide: readonly GuideLine[];
}

const SUGGESTED = 3;
const SHARED_STYLES = ['style.css', 'table.css', 'cards.css', 'outcome.css', 'standings.css', 'phone.css', 'seek.css', 'aside.css', 'talk.css', 'review.css'];
export const DECKS = { french: { folder: 'cards', type: 'webp', size: 'width="180" height="262"' }, neapolitan: { folder: 'napoletane', type: 'webp', size: 'width="300" height="484"' }, figures: { folder: 'figure', type: 'svg', size: 'width="300" height="484"' }, bolognese: { folder: 'tarocchino-bolognese', type: 'webp', size: 'width="320" height="624"' } } as const;

const LAID_TABLE = '<section id="table"><section id="area"></section><section id="piles"><button id="stock" type="button"></button><button id="pile" type="button" data-drop="pile"></button></section></section>';
const MACHIAVELLI_TABLE = '<section id="table"><section id="area"></section><section id="piles"><button id="stock" type="button"></button><div id="finishing"><button id="done" type="button">fine turno</button><button id="restore" type="button" class="link quiet small">rimetti a posto</button></div></section></section>';
const PINNACOLA_TABLE = `${LAID_TABLE}
<section id="spread" data-drop="pile" hidden><div id="fan"></div><p class="small">tocca una carta: la prendi insieme a tutte quelle dopo</p></section>`;
const BRISCOLA_TABLE = `<section id="table"><section id="area"></section><section id="piles"><div id="stock"></div><p id="trump"></p><p id="left-over"></p></section><section id="trick"></section></section>`;
const SCOPA_TABLE = `<section id="table"><section id="area"></section><section id="piles"><div id="stock"></div><p id="left-over"></p></section><section id="lying"></section><p id="cheer" hidden>scopa!</p></section>
<section id="choice" hidden><div id="options"></div><button id="undo" type="button" class="link quiet small">annulla</button></section>`;
const RUBAMAZZO_TABLE = `<section id="table"><section id="area"></section><section id="piles"><div id="stock"></div><p id="left-over"></p></section><section id="heaps"></section><section id="lying"></section></section>
<section id="choice" hidden><div id="options"></div><button id="undo" type="button" class="link quiet small">annulla</button></section>`;
const TRESSETTE_TABLE = `<section id="table"><section id="area"></section><section id="piles"><div id="stock"></div><p id="left-over"></p><div id="drawn"></div><p id="drawer"></p></section><section id="trick"></section></section>`;

const RAISING = `<span id="raising"></span>${RAISES.map(by => `<button id="raise-${String(by)}" type="button" class="bet"><img src="/fiches/${String(by)}.svg" alt="" width="64" height="64"></button>`).join('')}`;
const STOPPA_TABLE = `<section id="table"><section id="area"></section><section id="piles"><div id="stock"></div></section><section id="felt"><div id="spots"></div><div id="middle"><div id="pots"></div><p id="pot-name"></p><div id="run"></div></div><div id="bets" hidden><button id="fold" type="button"></button><button id="see" type="button"></button>${RAISING}</div></section></section>`;
const SEVEN_TABLE = `<section id="table"><section id="area"></section><section id="piles"><div id="stock"></div><p id="left-over"></p></section><section id="felt"><div id="spots"></div><div id="bets" hidden><button id="more" type="button">carta</button><button id="enough" type="button">sto</button>${RAISING}</div></section></section>`;
const CUCU_TABLE = '<section id="table"><section id="area"></section><section id="piles"><div id="stock"></div></section><section id="felt"><div id="spots"></div><div id="bets" hidden><button id="keep" type="button">tengo</button><button id="exchange" type="button"></button></div></section></section>';
const DUBITO_TABLE = '<section id="table"><section id="area"></section><section id="piles"><div id="heap"><div id="stock"></div><p id="left-over"></p></div><div id="claimed"></div><p id="said"></p></section><div id="bets" hidden><button id="doubt" type="button">dubito</button><button id="lay" type="button"></button></div></section>';
const ASINO_TABLE = '<section id="table"><section id="area"></section><section id="piles"><div id="heap"><div id="stock"></div><p id="left-over"></p></div><div id="pair"></div><div id="offered"></div></section></section>';
const PEPPA_TABLE = '<section id="table"><section id="area"></section><section id="piles"><div id="stock"></div></section><section id="trick"></section><div id="bets" hidden><button id="give" type="button"></button></div></section>';
const TRENTUNO_TABLE = '<section id="table"><section id="area"></section><section id="piles"><div id="stock"></div><div id="monte"></div><p id="left-over"></p></section><section id="felt"><div id="spots"></div><div id="bets" hidden><button id="first" type="button"></button><button id="second" type="button"></button></div></section></section>';
const ZECCHINETTA_TABLE = `<section id="table"><section id="area"></section><section id="piles"><div id="shoe"><div id="stock"></div><div id="turned"></div><div id="bank"></div></div><div id="lanes"></div></section><div id="bets" hidden><button id="fold" type="button">passo</button>${RAISING}</div></section>`;
const TELESINA_TABLE = `<section id="table"><section id="area"></section><section id="piles"><div id="stock"></div><div id="pot"></div></section><section id="felt"><div id="spots"></div><div id="bets" hidden><button id="fold" type="button"></button><button id="see" type="button"></button>${RAISING}</div></section></section>`;
const POKERATO_TABLE = `<section id="table"><section id="area"></section><section id="piles"><button id="stock" type="button"></button><button id="pile" type="button" data-drop="pile"></button><div id="pot"></div></section><section id="felt"><div id="spots"></div><div id="bets" hidden><button id="fold" type="button"></button><button id="see" type="button"></button>${RAISING}</div></section></section>`;
const FAIR_TABLE = `<section id="table"><section id="area"></section><section id="piles"><div id="stock"></div></section><section id="felt"><div id="spots"></div><div id="prizes"></div><div id="middle"><div id="goods"></div><p id="caption"></p></div><div id="bets" hidden><button id="fold" type="button"></button>${RAISING}</div></section></section>`;

const TERZIGLIO_PILES = '<section id="piles"><div id="stock"></div><p id="trump"></p><p id="needed"></p><p id="role"></p></section><section id="trick"></section><section id="offers"></section><div id="monte"></div>';
const ANSWERS = '<section id="asking" hidden><p id="question" class="quiet small"></p><div id="answers"></div></section>';
const TERZIGLIO_TABLE = `<section id="table"><section id="area"></section>${TERZIGLIO_PILES}${ANSWERS}<div id="bets" hidden><button id="give" type="button"></button></div></section>`;
const BELOTE_TABLE = `<section id="table"><section id="area"></section><section id="piles"><p id="trump"></p><p id="namer"></p><p id="said"></p></section><div id="stock"></div><section id="trick"></section>${ANSWERS}</section>`;
const TAROCCHINO_TABLE = '<section id="table"><section id="area"></section><section id="piles"><div id="stock"></div></section><section id="trick"></section><div id="bets" hidden><button id="give" type="button"></button></div></section>';
const CHIAMATA_TABLE = `<section id="table"><section id="area"></section><section id="piles"><div id="stock"></div><p id="trump"></p><p id="needed"></p><p id="role"></p></section><section id="trick"></section><section id="offers"></section>${ANSWERS}</section>`;
const MARAFONE_TABLE = `<section id="table"><section id="area"></section><section id="piles"><div id="stock"></div><p id="trump"></p><p id="namer"></p><p id="said"></p></section><section id="trick"></section>${ANSWERS}</section>`;
const BESTIA_TABLE = `<section id="table"><section id="area"></section><section id="piles"><div id="stock"></div><p id="trump"></p><div id="pot"></div><p id="pot-name"></p></section><section id="trick"></section><section id="offers"></section>${ANSWERS}</section>`;

const TAROCCHINO_STYLES = ['neapolitan.css', 'trick.css', 'tressette.css', 'ten.css', 'handing.css', 'long-hand.css', 'tarocchino.css'];
const TAROCCHINO_TRICKS = [
  'bisogna rispondere al seme, e chi non ce l’ha gioca un trionfo',
  'i trionfi dal più forte: angelo, mondo, sole, luna, stella, saetta, diavolo, morte, traditore, vecchio, ruota, forza, giusta, tempra, carro, amore, mori, bégato',
  'nei semi comandano re, donna, cavallo e fante; poi in spade e bastoni si scende dal dieci all’asso, in coppe e denari dall’asso al dieci',
  'i mori sono pari: vince l’ultimo giocato',
  'il matto si gioca quando si vuole: non prende mai, ma resta a chi l’ha giocato',
];
const TAROCCHINO_MELDS = ['tre o quattro carte uguali sono cricche; tre o più carte in fila dal re, o dall’angelo, sono sequenze'];
const TAROCCHINO_WILD = ['il matto e il bégato fanno da jolly in tutte le sequenze'];

export const PAGES: Readonly<Record<GameName, GamePage>> = {
  scala40: {
    heading: 'Scala 40 online gratis senza pubblicità, con amici',
    description: 'Scala 40 online gratis, senza registrazione e senza pubblicità: in 2, in 3 o in 4 con gli amici mandando il link, contro il computer o con chi cerca una partita.',
    art: 'Carte da gioco a ventaglio e la scritta scala 40',
    tagline: 'il gioco di carte, online, gratis e senza pubblicità: due mazzi, quattro jolly, si apre con 40 punti e a 101 si è fuori',
    deck: 'french',
    cards: ['QS', 'KS', 'Joker1'],
    styles: ['laid.css', 'primer.css'],
    lengths: { full: '101 punti', short: 'una mano' },
    leveled: false,
    guide: [
      'pesca dal mazzo, oppure prendi la carta in cima al pozzo: quella va usata subito',
      'trascina le carte sul tavolo per fare scale dello stesso seme o tris: si calano quando scarti, e toccandole tornano in mano',
      'per aprire servono 40 punti, poi puoi attaccare carte dove vuoi',
      'finisci il turno trascinando una carta sul pozzo: chi scarta l’ultima chiude',
      'le carte che restano in mano sono penalità, e a 101 sei fuori',
    ],
    table: LAID_TABLE,
  },
  burraco: {
    heading: 'Burraco online gratis senza pubblicità, con amici',
    description: 'Burraco online gratis, senza registrazione e senza pubblicità: in 2, in 3 o in 4 a coppie con gli amici mandando il link, contro il computer o con chi cerca una partita.',
    art: 'Carte da gioco a ventaglio e la scritta burraco',
    tagline: 'il gioco di carte, online, gratis e senza pubblicità: due mazzi, jolly e pinelle, un pozzetto a testa, e per chiudere serve un burraco',
    deck: 'french',
    cards: ['KC', 'AC', '2C'],
    styles: ['laid.css', 'burraco.css', 'primer.css'],
    lengths: { full: '2005 punti', short: 'una mano' },
    leveled: false,
    guide: [
      'pesca dal mazzo, oppure prendi tutti gli scarti',
      'trascina le carte sul tavolo per fare scale dello stesso seme o gruppi uguali: si calano quando scarti, e toccandole tornano in mano',
      'jolly e 2 valgono come qualsiasi carta, al massimo uno per combinazione',
      { seats: [2, 4], text: 'sette carte fanno un burraco, e chi finisce le carte prende il pozzetto' },
      { seats: [3], text: 'sette carte fanno un burraco. Si comincia ognuno per sé: chi finisce le carte per primo prende il pozzetto da 18 e resta solo contro gli altri due' },
      { seats: [3], text: 'gli altri due da lì sono compagni: uniscono le combinazioni, e il pozzetto da 11 va al primo dei due che finisce le carte' },
      'per chiudere servono pozzetto, un burraco e un’ultima carta da scartare che non sia un jolly o un 2',
      'vince chi arriva a 2005',
    ],
    table: `<section id="table"><section id="area"></section><section id="piles"><button id="stock" type="button"></button><button id="pile" type="button" data-drop="pile"></button><div id="pots"></div></section></section>
<section id="spread" data-drop="pile" hidden><div id="fan"></div><p><button id="take" type="button">prendi</button> <button id="putback" type="button">rimetti</button></p></section>`,
  },
  briscola: {
    heading: 'Briscola online gratis senza pubblicità, con amici',
    description: 'Briscola online gratis, senza registrazione e senza pubblicità: in 2, in 3 o in 4 a coppie con gli amici mandando il link, contro il computer o con chi cerca una partita.',
    art: 'Carte napoletane a ventaglio e la scritta briscola',
    tagline: 'il gioco di carte, online, gratis e senza pubblicità: carte napoletane, tre in mano, vince chi supera 60 punti',
    deck: 'neapolitan',
    cards: ['B3', 'D1', 'C10'],
    styles: ['neapolitan.css', 'trick.css', 'briscola.css'],
    lengths: null,
    leveled: true,
    guide: [
      'tocca una carta per giocarla: puoi giocare quella che vuoi',
      'la briscola batte tutto, altrimenti vince la più alta del seme giocato per primo',
      'l’ordine è asso, 3, re, cavallo, fante, poi 7, 6, 5, 4, 2',
      'asso 11 punti, 3 dieci, re 4, cavallo 3, fante 2, le altre zero',
      { seats: [2, 4], text: 'vince chi supera 60 punti' },
      { seats: [3], text: 'ognuno gioca per sé, e dal mazzo manca il 2 di coppe: vince chi fa più punti' },
    ],
    table: BRISCOLA_TABLE,
  },
  scopa: {
    heading: 'Scopa online gratis senza pubblicità, con amici',
    description: 'Scopa online gratis, senza registrazione e senza pubblicità: in 2, in 3 o in 4 a coppie con gli amici mandando il link, contro il computer o con chi cerca una partita.',
    art: 'Carte napoletane a ventaglio e la scritta scopa',
    tagline: 'il gioco di carte, online, gratis e senza pubblicità: carte napoletane, settebello, primiera e scope con variante classica e a 15, vince chi arriva a 11',
    deck: 'neapolitan',
    cards: ['S7', 'D7', 'C7'],
    styles: ['neapolitan.css', 'scopa.css'],
    lengths: { full: '11 punti', short: 'una mano' },
    leveled: true,
    guide: [
      'tocca una carta per giocarla: prende quella uguale, o più carte che sommate fanno il suo valore',
      'fante 8, cavallo 9, re 10',
      'se puoi prendere devi farlo; se ci sono più modi, scegli tu',
      'svuotare il tavolo è una scopa: un punto',
      'un punto anche a chi ha più carte, più denari, il 7 di denari e la primiera',
      'vince chi arriva a 11',
    ],
    table: SCOPA_TABLE,
  },
  tressette: {
    heading: 'Tressette online gratis senza pubblicità, con amici',
    description: 'Tressette (o tresette) online gratis, senza registrazione e senza pubblicità: in 2 o in 4 a coppie con gli amici mandando il link, contro il computer o con chi cerca una partita.',
    art: 'Carte napoletane a ventaglio e la scritta tressette',
    tagline: 'il gioco di carte, online, gratis e senza pubblicità: carte napoletane, dieci in mano, si risponde al seme e si arriva a 21 punti',
    deck: 'neapolitan',
    cards: ['C1', 'C3', 'C2'],
    styles: ['neapolitan.css', 'trick.css', 'ten.css', 'tressette.css'],
    lengths: { full: '21 punti', short: 'una mano' },
    leveled: true,
    guide: [
      'tocca una carta per giocarla: se hai il seme giocato per primo devi rispondere, e prende la più alta di quel seme',
      'l’ordine è 3, 2, asso, re, cavallo, fante, poi 7, 6, 5, 4',
      'l’asso vale un punto, 3, 2 e figure un terzo, l’ultima presa un punto',
      'accusi: asso, 2 e 3 dello stesso seme (napoletana) o tre assi, tre 2, tre 3 valgono 3 punti, quattro uguali 4; si dichiarano da soli',
      { seats: [2], text: 'dopo ogni presa si pesca, e la carta pescata si fa vedere' },
      'vince chi arriva a 21',
    ],
    table: TRESSETTE_TABLE,
  },
  'asso-piglia-tutto': {
    heading: 'Asso piglia tutto online gratis, senza pubblicità',
    description: 'Asso piglia tutto online gratis, senza registrazione e senza pubblicità: la scopa con l’asso che prende tutta la tavola, in 2, in 3 o in 4, con gli amici o contro il computer.',
    art: 'Carte napoletane a ventaglio e la scritta asso piglia tutto',
    tagline: 'la scopa con una regola in più, online, gratis e senza pubblicità: l’asso prende tutte le carte in tavola, e si arriva a 11',
    deck: 'neapolitan',
    cards: ['B1', 'D1', 'S1'],
    styles: ['neapolitan.css', 'scopa.css'],
    lengths: { full: '11 punti', short: 'una mano' },
    leveled: true,
    guide: [
      'tocca una carta per giocarla: prende quella uguale, o più carte che sommate fanno il suo valore',
      'l’asso prende tutta la tavola, ed è scopa',
      'se in tavola c’è già un asso prende solo quello, e a tavola vuota resta lì',
      'fante 8, cavallo 9, re 10',
      'se puoi prendere devi farlo; se ci sono più modi, scegli tu',
      'un punto per ogni scopa, e a chi ha più carte, più denari, il 7 di denari e la primiera',
      'vince chi arriva a 11',
    ],
    table: SCOPA_TABLE,
  },
  ramino: {
    heading: 'Ramino online gratis senza pubblicità, con amici',
    description: 'Ramino online gratis, senza registrazione e senza pubblicità: dieci carte, due mazzi e quattro jolly, in 2, in 3 o in 4 con gli amici, contro il computer o con chi cerca.',
    art: 'Carte da gioco a ventaglio e la scritta ramino',
    tagline: 'il gioco di carte, online, gratis e senza pubblicità: dieci carte a testa, si chiude in un colpo solo e a 101 si è fuori',
    deck: 'french',
    cards: ['8S', '9S', '10S'],
    styles: ['laid.css'],
    lengths: { full: '101 punti', short: 'una mano' },
    leveled: false,
    guide: [
      'pesca dal mazzo, oppure prendi la carta in cima al pozzo',
      'tieni in mano scale dello stesso seme e tris: non si cala niente finché non chiudi',
      'finisci il turno trascinando una carta sul pozzo',
      'per chiudere cala tutte le carte insieme e scarta l’ultima',
      'il jolly vale qualsiasi carta, al massimo uno per combinazione',
      'gli altri contano tutte le carte che hanno in mano, e a 101 sei fuori',
    ],
    table: LAID_TABLE,
  },
  'scopone-scientifico': {
    heading: 'Scopone scientifico online gratis, senza pubblicità',
    description: 'Scopone scientifico online gratis, senza registrazione e senza pubblicità: in 4 a coppie, dieci carte a testa e tavola vuota, con gli amici o contro il computer.',
    art: 'Carte napoletane a ventaglio e la scritta scopone scientifico',
    tagline: 'la scopa a coppie, online, gratis e senza pubblicità: dieci carte a testa, tavola vuota, e si arriva a 21',
    deck: 'neapolitan',
    cards: ['C7', 'D7', 'D10'],
    styles: ['neapolitan.css', 'scopa.css', 'ten.css'],
    lengths: { full: '21 punti', short: 'una mano' },
    leveled: true,
    guide: [
      'si gioca in 4, a coppie: il compagno sta di fronte',
      'tutte le carte si danno subito, dieci a testa, e la tavola comincia vuota',
      'tocca una carta per giocarla: prende quella uguale, o più carte che sommate fanno il suo valore',
      'fante 8, cavallo 9, re 10',
      'se puoi prendere devi farlo; se ci sono più modi, scegli tu',
      'un punto per ogni scopa, e alla coppia che ha più carte, più denari, il 7 di denari e la primiera',
      'vince la coppia che arriva a 21',
    ],
    table: SCOPA_TABLE,
  },
  'tressette-a-perdere': {
    heading: 'Tressette a perdere online gratis, senza pubblicità',
    description: 'Tressette (o tresette) a perdere online gratis, senza registrazione e senza pubblicità: vince chi fa meno punti, in 2 o in 4 ognuno per sé, con gli amici o contro il computer.',
    art: 'Carte napoletane a ventaglio e la scritta tressette a perdere',
    tagline: 'il traversone, online, gratis e senza pubblicità: si gioca come a tressette, ma vince chi fa meno punti',
    deck: 'neapolitan',
    cards: ['S1', 'S3', 'S2'],
    styles: ['neapolitan.css', 'trick.css', 'ten.css', 'tressette.css'],
    lengths: { full: '21 punti', short: 'una mano' },
    leveled: true,
    guide: [
      'tocca una carta per giocarla: se hai il seme giocato per primo devi rispondere, e prende la più alta di quel seme',
      'l’ordine è 3, 2, asso, re, cavallo, fante, poi 7, 6, 5, 4',
      'l’asso vale un punto, 3, 2 e figure un terzo: meno ne prendi, meglio è',
      'ogni mano vale 11 punti, e quelli che avanzano vanno a chi fa l’ultima presa',
      'chi li prende tutti e 11 fa cappotto: 0 a lui e 11 a ognuno degli altri',
      'in 4 ognuno gioca per sé, in 2 si pesca dopo ogni presa',
      'quando qualcuno arriva a 21 si finisce, e vince chi ne ha meno',
    ],
    table: TRESSETTE_TABLE,
  },
  stoppa: {
    heading: 'Stoppa online gratis con fiches finte, senza pubblicità',
    description: 'Stoppa (o stuppa) online gratis con fiches finte, senza registrazione e senza pubblicità: puntate, piatti e stoppata finale, in 4, con gli amici o contro il computer.',
    art: 'Carte napoletane a ventaglio e la scritta stoppa',
    tagline: 'il gioco di carte detto anche stuppa, online, gratis e senza pubblicità: si punta sulle carte dello stesso seme, poi vince chi resta senza carte. Le fiches sono finte',
    deck: 'neapolitan',
    cards: ['S1', 'S6', 'S7'],
    styles: ['neapolitan.css', 'ten.css', 'chips.css', 'stoppa.css'],
    lengths: { full: 'un giro', short: 'una mano' },
    leveled: false,
    guide: [
      'si gioca in 4, ognuno per sé, e si parte con 100 fiches finte',
      'le carte arrivano 3, 3, 3 e 1: ogni volta si gioca un piatto piccolo con quelle appena arrivate',
      'conta chi ha più carte dello stesso seme, poi chi fa più punti: 7 vale 21, 6 18, asso 16, 5 15, 4 14, 3 13, 2 12, figure 10',
      'puoi passare, puntare, vedere, rilanciare o lasciare; se passano tutti prende il mazziere',
      'poi c’è il piatto grosso, con le tre carte migliori fra tutte e dieci',
      'alla fine la stoppata: si calano le carte in ordine fino al re, di qualsiasi seme, e chi arriva al re riparte da dove vuole',
      'chi resta senza carte vince, e gli altri gli danno 2 fiches ogni due carte rimaste',
      'il giro è di 4 mani: vince chi ha più fiches',
    ],
    table: STOPPA_TABLE,
  },
  'briscola-in-5': {
    heading: 'Briscola in 5 online gratis, a chiamata, senza pubblicità',
    description: 'Briscola in 5 online gratis, la briscola a chiamata col compagno segreto: senza registrazione e senza pubblicità, con gli amici mandando il link o contro il computer.',
    art: 'Carte napoletane a ventaglio e la scritta briscola in 5',
    tagline: 'la briscola a chiamata, online, gratis e senza pubblicità: chi chiama più basso sceglie la briscola, e chi ha la carta chiamata è il suo compagno segreto',
    deck: 'neapolitan',
    cards: ['B3', 'B1', 'B2'],
    styles: ['neapolitan.css', 'trick.css', 'ten.css', 'asking.css', 'chiamata.css'],
    lengths: { full: 'un giro', short: 'una mano' },
    leveled: false,
    guide: [
      'si gioca in 5, con 8 carte a testa e senza mazzo',
      'prima si chiama: a turno dici una carta più bassa di quella detta prima, o passi. L’ordine è asso, 3, re, cavallo, fante, 7, 6, 5, 4, 2',
      'dopo il 2 si sale a punti: chi va avanti promette di farne più di 61',
      'chi resta sceglie il seme, che è la briscola. Chi ha la carta chiamata è il suo compagno, ma non lo dice: si scopre quando la gioca',
      'se la carta chiamata ce l’ha chi chiama, gioca da solo contro quattro',
      'poi è una briscola normale: non c’è obbligo di rispondere al seme',
      'a chi chiama e al compagno servono almeno 61 punti in due: se li fanno, 2 a chi chiama e 1 al compagno, e 1 in meno agli altri. Se no è il contrario',
      'da solo ne vale 4. Se prometti più di 70 punti vale doppio, più di 80 triplo, più di 90 quattro volte, più di 100 cinque. Con tutte le prese raddoppia ancora',
      'il giro è di 5 mani: vince chi ha più punti',
    ],
    table: CHIAMATA_TABLE,
  },
  cirulla: {
    heading: 'Cirulla online gratis senza pubblicità, con amici',
    description: 'Cirulla online gratis, senza registrazione e senza pubblicità: la scopa genovese col quindici e la matta, in 2, in 3 o in 4 a coppie, con gli amici o contro il computer.',
    art: 'Carte napoletane a ventaglio e la scritta cirulla',
    tagline: 'la scopa genovese, online, gratis e senza pubblicità: si prende anche facendo quindici, il 7 di coppe è matta, e si arriva a 51',
    deck: 'neapolitan',
    cards: ['D1', 'C7', 'D10'],
    styles: ['neapolitan.css', 'scopa.css'],
    lengths: { full: '51 punti', short: 'una mano' },
    leveled: true,
    guide: [
      'tocca una carta per giocarla: prende quella uguale, più carte che sommate fanno il suo valore, o quelle con cui arriva a 15',
      'l’asso prende tutta la tavola, se non c’è già un altro asso',
      'fante 8, cavallo 9, re 10; se puoi prendere devi farlo, e se ci sono più modi scegli tu',
      'se le tre carte che ti arrivano sommano meno di 10 hai la buona da tre: 3 scope. Tre uguali sono la buona da dieci: 10 scope. Si dichiarano da sole, e quelle carte si vedono',
      'il 7 di coppe è la matta: per fare una buona vale quello che serve',
      'se le prime quattro carte in tavola fanno 15 il mazziere fa una scopa, se fanno 30 due',
      'oltre ai punti della scopa: asso, 2 e 3 di denari valgono 3 punti, più uno per ognuno che continua fino al 6; fante, cavallo e re di denari 5',
      'vince chi arriva a 51, o chi prende tutti i denari',
    ],
    table: SCOPA_TABLE,
  },
  rubamazzo: {
    heading: 'Rubamazzo online gratis senza pubblicità, con amici',
    description: 'Rubamazzo online gratis, senza registrazione e senza pubblicità: si prendono le carte e si ruba il mazzo degli altri, in 2, in 3 o in 4, con gli amici o contro il computer.',
    art: 'Carte napoletane a ventaglio e la scritta rubamazzo',
    tagline: 'il rubamazzetto, online, gratis e senza pubblicità: si prendono le carte in tavola e si ruba il mazzo degli altri, vince chi ne ha di più',
    deck: 'neapolitan',
    cards: ['S5', 'C5', 'B5'],
    styles: ['neapolitan.css', 'scopa.css', 'rubamazzo.css'],
    lengths: null,
    leveled: true,
    guide: [
      'tocca una carta per giocarla: prende quella uguale, o più carte che sommate fanno il suo valore',
      'le carte che prendi vanno nel tuo mazzo, con quella che hai giocato in cima, scoperta',
      'se giochi una carta uguale a quella in cima al mazzo di un altro, glielo rubi tutto',
      'fante 8, cavallo 9, re 10',
      'se puoi prendere devi farlo; se ci sono più modi, scegli tu',
      'alla fine le carte rimaste in tavola vanno a chi ha preso per ultimo, e vince chi ha più carte',
    ],
    table: RUBAMAZZO_TABLE,
  },
  'la-fiera': {
    heading: 'La fiera online gratis, con amici, senza pubblicità',
    description: 'La fiera online gratis, senza registrazione e senza pubblicità: aste, carte al buio e quattro premi, con fiches finte, in 5 con gli amici o contro il computer.',
    art: 'Carte figurate a ventaglio e la scritta la fiera',
    tagline: 'il gioco delle feste, online, gratis e senza pubblicità: si comprano le carte all’asta e si aspetta che escano i premi. Le fiches sono finte, il mercante lo fa il sito',
    deck: 'figures',
    cards: ['luna', 'gatto', 'lanterna'],
    styles: ['neapolitan.css', 'ten.css', 'chips.css', 'stoppa.css', 'fiera.css'],
    lengths: null,
    leveled: false,
    guide: [
      'si gioca in 5, ognuno per sé: 100 fiches finte, 10 vanno nel piatto e in cambio arrivano 3 carte',
      'le altre 25 carte vanno all’asta in cinque lotti da 5, due dei quali al buio: quello che paghi va nel piatto',
      'al tuo turno puoi offrire 1, 5 o 10 in più, oppure passare; chi passa è fuori da quel lotto',
      'poi il mercante gira le carte di un secondo mazzo uguale: le figure che escono non vincono niente',
      'dopo 24 e dopo 32 carte uscite c’è il mercato: puoi mettere all’asta una delle tue, e le fiches vanno a te',
      'le ultime quattro figure sono i premi: 10, 20, 30 e 40 per cento del piatto, dal più piccolo al più grande',
      'vince chi alla fine ha più fiches',
    ],
    table: FAIR_TABLE,
  },
  machiavelli: {
    heading: 'Machiavelli online gratis, gioco di carte senza pubblicità',
    description: 'Machiavelli, il gioco di carte, online gratis e senza registrazione: si risistemano scale e tris sul tavolo per finire le carte. In 2 o in 4, con gli amici o contro il computer.',
    art: 'Carte da gioco a ventaglio e la scritta machiavelli',
    tagline: 'il gioco di carte, online, gratis e senza pubblicità: tutto quello che è sul tavolo si può smontare e rifare, e vince chi finisce le carte',
    deck: 'french',
    cards: ['6H', '7H', '8H'],
    styles: ['laid.css', 'machiavelli.css'],
    lengths: { full: '20 punti', short: 'una mano' },
    leveled: true,
    guide: [
      'a ogni turno cali almeno una carta, oppure ne peschi una dal mazzo e tocca al prossimo',
      'valgono le scale dello stesso seme e i tris o poker di semi diversi, da 3 carte in su',
      'le carte sul tavolo sono di tutti: trascinale da un gruppo all’altro per far posto alle tue',
      'tocca una carta sul tavolo per dividere il gruppo in quel punto',
      'quando ogni gruppo è valido premi fine turno; con rimetti a posto il tavolo torna com’era',
      'chi finisce le carte vince la mano, gli altri prendono un punto per ogni carta rimasta',
      'quando qualcuno arriva a 20 punti si finisce, e vince chi ne ha meno',
    ],
    table: MACHIAVELLI_TABLE,
  },
  pinnacola: {
    heading: 'Pinnacola online gratis senza pubblicità, con amici',
    description: 'Pinnacola online gratis, senza registrazione e senza pubblicità: tredici carte, la fila degli scarti, poker e pinnacola. In 2 o in 4 a coppie, con gli amici o contro il computer.',
    art: 'Carte da gioco a ventaglio e la scritta pinnacola',
    tagline: 'il gioco di carte, online, gratis e senza pubblicità: dagli scarti si prende la carta che serve con tutte quelle dopo, e per chiudere servono una pinnacola e un poker',
    deck: 'french',
    cards: ['JD', 'QD', 'KD'],
    styles: ['laid.css', 'burraco.css', 'pinnacola.css'],
    lengths: { full: '1500 punti, 1000 in due', short: 'una mano' },
    leveled: false,
    guide: [
      'pesca dal mazzo, oppure tocca gli scarti e scegli una carta: la prendi con tutte quelle scartate dopo, e quella scelta va usata subito',
      'trascina le carte sul tavolo per fare scale dello stesso seme o carte uguali di semi diversi: si calano quando scarti, e toccandole tornano in mano',
      'il jolly vale qualsiasi carta, al massimo uno per combinazione; con la carta vera puoi prenderlo, anche agli avversari, e va rigiocato subito',
      'sette carte in scala fanno una pinnacola: se è senza jolly raddoppia le carte calate',
      'quattro carte uguali senza jolly fanno un poker',
      'per chiudere servono una pinnacola, un poker e un’ultima carta da scartare',
      { seats: [4], text: 'vince la coppia che arriva a 1500' },
      { seats: [2], text: 'vince chi arriva a 1000' },
    ],
    table: PINNACOLA_TABLE,
  },
  canasta: {
    heading: 'Canasta online gratis senza pubblicità, con amici',
    description: 'Canasta online gratis, senza registrazione e senza pubblicità: due mazzi, jolly e pinelle, il pozzo congelato e i tre rossi. In 2 o in 4 a coppie, con gli amici o contro il computer.',
    art: 'Carte da gioco a ventaglio e la scritta canasta',
    tagline: 'il gioco di carte, online, gratis e senza pubblicità: si raccolgono carte uguali, sette fanno una canasta, e il pozzo si prende tutto insieme',
    deck: 'french',
    cards: ['QC', 'QH', '2S'],
    styles: ['laid.css', 'burraco.css'],
    lengths: { full: '5000 punti', short: 'una mano' },
    leveled: false,
    guide: [
      { seats: [2], text: 'pesca 2 carte dal mazzo, oppure prendi tutto il pozzo se usi subito la carta in cima' },
      { seats: [4], text: 'pesca dal mazzo, oppure prendi tutto il pozzo se usi subito la carta in cima' },
      'trascina sul tavolo almeno 3 carte uguali: si calano quando scarti, e toccandole tornano in mano',
      'jolly e 2 valgono come qualsiasi carta: al massimo 3 per combinazione, con almeno 2 carte vere',
      'la prima volta servono 50 punti, 90 da 1500, 120 da 3000 e 15 se sei sotto zero',
      'finché non hai aperto, o se il pozzo è congelato da un jolly o un 2, per prenderlo servono due carte vere uguali a quella in cima',
      { seats: [2], text: 'sette carte uguali fanno una canasta: per chiudere ne servono 2' },
      { seats: [4], text: 'sette carte uguali fanno una canasta: per chiudere ne serve una' },
      'i tre rossi si mettono giù da soli, 100 punti l’uno; un tre nero scartato ferma il pozzo per un turno',
      'vince chi arriva a 5000',
    ],
    table: LAID_TABLE,
  },
  marafone: {
    heading: 'Marafone online gratis (beccaccino), senza pubblicità',
    description: 'Marafone o beccaccino online gratis, il tressette con la briscola: in 4 a coppie, senza registrazione e senza pubblicità, con gli amici mandando il link o contro il computer.',
    art: 'Carte napoletane a ventaglio e la scritta marafone',
    tagline: 'o beccaccino, maraffone, maraffa: il tressette con la briscola che si gioca in Romagna, online, gratis e senza pubblicità, in 4 a coppie fino a 41 punti',
    deck: 'neapolitan',
    cards: ['D3', 'D1', 'D2'],
    styles: ['neapolitan.css', 'trick.css', 'ten.css', 'asking.css', 'marafone.css'],
    lengths: { full: '41 punti', short: 'una mano' },
    leveled: true,
    guide: [
      'si gioca in 4 a coppie, con dieci carte a testa',
      'uno sceglie la briscola e gioca per primo: nella prima mano chi ha il 4 di denari, poi si va a giro',
      'se hai il seme giocato per primo devi rispondere, se no giochi quello che vuoi. La briscola batte gli altri semi',
      'l’ordine è 3, 2, asso, re, cavallo, fante, poi 7, 6, 5, 4',
      'l’asso vale un punto, 3, 2 e figure un terzo, l’ultima presa un punto. I terzi che avanzano non contano',
      'chi ha asso, 2 e 3 di briscola ha la maraffa: 3 punti in più alla coppia, si dichiara da sola',
      'chi apre la presa può dire una parola al compagno. Busso: gioca la più alta, e se prendi torna in questo seme. Striscio: ne ho altre di questo seme. Volo: era l’ultima',
      'vince la coppia che arriva a 41',
    ],
    table: MARAFONE_TABLE,
  },
  bestia: {
    heading: 'Bestia online gratis con fiches finte, senza pubblicità',
    description: 'Bestia online gratis, il gioco di carte con il piatto: fiches finte, senza registrazione e senza pubblicità, in 4, con gli amici mandando il link o contro il computer.',
    art: 'Carte napoletane a ventaglio e la scritta bestia',
    tagline: 'il gioco di carte, online, gratis e senza pubblicità: tre carte, una briscola e un piatto. Chi gioca e non prende niente va in bestia. Le fiches sono finte',
    deck: 'neapolitan',
    cards: ['S1', 'S3', 'S10'],
    styles: ['neapolitan.css', 'trick.css', 'briscola.css', 'chips.css', 'asking.css', 'bestia.css'],
    lengths: { full: '3 giri', short: 'un giro' },
    leveled: true,
    guide: [
      'si gioca in 4, ognuno per sé, e si parte con 100 fiches finte',
      'a ogni mano tutti mettono 3 fiches nel piatto, e arrivano 3 carte. Una si scopre: è la briscola',
      'a turno dici se giochi o passi. Chi è passato può ancora cambiare tutte e tre le carte, ma poi deve giocare',
      'se gioca uno solo prende tutto il piatto, se non gioca nessuno il piatto resta per la mano dopo',
      'devi rispondere al seme. Se non ce l’hai devi giocare una briscola, e se non hai neanche quella giochi quello che vuoi',
      'l’ordine è asso, 3, re, cavallo, fante, poi 7, 6, 5, 4, 2',
      'ogni presa vale un terzo del piatto',
      'chi gioca e non prende va in bestia: mette nel piatto dopo quanto c’era in questo, al massimo 30 fiches',
      'un giro sono 4 mani: vince chi ha più fiches alla fine',
    ],
    table: BESTIA_TABLE,
  },
  'sette-e-mezzo': {
    heading: 'Sette e mezzo online gratis con fiches finte, senza pubblicità',
    description: 'Sette e mezzo online gratis con fiches finte, senza registrazione e senza pubblicità: in 2 o in 4, con gli amici mandando il link o contro il computer.',
    art: 'Carte napoletane a ventaglio e la scritta sette e mezzo',
    tagline: 'il gioco di carte di Natale, online, gratis e senza pubblicità: si chiedono carte per arrivare a sette e mezzo senza sballare. Le fiches sono finte',
    deck: 'neapolitan',
    cards: ['D7', 'D10', 'C9'],
    styles: ['neapolitan.css', 'ten.css', 'chips.css', 'stoppa.css', 'centre.css'],
    lengths: { full: 'un mazzo a testa', short: 'un mazzo' },
    leveled: false,
    guide: [
      'uno tiene il banco, gli altri giocano contro di lui. Si parte con 100 fiches finte',
      'arriva una carta coperta. Prima punti 1, 5 o 10 fiches, e poi la guardi',
      'dal 2 al 7 le carte valgono il loro numero, l’asso vale 1 e le figure mezzo punto',
      'il re di denari è la matta: vale quello che ti conviene, da mezzo a 7. Da solo vale mezzo',
      'chiedi carta quante volte vuoi, oppure stai. Oltre il sette e mezzo hai sballato, e paghi subito',
      'per ultimo gioca il banco: vince chi ha più punti di lui, e a pari punti vince lui',
      'sette e mezzo con due carte vale doppio, e chi lo fa prende il banco',
      'il banco passa anche quando finisce il mazzo',
      'alla fine vince chi ha più fiches',
    ],
    table: SEVEN_TABLE,
  },
  cucu: {
    heading: 'Cucù online gratis, il gioco di carte, senza pubblicità',
    description: 'Cucù online gratis, il gioco di carte in cui chi ha la più bassa perde una vita: senza registrazione e senza pubblicità, in 2 o in 4, con gli amici o contro il computer.',
    art: 'Carte napoletane a ventaglio e la scritta cucù',
    tagline: 'il gioco di carte, online, gratis e senza pubblicità: una carta a testa, la tieni o la cambi col vicino, e chi ha la più bassa perde una vita',
    deck: 'neapolitan',
    cards: ['C1', 'B10', 'S4'],
    styles: ['neapolitan.css', 'ten.css', 'chips.css', 'stoppa.css', 'centre.css'],
    lengths: { full: '5 vite', short: '3 vite' },
    leveled: false,
    guide: [
      'una carta a testa, e la vedi solo tu. La più bassa è l’asso, la più alta il re',
      'al tuo turno la tieni, oppure la cambi con chi gioca dopo di te. Non può dire di no',
      'se però ha un re dice cucù e lo mostra: ti tieni la tua, e lui salta il turno',
      'il mazziere gioca per ultimo, e se vuole cambiare pesca dal mazzo',
      'poi si scoprono le carte: chi ha la più bassa perde una vita. Se sono in due, la perdono tutti e due',
      'chi finisce le vite è fuori, e vince l’ultimo che resta',
      'se con una mano uscirebbero tutti quelli rimasti, quella mano non conta',
    ],
    table: CUCU_TABLE,
  },
  dubito: {
    heading: 'Dubito online gratis, il gioco di carte, senza pubblicità',
    description: 'Dubito online gratis, il gioco di carte dove si può mentire: senza registrazione e senza pubblicità, in 4, con gli amici mandando il link o contro il computer.',
    art: 'Carte da gioco a ventaglio e la scritta dubito',
    tagline: 'il gioco di carte, online, gratis e senza pubblicità: si calano carte coperte dicendo cosa sono, e si può mentire. Vince chi resta senza carte',
    deck: 'french',
    cards: ['AS', '7H', 'KD'],
    styles: ['dubito.css'],
    lengths: null,
    leveled: false,
    guide: [
      'si danno tutte le 52 carte, 13 a testa, senza jolly',
      'si va in ordine: il primo cala gli assi, il secondo i due, il terzo i tre, e così via. Dopo i re si ricomincia dagli assi',
      'al tuo turno cali da 1 a 4 carte coperte: dici che sono quelle giuste, ma puoi mentire. Non si può passare',
      'chi non ci crede dice dubito, e le carte si scoprono. Può farlo chiunque, finché non ha giocato quello dopo',
      'se erano false, chi le ha calate prende tutto il mucchio. Se erano vere, lo prende chi ha dubitato',
      'poi tocca comunque a quello dopo, con il valore dopo',
      'le ultime carte si scoprono sempre: se sono vere hai vinto, se no riprendi tutto',
    ],
    table: DUBITO_TABLE,
  },
  pinella: {
    heading: 'Pinella online gratis, il gioco di carte, senza pubblicità',
    description: 'Pinella online gratis, senza registrazione e senza pubblicità: tredici carte, i due neri che valgono tutto, la fila degli scarti e la sesta. In 2 o in 4 a coppie, con gli amici o contro il computer.',
    art: 'Carte da gioco a ventaglio e la scritta pinella',
    tagline: 'il gioco di carte, online, gratis e senza pubblicità: è una pinnacola più veloce, dove i due neri valgono qualsiasi carta e si chiude quando si vuole',
    deck: 'french',
    cards: ['2S', 'AH', '2C'],
    styles: ['laid.css', 'burraco.css', 'pinnacola.css'],
    lengths: { full: '1500 punti', short: 'una mano' },
    leveled: false,
    guide: [
      'pesca dal mazzo, oppure tocca gli scarti e scegli una carta: la prendi con tutte quelle scartate dopo, e quella scelta va usata subito',
      'trascina le carte sul tavolo per fare scale dello stesso seme o carte uguali di semi diversi: si calano quando scarti, e toccandole tornano in mano',
      'i 2 neri sono le pinelle: come i jolly valgono qualsiasi carta, al massimo uno per combinazione. I 2 rossi non ci sono, quindi dopo l’asso viene il 3',
      'con la carta vera riprendi un jolly da qualsiasi combinazione, una pinella solo dalle tue. Poi va rigiocato subito',
      'sei carte di fila e quattro carte uguali valgono il doppio, se non c’è un jolly o una pinella',
      'si chiude calando tutto e scartando l’ultima carta: 100 punti, 200 se lo fai in un colpo solo',
      'chi non ha calato niente quando un altro chiude perde 200 punti',
      'vince chi arriva a 1500',
    ],
    table: PINNACOLA_TABLE,
  },
  'ramino-pokerato': {
    heading: 'Ramino pokerato online gratis con fiches finte, senza pubblicità',
    description: 'Ramino pokerato online gratis con fiches finte, senza registrazione e senza pubblicità: prima si punta come a poker, poi si gioca a ramino. In 2 o in 4, con gli amici o contro il computer.',
    art: 'Carte da gioco a ventaglio e la scritta ramino pokerato',
    tagline: 'il gioco di carte, online, gratis e senza pubblicità: si guardano le dieci carte, si punta come a poker e chi chiude per primo prende il piatto. Le fiches sono finte',
    deck: 'french',
    cards: ['QH', 'KH', 'AH'],
    styles: ['laid.css', 'chips.css', 'stoppa.css', 'pokerato.css'],
    lengths: { full: 'quattro mani', short: 'una mano' },
    leveled: false,
    guide: [
      'si gioca in 2 o in 4, ognuno per sé, e si parte con 100 fiches finte: a ogni mano ognuno ne mette 5 nel piatto e riceve 10 carte',
      'prima si punta: puoi passare, puntare, vedere, rilanciare o lasciare. Se resta uno solo prende il piatto senza giocare',
      'poi chi è rimasto gioca a ramino: pesca dal mazzo o dal pozzo e scarta',
      'tieni in mano scale dello stesso seme e tris: non si cala niente finché non chiudi',
      'per chiudere cala tutte le carte insieme e scarta l’ultima: il piatto è tuo',
      'con due sole combinazioni gli altri rimettono quello che avevano messo, con una sola lo rimettono 3 volte, 4 se è senza jolly',
      'il jolly vale qualsiasi carta, al massimo uno per combinazione',
      'dopo quattro mani vince chi ha più fiches',
    ],
    table: POKERATO_TABLE,
  },
  'scopa-a-15': {
    heading: 'Scopa a 15 online gratis senza pubblicità, con amici',
    description: 'Scopa a 15 online gratis, senza registrazione e senza pubblicità: si prende solo facendo quindici, in 2, in 3 o in 4 a coppie, con gli amici o contro il computer.',
    art: 'Carte napoletane a ventaglio e la scritta scopa a 15',
    tagline: 'la scopa dove si prende solo facendo quindici, online, gratis e senza pubblicità: carte napoletane, primiera e scope, vince chi arriva a 11',
    deck: 'neapolitan',
    cards: ['D7', 'C8', 'S10'],
    styles: ['neapolitan.css', 'scopa.css'],
    lengths: { full: '11 punti', short: 'una mano' },
    leveled: true,
    guide: [
      'tocca una carta per giocarla: prende le carte in tavola con cui arriva a 15',
      'la carta uguale non si prende: un 7 prende un fante, non un altro 7',
      'fante 8, cavallo 9, re 10',
      'se puoi prendere devi farlo; se ci sono più modi, scegli tu',
      'svuotare il tavolo è una scopa: un punto',
      'un punto anche a chi ha più carte, più denari, il 7 di denari e la primiera',
      'vince chi arriva a 11',
    ],
    table: SCOPA_TABLE,
  },
  asino: {
    heading: 'Asino online gratis, il gioco di carte, senza pubblicità',
    description: 'Asino, il gioco di carte, online gratis e senza registrazione: si scartano le coppie e si pesca dal vicino, chi resta con la carta spaiata è l’asino. Con gli amici o contro il computer.',
    art: 'Carte napoletane a ventaglio e la scritta asino',
    tagline: 'il gioco di carte, online, gratis e senza pubblicità: si fanno coppie pescando dal vicino, e nessuno sa quale carta resterà spaiata',
    deck: 'neapolitan',
    cards: ['C9', 'D1', 'B9'],
    styles: ['neapolitan.css', 'dubito.css', 'asino.css'],
    lengths: null,
    leveled: false,
    guide: [
      'prima di dare le carte se ne toglie una a caso, e non la vede nessuno: la sua compagna resterà spaiata',
      'le coppie dello stesso valore si scartano subito',
      'al tuo turno peschi una carta coperta da chi gioca prima di te: se fa coppia, la scarti',
      'quando pescano da te, tocca una tua carta per metterla in mostra: può essere un consiglio o una trappola',
      'chi finisce le carte è salvo',
      'chi resta con l’ultima carta in mano è l’asino',
    ],
    table: ASINO_TABLE,
  },
  'uomo-nero': {
    heading: 'Uomo nero online gratis, il gioco di carte, senza pubblicità',
    description: 'Uomo nero, il gioco di carte, online gratis e senza registrazione: si scartano le coppie e si pesca dal vicino, chi resta con il fante di picche perde. Con gli amici o contro il computer.',
    art: 'Carte da gioco a ventaglio e la scritta uomo nero',
    tagline: 'il gioco di carte, online, gratis e senza pubblicità: si fanno coppie pescando dal vicino, e nessuno vuole restare con il fante di picche',
    deck: 'french',
    cards: ['8H', 'JS', '8D'],
    styles: ['dubito.css', 'asino.css'],
    lengths: null,
    leveled: false,
    guide: [
      'ci sono 49 carte: dei fanti resta solo quello di picche, l’uomo nero, che non può fare coppia',
      'le coppie dello stesso valore si scartano subito',
      'al tuo turno peschi una carta coperta da chi gioca prima di te: se fa coppia, la scarti',
      'quando pescano da te, tocca una tua carta per metterla in mostra: può essere un consiglio o una trappola',
      'chi finisce le carte è salvo',
      'chi resta con l’uomo nero in mano perde',
    ],
    table: ASINO_TABLE,
  },
  'peppa-tencia': {
    heading: 'Peppa tencia online gratis, il gioco di carte, senza pubblicità',
    description: 'Peppa tencia online gratis, senza registrazione e senza pubblicità: si passano tre carte, si evitano i cuori e la donna di picche. In 4 ognuno per sé, con gli amici o contro il computer.',
    art: 'Carte da gioco a ventaglio e la scritta peppa tencia',
    tagline: 'il gioco di prese dove nessuno vuole la donna di picche, online, gratis e senza pubblicità',
    deck: 'french',
    cards: ['AH', 'QS', 'KH'],
    styles: ['trick.css', 'french-trick.css', 'handing.css'],
    lengths: { full: '100 punti', short: 'una mano' },
    leveled: true,
    guide: [
      'si gioca in 4, ognuno per sé, con 13 carte a testa',
      'prima di giocare passi tre carte: a sinistra, poi a destra, poi di fronte, e alla quarta mano niente',
      'se hai il seme giocato per primo devi rispondere, e prende la più alta di quel seme',
      'la donna di picche, la peppa, costa 13 punti',
      'l’asso di cuori ne costa 5, il re 4, la donna 3, il fante 2, gli altri cuori 1',
      'chi prende tutti i punti fa cappotto: zero a lui, 36 agli altri',
      'a 100 si finisce, e vince chi ne ha meno',
    ],
    table: PEPPA_TABLE,
  },
  trentuno: {
    heading: 'Trentuno online gratis, il gioco di carte, senza pubblicità',
    description: 'Trentuno, o petrangola, online gratis, senza registrazione e senza pubblicità: si cambiano le carte con il monte e si bussa. In 2, in 3 o in 4, con gli amici o contro il computer.',
    art: 'Carte napoletane a ventaglio e la scritta trentuno',
    tagline: 'la petrangola, online, gratis e senza pubblicità: tre carte a testa, tre sul monte, e si bussa quando si pensa di averne abbastanza',
    deck: 'neapolitan',
    cards: ['D10', 'D1', 'D9'],
    styles: ['neapolitan.css', 'ten.css', 'chips.css', 'stoppa.css', 'centre.css', 'trentuno.css'],
    lengths: { full: '3 gettoni', short: 'un gettone' },
    leveled: false,
    guide: [
      'tre carte a testa, scoperte tre sul monte: contano i punti di un solo seme',
      'l’asso vale 11, le figure 10, le altre il loro numero: il massimo è 31',
      'chi dà le carte guarda il monte per primo, e può prenderlo al posto delle sue',
      'al tuo turno tocca le carte da dare e quelle da prendere, poi cambia: una, due o tutte e tre',
      'se pensi di averne abbastanza bussi, e gli altri hanno ancora un turno solo',
      'la scala dello stesso seme batte il tris, e il tris batte i punti; tre assi battono tutto',
      'la mano più bassa perde un gettone, chi li finisce è fuori',
    ],
    table: TRENTUNO_TABLE,
  },
  zecchinetta: {
    heading: 'Zecchinetta online gratis, con le fiches finte e senza pubblicità',
    description: 'Zecchinetta, il gioco di carte, online gratis e senza registrazione, con le fiches finte: si punta su una carta e si spera che torni prima quella del banco. In 2, in 3 o in 4.',
    art: 'Carte napoletane a ventaglio e la scritta zecchinetta',
    tagline: 'il gioco di carte del banco, online, gratis e senza pubblicità: solo fortuna e fiches finte',
    deck: 'neapolitan',
    cards: ['C10', 'D1', 'S10'],
    styles: ['neapolitan.css', 'chips.css', 'zecchinetta.css'],
    lengths: { full: 'tre mani a testa', short: 'una mano a testa' },
    leveled: false,
    guide: [
      'si comincia con 100 fiches finte a testa, e a turno si tiene il banco',
      'il banco scopre due carte: si punta su quelle',
      'poi scopre la sua, e continua a girare il mazzo',
      'se esce una carta uguale a una di quelle puntate, il banco prende le fiches che ci sono sopra',
      'se esce una carta uguale alla sua, il banco paga alla pari tutte le puntate rimaste, e passa al prossimo',
      'ogni valore nuovo che esce è un’altra carta su cui puntare',
      'alla fine vince chi ha più fiches',
    ],
    table: ZECCHINETTA_TABLE,
  },
  telesina: {
    heading: 'Telesina online gratis, con le fiches finte e senza pubblicità',
    description: 'Telesina online gratis, senza registrazione e con le fiches finte: una carta coperta, quattro scoperte e si punta a ogni carta. In 2, in 3 o in 4, con gli amici o contro il computer.',
    art: 'Carte da gioco a ventaglio e la scritta telesina',
    tagline: 'il poker all’italiana con una carta coperta e quattro scoperte, online, gratis, senza soldi veri e senza pubblicità',
    deck: 'french',
    cards: ['KH', 'AH', 'QH'],
    styles: ['ten.css', 'chips.css', 'stoppa.css', 'centre.css', 'pokerato.css', 'telesina.css'],
    lengths: { full: 'otto mani', short: 'una mano' },
    leveled: false,
    guide: [
      'si comincia con 100 fiches finte a testa, e a ogni mano se ne mettono 2 nel piatto',
      { seats: [2], text: 'le carte vanno dal 9 all’asso' },
      { seats: [3], text: 'le carte vanno dall’8 all’asso' },
      { seats: [4], text: 'le carte vanno dal 7 all’asso' },
      'una carta coperta e una scoperta a testa, poi altre tre scoperte, una alla volta',
      'dopo ogni carta si punta, e parla per primo chi ha le carte scoperte migliori',
      'se nessuno ha puntato puoi dire parola e aspettare; se qualcuno ha puntato vedi, rilanci o lasci',
      'la tua carta coperta è quella un po’ più in alto',
      'il colore batte il full, e l’asso fa scala anche sotto la carta più bassa',
      'alla fine chi è rimasto scopre la carta, e la mano migliore prende il piatto',
    ],
    table: TELESINA_TABLE,
  },
  terziglio: {
    heading: 'Terziglio online gratis, di tressette o bolognese, senza pubblicità',
    description: 'Terziglio online gratis, senza registrazione: la calabresella, cioè il tressette in tre, e il terziglio bolognese con i tarocchi. Uno gioca da solo contro due.',
    art: 'Carte napoletane a ventaglio e la scritta terziglio',
    tagline: 'la calabresella, cioè il tressette in tre, online, gratis e senza pubblicità: uno contro due',
    deck: 'neapolitan',
    cards: ['D3', 'D1', 'D2'],
    styles: ['neapolitan.css', 'trick.css', 'ten.css', 'tressette.css', 'asking.css', 'handing.css', 'long-hand.css', 'terziglio.css'],
    lengths: { full: 'due giri', short: 'una mano' },
    leveled: true,
    guide: [
      'dodici carte a testa e quattro coperte in mezzo, il monte',
      'a turno si passa o si chiama: chi chiama gioca da solo contro gli altri due',
      'chiamo: chiedi una carta a chi ce l’ha, gliene ridai una, poi prendi il monte',
      'solo: prendi il monte senza chiedere niente; solissimo: giochi senza il monte',
      'chi prende il monte scarta quattro carte coperte, che vanno a chi fa l’ultima presa',
      'si gioca come a tressette: bisogna rispondere al seme, il tre batte tutto, poi due e asso',
      'chi ha chiamato vince con almeno 6 punti su 11',
      'si giocano sei mani: vince chi ha più punti',
    ],
    table: TERZIGLIO_TABLE,
  },
  'terziglio-bolognese': {
    heading: 'Terziglio bolognese online gratis: il tarocchino in tre',
    description: 'Terziglio bolognese online gratis, senza registrazione: il tarocchino in tre, uno da solo contro due, con le 62 carte dei tarocchi e un mazzo del Seicento.',
    art: 'Carte del tarocco bolognese a ventaglio e la scritta terziglio bolognese',
    tagline: 'il tarocchino bolognese in tre, online, gratis e senza pubblicità: uno contro due',
    deck: 'bolognese',
    cards: ['begato', 'mondo', 'S14'],
    styles: [...TAROCCHINO_STYLES, 'asking.css', 'terziglio.css', 'terziglio-bolognese.css'],
    lengths: { full: 'tre mani', short: 'una mano' },
    leveled: true,
    guide: [
      'si gioca in tre, con sessantadue carte: diciotto a testa e otto coperte in mezzo, il pozzo',
      'a turno si passa o si gioca da soli contro gli altri due',
      '«posso?»: se gli altri dicono «va bene» prendi il pozzo, e scarti otto carte che contano per te',
      '«faccio di mio»: giochi senza il pozzo, che va a chi fa l’ultima presa, e le poste raddoppiano',
      ...TAROCCHINO_TRICKS,
      ...TAROCCHINO_MELDS,
      'cricche e sequenze si segnano due volte: quelle che hai in mano all’inizio, e quelle tra le carte prese alla fine',
      ...TAROCCHINO_WILD,
      'vince la mano chi fa più punti: ogni dieci punti sono una posta, e chi gioca da solo la vince o la paga a tutti e due',
      'si giocano tre mani: vince chi ha più poste',
    ],
    table: TERZIGLIO_TABLE,
  },
  belote: {
    heading: 'Belote online gratis, in quattro a coppie, senza pubblicità',
    description: 'Belote online gratis, in italiano e senza registrazione: trentadue carte, due coppie, il fante di briscola che batte tutto. Con gli amici o contro il computer.',
    art: 'Carte da gioco a ventaglio e la scritta belote',
    tagline: 'il gioco di carte più giocato in Francia, online, in italiano, gratis e senza pubblicità',
    deck: 'french',
    cards: ['JH', '9H', 'AS'],
    styles: ['trick.css', 'french-trick.css', 'asking.css', 'belote.css'],
    lengths: { full: '1000 punti', short: 'una mano' },
    leveled: true,
    guide: [
      'si gioca in quattro, a coppie, con trentadue carte: dal sette all’asso',
      'cinque carte a testa e una girata: a turno si dice se la si prende, e il suo seme diventa briscola',
      'se passano tutti, al secondo giro si può scegliere un altro seme',
      'a briscola il più forte è il fante, poi il nove, poi asso e dieci; negli altri semi asso e dieci',
      'bisogna rispondere al seme, e chi non ce l’ha gioca briscola, a meno che stia prendendo il compagno',
      'chi ha preso la briscola deve fare almeno quanto gli altri, se no i punti vanno tutti a loro',
      'terze, quarte e quattro carte uguali valgono punti in più: si dichiarano da sole',
      'vince la coppia che arriva a 1000',
    ],
    table: BELOTE_TABLE,
  },
  tarocchino: {
    heading: 'Tarocchino bolognese online gratis: l’ottocento, senza pubblicità',
    description: 'Ottocento online gratis: il gioco più classico del tarocchino bolognese, in quattro a coppie, con un mazzo del Seicento. Con gli amici o contro il computer.',
    art: 'Carte del tarocco bolognese a ventaglio e la scritta tarocchino bolognese',
    tagline: 'l’ottocento, il gioco di Bologna con i tarocchi, online, gratis e senza pubblicità',
    deck: 'bolognese',
    cards: ['matto', 'angelo', 'D14'],
    styles: TAROCCHINO_STYLES,
    lengths: { full: '800 punti', short: 'una mano' },
    leveled: true,
    guide: [
      'si gioca in quattro, a coppie, con sessantadue carte: quattro semi, ventuno trionfi e il matto',
      'quindici carte a testa; chi dà ne ha diciassette e ne scarta due, che contano per lui',
      ...TAROCCHINO_TRICKS,
      ...TAROCCHINO_MELDS,
      'cricche e sequenze si segnano due volte: quelle che hai in mano all’inizio, e quelle che la coppia ha preso alla fine',
      ...TAROCCHINO_WILD,
      'vince la coppia che arriva a 800',
    ],
    table: TAROCCHINO_TABLE,
  },
};

function switched({ full, short }: Lengths): string {
  return `<p id="lengths" class="switch"><label><input type="radio" name="length" checked><span id="full">${full}</span></label><label><input id="quick" type="radio" name="length"><span>${short}</span></label></p><p id="brisk" class="quiet small" hidden>con chi cerca: ${short}, poi c’è la rivincita</p>`;
}

const LEVELS = '<p id="levels" class="switch"><label><input type="radio" name="level" checked><span>facile</span></label><label><input id="medium" type="radio" name="level"><span>medio</span></label></p>';

export const WAYS = (await readFile(new URL('ways.html', import.meta.url), 'utf8')).trim();

export async function gameTemplate(): Promise<string> {
  return (await readFile(new URL('game.html', import.meta.url), 'utf8')).replace('{{ways}}', WAYS);
}

const SAVING = '<div class="save quiet small" hidden><button type="button" class="link" data-label="save-app" aria-expanded="false">salva l’app sul telefono</button><ol hidden></ol></div>';

interface Variant {
  readonly game: GameName;
  readonly name: string;
}

interface Variants {
  readonly offered: readonly Variant[];
  readonly note: string;
  readonly rules: GameName;
}

interface Table {
  readonly game: GameName;
  readonly size: Size;
}

const SCOPE: Variants = { offered: [{ game: 'scopa', name: 'classica' }, { game: 'scopa-a-15', name: 'a 15' }], note: 'a 15 si prende solo facendo quindici', rules: 'scopa-a-15' };
const TERZIGLI: Variants = { offered: [{ game: 'terziglio', name: 'tressette' }, { game: 'terziglio-bolognese', name: 'bolognese' }], note: 'il bolognese si gioca con i tarocchi', rules: 'terziglio-bolognese' };
const VARIANTS: Partial<Readonly<Record<GameName, Variants>>> = { scopa: SCOPE, 'scopa-a-15': SCOPE, terziglio: TERZIGLI, 'terziglio-bolognese': TERZIGLI };
const LARGER: Partial<Readonly<Record<GameName, Table>>> = { briscola: { game: 'briscola-in-5', size: 5 } };

function variants(game: GameName): string {
  const choice = VARIANTS[game];
  if (choice === undefined) return '';
  const { offered, note, rules } = choice;
  return `<p id="variants" class="switch">${offered.map(({ game: other, name }) => `<label><input type="radio" name="variant" value="${other}" data-full="${PAGES[other].lengths?.full ?? ''}"${other === game ? ' checked' : ''}><span>${name}</span></label>`).join('')}</p><p class="quiet small">${note} · <a href="/${rules}/regole">regole</a></p>`;
}

function sizeButton({ game, size }: Table, label: string): string {
  return `<button type="button" class="size" value="${String(size)}" data-game="${game}">${label}</button>`;
}

function sizes(game: GameName, larger: Table | undefined): string {
  const others = sizesOf(game).slice(1);
  if (others.length === 0) return `<p>${sizeButton({ game, size: smallest(game) }, 'gioca')}</p>`;
  return `<p class="quiet">in quanti</p><p>${[...sizesOf(game).map(size => ({ game, size })), ...larger === undefined ? [] : [larger]].map(table => sizeButton(table, String(table.size))).join(' ')}</p>`;
}

function company(game: GameName, larger: Table | undefined): string {
  const [only, ...others] = sizesOf(game);
  if (larger !== undefined) return `in 4 si gioca a coppie, in ${String(larger.size)} a chiamata col compagno segreto · <a href="/${larger.game}/regole">regole</a>`;
  if (paired(game) && sizesOf(game).includes(PAIRED)) return others.length === 0 ? `si gioca in ${String(only)}, a coppie` : 'in 4 si gioca a coppie';
  if (game === 'terziglio' || game === 'terziglio-bolognese') return 'si gioca in 3, uno contro due';
  if (game === 'briscola-in-5') return 'si gioca in 5, col compagno segreto';
  return others.length === 0 ? `si gioca in ${String(only)}, ognuno per sé` : '';
}

function piled({ deck, styles }: GamePage): boolean {
  return deck === 'neapolitan' || styles.includes('trick.css');
}

const PARTNERS = 'si gioca a coppie: il compagno è di fronte, e i punti si sommano';

function guided(game: GameName, { guide }: GamePage, partners: string): string {
  const lines = paired(game) && sizesOf(game).length > 1 ? [...guide, { seats: [PAIRED], text: partners }] : guide;
  return lines.map(line => (typeof line === 'string' ? `<li>${line}</li>` : `<li data-seats="${line.seats.join(' ')}">${line.text}</li>`)).join('');
}

export function parts(game: GameName, page: GamePage, place: Place, partners: string): Readonly<Record<string, string>> {
  const { folder, type, size } = DECKS[page.deck];
  const home = place.language === 'it';
  const larger = home ? LARGER[game] : undefined;
  return {
    ...place,
    game,
    name: TITLES[game],
    title: TITLES[game].toLowerCase(),
    heading: page.heading,
    description: page.description,
    art: page.art,
    tagline: page.tagline,
    styles: [...SHARED_STYLES, ...piled(page) ? ['won.css'] : [], ...page.styles].map(file => `<link rel="stylesheet" href="/${file}">`).join('\n'),
    fan: `<span class="fan" aria-hidden="true">${page.cards.map(card => `<img src="/${folder}/${card}.${type}" alt="" ${size}>`).join('')}</span>`,
    decks: page.deck === 'figures' || page.deck === 'bolognese' ? '' : `\n<button id="change-deck" type="button" class="link quiet small" data-family="${page.deck === 'french' ? 'french' : 'italian'}">cambia aspetto carte</button>`,
    lengths: page.lengths === null ? '' : switched(page.lengths),
    levels: page.leveled ? LEVELS : '',
    saving: SAVING,
    strategy: studied(game) ? ` · <a href="${place.lessons}">esercizi</a>` : '',
    variants: home ? variants(game) : '',
    sizes: sizes(game, larger),
    pairs: company(game, larger) === '' ? '' : `<p class="company quiet small">${company(game, larger)}</p>`,
    team: `${paired(game) ? '<p id="pairs" class="quiet"></p>\n' : ''}${page.lengths === null ? '' : '<p id="length" class="quiet"></p>\n'}`,
    table: page.table,
    elsewhere: othersThan(game).slice(0, SUGGESTED).map(other => `<a class="button" href="/${other}" data-label="elsewhere-${other}">${TITLES[other].toLowerCase()}</a>`).join(''),
    guide: guided(game, page, partners),
    won: piled(page) ? '\n<div id="own-won" aria-hidden="true"></div>' : '',
  };
}

const PRACTICE = /<section id="lesson-panel".*?<\/section>\n/su;

export async function gamePages(): Promise<{ readonly file: string; readonly html: string }[]> {
  const template = await gameTemplate();
  return (Object.keys(PAGES) as GameName[]).map(game => ({ file: `${game}.html`, html: filled(studied(game) ? template : template.replace(PRACTICE, ''), parts(game, PAGES[game], placeIn('it', game, ''), PARTNERS)) }));
}
