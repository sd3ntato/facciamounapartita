import { lastRound } from '../../game/bracket.ts';
import { type Column, drawBracket, roundName, type Side } from '../tourney/bracket.ts';
import { ofGame, TITLES } from '../../game/kin.ts';
import type { GameName } from '../../game/rules.ts';
import { CHECK_IN, type Cup, POLLING, slugOf, type Tie, WALKOVER } from '../../social.ts';
import { element, make, show } from '../dom.ts';
import { handed, shares } from '../sending.ts';
import { read, write } from './asking.ts';
import { publish } from './drafts.ts';
import { me, refreshMe } from './me.ts';
import { openSocial } from './opening.ts';
import { button, certain, hourOf, linked, personLink, playerPath, quiet, reporting, say, solid, whenOf } from './parts.ts';
import { cupOf, nothing, words } from './shapes.ts';

const id = location.pathname.split('/')[2] ?? '';
const HOUR = 60 * 60 * 1000;
const WEEK = 7 * 24 * HOUR;
const KEPT = 3000;
const EMPTY: Side = { shown: [], won: false, lost: false };
let shown = '';
let faced: number | null = null;

function change(path: string, body: Readonly<Record<string, unknown>>): () => Promise<void> {
  return async () => {
    await write(path, { cup: id, ...body }, nothing);
    await refreshMe();
    await load();
  };
}

function side(name: string | null, { one, other, winner, done }: Tie): Side {
  if (name === null) return { shown: [make('span', 'grey', done && (one === null) !== (other === null) ? 'passa il turno' : 'ritirato')], won: false, lost: false };
  return { shown: [linked(name, playerPath(name))], won: done && name === winner, lost: done && name !== winner };
}

function judging(tie: Tie, yours: boolean): HTMLElement[] {
  const { one, other, done } = tie;
  if (!yours || done || one === null || other === null) return [];
  const pass = (winner: string, loser: string): HTMLElement => quiet(certain(`passa ${winner}`, 'fai passare', change('award', { winner: slugOf(winner), loser: slugOf(loser) })));
  return [pass(one, other), pass(other, one)];
}

function claiming({ one, other, done, at, code }: Tie, game: GameName): HTMLElement[] {
  const own = me()?.profile?.name ?? null;
  if (done || code === null) return [];
  const table = `/${game}#${code}`;
  if (own === null || ![one, other].includes(own)) return [linked('guarda', table)];
  const play = [linked('gioca', table)];
  const retire = quiet(certain('mi ritiro', 'mi ritiro', change('retire', {})));
  return Date.now() < at + WALKOVER ? [...play, retire, make('span', 'grey small', `se non arriva, dalle ${hourOf(at + WALKOVER)} puoi passare tu`)] : [...play, retire, quiet(button('non gioca: passo io', 'passo io', change('claim', {})))];
}

function bracket(cup: Cup): HTMLElement[] {
  const { ties, game, arbiter, state } = cup;
  if (ties.length === 0) return [];
  const last = lastRound(ties);
  const columns = Array.from({ length: last }, (_, before): Column => ({
    title: roundName(last - 1 - before),
    ties: Array.from({ length: 2 ** (last - 1 - before) }, (_, slot) => {
      const tie = ties.find(tie => tie.round === before + 1 && tie.slot === slot);
      if (tie === undefined) return { sides: [EMPTY, EMPTY], below: [] };
      return { sides: [side(tie.one, tie), side(tie.other, tie)], below: state === 'playing' ? [...claiming(tie, game), ...judging(tie, arbiter && !plays(cup))] : [] };
    }),
    third: null,
  }));
  return [drawBracket(columns)];
}

function inside({ entered, starts }: Cup): boolean {
  return entered && Date.now() >= starts - CHECK_IN;
}

function status(cup: Cup): string {
  const { state, starts, champion } = cup;
  switch (state) {
    case 'open': return inside(cup) ? `Ci sei: resta sul sito, il tabellone si fa alle ${hourOf(starts + CHECK_IN)}.` : `Collegati al sito tra le ${hourOf(starts - CHECK_IN)} e le ${hourOf(starts + CHECK_IN)}: il tabellone si fa con chi c’è. Quando tocca a te compare un avviso su qualsiasi pagina.`;
    case 'playing': return cup.entered && !plays(cup) ? 'Si sta giocando. Eri iscritto, ma all’inizio non c’eri.' : 'Si sta giocando. Chi non gioca per dieci minuti lascia passare l’avversario.';
    case 'over': return champion === null ? 'Finito.' : `Ha vinto ${champion}.`;
    case 'void': return 'Questo torneo non si è fatto.';
  }
}

function invitation({ title, game, starts }: Cup): string {
  return `${title}, torneo ${ofGame(TITLES[game].toLowerCase())}: ${whenOf(starts)}. Chi viene?`;
}

function saveDate({ title, starts }: Cup): void {
  const stamp = (at: number): string => new Date(at).toISOString().replace(/[-:]|\.\d+/gu, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//facciamounapartita.it//tornei//IT', 'BEGIN:VEVENT', `UID:${id}@facciamounapartita.it`, `DTSTAMP:${stamp(Date.now())}`, `DTSTART:${stamp(starts)}`, `DTEND:${stamp(starts + HOUR)}`, `SUMMARY:${title.replace(/[,;\\]/gu, '\\$&')}`, `URL:${location.href}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:torneo', 'TRIGGER:-PT10M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
  const link = make('a', '', '');
  link.href = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar' }));
  link.download = 'torneo.ics';
  link.click();
  setTimeout(() => { URL.revokeObjectURL(link.href); }, KEPT);
}

function plays({ ties }: Cup): boolean {
  const own = me()?.profile?.name ?? null;
  return own !== null && ties.some(({ one, other }) => one === own || other === own);
}

function again({ title, game, starts }: Cup): () => Promise<void> {
  return async () => {
    const weeks = Math.ceil((Date.now() + HOUR - starts) / WEEK);
    location.assign(`/torneo/${await write('new-cup', { title, game, starts: starts + weeks * WEEK, playing: true }, words)}`);
  };
}

function acts(cup: Cup): HTMLElement[] {
  const member = (me()?.profile ?? null) !== null;
  const open = cup.state === 'open';
  const made: HTMLElement[] = [];
  if (open && member && !cup.entered) made.push(solid(button('partecipo', 'partecipo', change('enter', { wanted: true }))));
  if (open) {
    made.push(button(shares() ? 'condividi' : 'copia il link', 'condividi il torneo', async () => {
      if (shares() && await handed({ text: invitation(cup), url: location.href })) return;
      await navigator.clipboard.writeText(location.href);
      say('link copiato');
    }));
    made.push(button('in bacheca', 'torneo in bacheca', async () => { if (await publish({ text: invitation(cup), game: null, cup: id, code: null })) say('pubblicato in bacheca'); }));
  }
  if (open) made.push(button('calendario', 'torneo in calendario', () => { saveDate(cup); }));
  if (cup.state === 'over' && cup.champion !== null && cup.champion === me()?.profile?.name) made.push(button('dillo in bacheca', 'vittoria in bacheca', async () => { if (await publish({ text: `Ho vinto il torneo ${cup.title}!`, game: null, cup: id, code: null })) say('pubblicato in bacheca'); }));
  if (cup.yours && (cup.state === 'over' || cup.state === 'void')) made.push(button('rifallo', 'rifai il torneo', again(cup)));
  if (open && member && cup.entered) made.push(quiet(button('togli l’iscrizione', 'togli l’iscrizione', change('enter', { wanted: false }))));
  if (member && !cup.yours) made.push(reporting('cup', { cup: id }));
  if (cup.arbiter && (open || (cup.state === 'playing' && !plays(cup)))) made.push(quiet(certain('annulla il torneo', 'annulla il torneo', change('cancel', {}))));
  return made;
}

function roundToFace({ ties }: Cup): number {
  const own = me()?.profile?.name ?? null;
  const open = ties.filter(({ done }) => !done);
  const mine = own === null ? undefined : open.find(({ one, other }) => one === own || other === own);
  return mine?.round ?? (open.length === 0 ? lastRound(ties) : Math.min(...open.map(({ round }) => round)));
}

function renderBracket(cup: Cup): void {
  const place = element('bracket', HTMLElement);
  const before = place.firstElementChild?.scrollLeft ?? 0;
  place.replaceChildren(...bracket(cup));
  const drawn = place.firstElementChild;
  if (drawn === null) return;
  const facing = roundToFace(cup);
  const column = drawn.children[facing - 1];
  if (!(column instanceof HTMLElement)) throw new Error(`the bracket has no round ${String(facing)}`);
  drawn.scrollLeft = facing === faced ? before : column.offsetLeft;
  faced = facing;
}

function paint(cup: Cup): void {
  const now = JSON.stringify([cup, me()?.matches, me()?.profile, cup.ties.map(({ at }) => Date.now() < at + WALKOVER), inside(cup)]);
  if (now === shown) return;
  shown = now;
  element('named', HTMLHeadingElement).textContent = cup.title;
  element('when', HTMLParagraphElement).textContent = `${TITLES[cup.game].toLowerCase()} · ${whenOf(cup.starts)} · eliminazione diretta, una mano a partita`;
  const host = element('host', HTMLParagraphElement);
  host.replaceChildren(...cup.host === null ? [] : ['organizza ', personLink(cup.host)]);
  element('status', HTMLParagraphElement).textContent = status(cup);
  element('acts', HTMLElement).replaceChildren(...acts(cup));
  renderBracket(cup);
  show('entrants', cup.ties.length === 0);
  element('people', HTMLElement).replaceChildren(...cup.people.map(person => {
    const row = make('li', '', '');
    row.append(personLink(person), ...cup.arbiter && cup.state === 'open' && person.name !== me()?.profile?.name ? [quiet(certain('togli', 'togli un iscritto', change('expel', { slug: slugOf(person.name) })))] : []);
    return row;
  }));
  element('many', HTMLHeadingElement).textContent = `iscritti: ${String(cup.people.length)}`;
}

async function load(): Promise<void> {
  paint(await read('cup', { cup: id }, cupOf));
}

if (id === '') location.replace('/tornei/online');
else {
  openSocial(load);
  setInterval(() => { if (!document.hidden) load().catch((error: unknown) => { console.error(error); }); }, POLLING);
}
