import { token } from '../game/random.ts';
import type { Size } from '../game/room.ts';
import { attentive, wireAttention } from './attention.ts';
import { element, make, show } from './dom.ts';
import { enterTable } from './entering.ts';
import { tableCode } from './link.ts';
import { listed } from './listing.ts';
import { forgetSeeking, savedName, savedSeeking, saveSeeking } from './memory.ts';
import { still } from './motion.ts';
import { offset } from './offset.ts';
import { savePlan } from './plan.ts';
import { acceptOffer, described, type News, search, stopSearching, wanting } from './searching.ts';
import { sound } from './sounds.ts';
import { callBack } from './title.ts';
import { tell } from './visits.ts';

const PATIENCE = 3500;
const READING = 3600;
const RISE = 1400;
const COUNTDOWN = 5;
const SECOND = 1000;
const POP = 300;
const PRACTICE = 'mentre aspetti, se vuoi puoi fare pratica giocando contro l’AI';

let patience: ReturnType<typeof setTimeout> | undefined;
let counting: ReturnType<typeof setTimeout> | undefined;

function practice(text: string): void {
  element('practice', HTMLParagraphElement).textContent = text;
}

function giveUp(): void {
  const code = tableCode();
  if (code !== null) forgetSeeking(code);
  clearTimeout(patience);
  clearTimeout(counting);
  stopSearching();
  tell('seeking', 'stop');
}

function stopSeeking(): void {
  giveUp();
  show('seek', false);
}

function say(...parts: (HTMLElement | string)[]): void {
  element('sought', HTMLParagraphElement).replaceChildren(...parts);
}

function ask(names: readonly string[]): void {
  say(make('span', 'who', listed(names)), make('span', '', wanting(names)));
  show('accept', true);
}

function count(names: readonly string[], left: number): void {
  if (!attentive()) {
    ask(names);
    return;
  }
  if (left === 0) {
    acceptOffer();
    return;
  }
  const number = make('span', 'count', String(left));
  say(make('span', '', names.length === 1 ? 'trovato' : 'trovati'), make('span', 'who', `${listed(names)}!`), make('span', '', 'si comincia tra'), number);
  if (!still()) number.animate([{ transform: 'scale(1.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: POP, easing: 'ease-out' });
  counting = setTimeout(() => { count(names, left - 1); }, SECOND);
}

function render(news: News): void {
  clearTimeout(counting);
  const offered = news.type === 'offered';
  const failed = news.type === 'error';
  const text = described(news);
  element('seek', HTMLElement).classList.toggle('offered', offered);
  show('spinner', !failed);
  say(text);
  element('unseek', HTMLButtonElement).textContent = offered ? 'resto qui' : failed ? 'chiudi' : 'smetti';
  show('accept', false);
  show('seek', true);
  if (news.type === 'dropped') stopSeeking();
  if (failed) giveUp();
  if (!offered) return;
  count(news.names, COUNTDOWN);
  tell('offered', String(news.names.length));
  sound(['found'], 0);
  callBack(text);
}

function rise(): void {
  const parts = [element('spinner', HTMLSpanElement), element('sought', HTMLParagraphElement)];
  const from = parts.map(part => part.getBoundingClientRect());
  element('seek', HTMLElement).classList.add('docked');
  if (still()) return;
  const timing = { duration: RISE, easing: 'ease-in-out' };
  parts.forEach((part, index) => {
    const start = from[index] === undefined ? null : offset(part, from[index]);
    if (start !== null) part.animate([{ transform: start }, { transform: 'none' }], timing);
  });
  for (const id of ['game', 'corner', 'unseek']) element(id, HTMLElement).animate([{ opacity: 0 }, { opacity: 1 }], { ...timing, duration: RISE * 2 });
}

function seekPlaying(name: string, size: Size): void {
  search({ name, size, playing: true }, render);
}

function practise(name: string, size: Size): void {
  const code = token();
  savePlan(code, { name, size, quick: true, bots: size - 1 });
  saveSeeking(code, size);
  stopSearching();
  history.pushState(null, '', `#${code}`);
  rise();
  enterTable(code);
  seekPlaying(name, size);
}

export function lookFor(name: string, size: Size): void {
  tell('seeking', 'start');
  render({ type: 'waiting' });
  search({ name, size, playing: false }, news => {
    clearTimeout(patience);
    practice('');
    render(news);
    if (news.type !== 'waiting') return;
    patience = setTimeout(() => {
      practice(PRACTICE);
      patience = setTimeout(() => { practise(name, size); }, READING);
    }, PATIENCE);
  });
}

export function keepSeeking(code: string): void {
  const size = savedSeeking(code);
  if (size === null) return;
  const name = savedName();
  if (name === null) throw new Error('a player without a name is looking for a game');
  element('seek', HTMLElement).classList.add('docked');
  render({ type: 'waiting' });
  tell('seeking', 'start');
  seekPlaying(name, size);
}

export function wireSeeking(): void {
  wireAttention();
  element('accept', HTMLButtonElement).addEventListener('click', acceptOffer);
  element('unseek', HTMLButtonElement).addEventListener('click', stopSeeking);
}
