import { NAME_RULE, validName } from '../../game/naming.ts';
import { token } from '../../game/random.ts';
import type { Placed, Ranking, Today } from '../../ranking.ts';
import type { SolitaireName } from '../../solitaire/puzzle.ts';
import { element, make, show } from '../dom.ts';
import { savedName, saveName } from '../memory.ts';
import { todayOf } from '../shapes.ts';
import { read, reason, Rejection, write } from '../social/asking.ts';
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

function keptOf(slot: SolitaireName, day: string): Kept {
  const text = localStorage.getItem(keyOf(slot));
  const value: unknown = text === null ? null : JSON.parse(text);
  if (typeof value === 'object' && value !== null && 'day' in value && value.day === day && 'id' in value && typeof value.id === 'string' && 'margin' in value && (value.margin === null || typeof value.margin === 'number')) return { day, id: value.id, margin: value.margin, unsent: 'unsent' in value && typeof value.unsent === 'string' ? value.unsent : null };
  return { day, id: token(), margin: null, unsent: null };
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
    show('signature', ranking.name === null);
    render();
  };
  const forget = (): void => {
    show('best', false);
    show('signature', false);
  };
  const ask = async (): Promise<Today> => {
    const name = slot();
    const asked = await read('solitary', { name }, todayOf);
    const { margin } = keptOf(name, asked.day);
    return margin === null ? asked : read('solitary', { name, margin: String(margin) }, todayOf);
  };
  const resend = (): void => {
    if (today === null) return;
    const { unsent } = keptOf(slot(), today.day);
    if (unsent !== null) solve(today.day, unsent).catch(failed);
  };
  const look = (): void => {
    forget();
    ask().then(found => {
      today = found;
      render();
      resend();
    }).catch(failed);
  };
  const solve = async (day: string, moves: string): Promise<void> => {
    const name = slot();
    const kept = keptOf(name, day);
    keep(name, { ...kept, unsent: moves });
    const ranking = await write('solved', { name, day, id: kept.id, moves }, dailyOf).catch((error: unknown) => {
      if (error instanceof Rejection && error.status < SERVER && error.status !== BUSY) keep(name, kept);
      throw error;
    });
    keep(name, { ...kept, margin: ranking.margin, unsent: null });
    if (name === slot()) rank(ranking);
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
    if (today === null) {
      look();
      return;
    }
    playing = !playing;
    if (playing) tell('opened', `daily ${slot()}`);
    turnTo(playing ? today.day : null);
    render();
  });
  addEventListener('online', resend);
  look();
  return { won: (day, moves) => { solve(day, moves).catch(failed); }, look };
}
