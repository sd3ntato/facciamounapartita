import { NAME_RULE, validName } from '../../game/naming.ts';
import { token } from '../../game/random.ts';
import type { Placed, Ranking, Today } from '../../ranking.ts';
import type { SolitaireName } from '../../solitaire/puzzle.ts';
import { element, make, show } from '../dom.ts';
import { savedName, saveName } from '../memory.ts';
import { todayOf } from '../shapes.ts';
import { romeDay } from '../today.ts';
import { read, reason, Rejection, write } from '../social/asking.ts';
import { me } from '../social/me.ts';
import { dailyOf } from '../social/shapes.ts';
import { tell } from '../visits.ts';
import { whoOf } from '../who.ts';

const OFFER = 'gioca';
const SERVER = 500;
const BUSY = 429;
const BACK = 'torna alla tua partita';

interface Kept {
  readonly day: string;
  readonly id: string;
  readonly margin: number | null;
  readonly unsent: string | null;
}

interface Watch {
  readonly won: (day: string, moves: string) => void;
  readonly look: () => void;
}

function keyOf(slot: SolitaireName): string {
  return `${slot}-kept`;
}

function storedOf(slot: SolitaireName): Kept | null {
  const text = localStorage.getItem(keyOf(slot));
  const value: unknown = text === null ? null : JSON.parse(text);
  if (typeof value === 'object' && value !== null && 'day' in value && typeof value.day === 'string' && 'id' in value && typeof value.id === 'string' && 'margin' in value && (value.margin === null || typeof value.margin === 'number')) return { day: value.day, id: value.id, margin: value.margin, unsent: 'unsent' in value && typeof value.unsent === 'string' ? value.unsent : null };
  return null;
}

function keptOf(slot: SolitaireName, day: string): Kept {
  const stored = storedOf(slot);
  return stored?.day === day ? stored : { day, id: token(), margin: null, unsent: null };
}

function keep(slot: SolitaireName, kept: Kept): void {
  localStorage.setItem(keyOf(slot), JSON.stringify(kept));
}

function rowOf(one: Placed): HTMLLIElement {
  const line = make('li', one.yours ? 'yours' : '', '');
  line.append(make('span', '', String(one.place)), whoOf(one, one.yours), make('b', '', `${String(one.own)} mosse`));
  return line;
}

function crowd({ players, place }: Today): string {
  if (place !== null) return players === 1 ? 'per ora sei l’unico · domani carte nuove' : `sei ${String(place)}° su ${String(players)} · domani carte nuove`;
  if (players === 0) return 'uguale per tutti, oggi non l’ha ancora vinto nessuno';
  return `uguale per tutti, oggi l’${players === 1 ? 'ha vinto una persona' : `hanno vinto in ${String(players)}`}`;
}

export function wireDaily(slot: () => SolitaireName, turnTo: (day: string | null) => void): Watch {
  const button = element('challenge', HTMLButtonElement);
  const note = element('daily-note', HTMLParagraphElement);
  const field = element('signing', HTMLInputElement);
  let playing = false;
  let today: Today | null = null;

  const failed = (error: unknown): void => { note.textContent = reason(error); };
  const render = (): void => {
    button.textContent = playing ? BACK : OFFER;
    if (today !== null) note.textContent = crowd(today);
  };
  const rank = (ranking: Ranking): void => {
    today = { day: ranking.day, players: ranking.players, place: ranking.place };
    element('best', HTMLOListElement).replaceChildren(...ranking.best.map(rowOf));
    show('best', ranking.best.length > 0);
    show('signature', ranking.name === null && (me()?.profile ?? null) === null);
    render();
  };
  const forget = (): void => {
    show('best', false);
    show('signature', false);
  };
  const resend = (): void => {
    const kept = storedOf(slot());
    if (kept === null || kept.unsent === null) return;
    solve(kept.day, kept.unsent).catch(kept.day === today?.day ? failed : reportError);
  };
  const refresh = async (): Promise<void> => {
    const name = slot();
    forget();
    const asked = await read('solitary', { name }, todayOf);
    const { id, margin } = keptOf(name, asked.day);
    const ranking = margin === null ? null : await write('placed', { name, id }, dailyOf);
    if (name !== slot()) return;
    if (ranking === null) {
      today = asked;
      render();
    } else rank(ranking);
    resend();
  };
  const look = (): void => { refresh().catch(failed); };
  const turn = (): void => {
    if (today === null) throw new Error('nobody can play an unknown day');
    playing = !playing;
    if (playing) tell('opened', `daily ${slot()}`);
    render();
    turnTo(playing ? today.day : null);
  };
  const solve = async (day: string, moves: string): Promise<void> => {
    const name = slot();
    const kept = keptOf(name, day);
    keep(name, { ...kept, unsent: moves });
    const ranking = await write('solved', { name, day, id: kept.id, moves }, dailyOf).catch((error: unknown) => {
      if (error instanceof Rejection && error.status < SERVER && error.status !== BUSY) keep(name, { ...kept, unsent: null });
      throw error;
    });
    keep(name, { ...kept, margin: ranking.margin, unsent: null });
    if (name === slot() && day === today?.day) rank(ranking);
  };
  const sign = async (as: string): Promise<void> => {
    if (today === null) throw new Error('nobody can sign before winning');
    const name = slot();
    rank(await write('sign-solved', { name, id: keptOf(name, today.day).id, as }, dailyOf));
    saveName(as);
  };

  field.value = savedName() ?? '';
  field.addEventListener('input', () => { field.setCustomValidity(''); });
  element('signature', HTMLFormElement).addEventListener('submit', event => {
    event.preventDefault();
    const as = field.value.trim();
    field.setCustomValidity(validName(as) ? '' : NAME_RULE);
    if (field.reportValidity()) sign(as).catch(failed);
  });
  button.addEventListener('click', () => {
    if (playing || today?.day === romeDay()) turn();
    else refresh().then(turn).catch(failed);
  });
  addEventListener('online', resend);
  look();
  return { won: (day, moves) => { solve(day, moves).catch(failed); }, look };
}
