import { atGame, TITLES } from '../game/kin.ts';
import { token } from '../game/random.ts';
import type { Size } from '../game/room.ts';
import type { GameName } from '../game/rules.ts';
import { attentive, wireAttention } from './attention.ts';
import { element, make, show } from './dom.ts';
import { enterTable } from './entering.ts';
import { openTable, tableCode } from './link.ts';
import { listed } from './listing.ts';
import { forgetSeeking, savedName, savedSeeking, saveSeeking, saveSought, soughtGame } from './memory.ts';
import { still } from './motion.ts';
import { offset } from './offset.ts';
import { page } from './page.ts';
import { savePlan } from './plan.ts';
import { acceptOffer, described, type News, type Quest, search, searching, stopSearching, wanting } from './searching.ts';
import { sound } from './sounds.ts';
import { proposed, showSwap, stopWatching, watchKin, wireSwapping } from './swapping.ts';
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
let quest: Quest | null = null;
let latest: News = { type: 'waiting' };

function practice(text: string): void {
  element('practice', HTMLParagraphElement).textContent = text;
}

function giveUp(): void {
  const code = tableCode();
  if (code !== null) forgetSeeking(code);
  clearTimeout(patience);
  clearTimeout(counting);
  stopSearching();
  stopWatching();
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

function render(news: News, game: GameName): void {
  clearTimeout(counting);
  latest = news;
  const offered = news.type === 'offered';
  const failed = news.type === 'error';
  const text = described(news, game);
  element('seek', HTMLElement).classList.toggle('offered', offered);
  const kin = news.type === 'waiting' ? proposed() : null;
  const choosing = kin !== null;
  show('spinner', !failed);
  say(kin === null ? text : `c’è qualcuno ${atGame(TITLES[kin])}`);
  showSwap(game, choosing);
  show('unseek', !choosing);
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

function seekPlaying(asked: Quest): void {
  quest = asked;
  search(asked, news => { render(news, asked.game); });
}

function refresh(): void {
  if (quest !== null && latest.type === 'waiting') render(latest, quest.game);
}

function seekAround(asked: Quest): void {
  seekPlaying(asked);
  watchKin(asked, refresh);
}

function swapTo(game: GameName): void {
  const code = tableCode();
  if (quest === null || code === null) throw new Error('nobody is looking for a game to swap');
  saveSought(code, game);
  stopSearching();
  render({ type: 'waiting' }, game);
  seekAround({ ...quest, game });
}

function leaveNothingBehind({ persisted }: PageTransitionEvent): void {
  if (persisted && !searching()) show('seek', false);
}

function practise(game: GameName, name: string, size: Size): void {
  const code = token();
  savePlan(code, { name, size, quick: true, bots: size - 1, level: 'easy' });
  saveSeeking(code, size);
  stopSearching();
  if (game !== page().game) {
    saveSought(code, game);
    openTable(game, code);
    return;
  }
  history.pushState(null, '', `#${code}`);
  rise();
  enterTable(code);
  seekAround({ game, name, size, playing: true });
}

export function lookFor(game: GameName, name: string, size: Size): void {
  tell('seeking', 'start');
  render({ type: 'waiting' }, game);
  search({ game, name, size, playing: false }, news => {
    clearTimeout(patience);
    practice('');
    render(news, game);
    if (news.type !== 'waiting') return;
    patience = setTimeout(() => {
      practice(PRACTICE);
      patience = setTimeout(() => { practise(game, name, size); }, READING);
    }, PATIENCE);
  });
}

export function keepSeeking(code: string): void {
  const size = savedSeeking(code);
  if (size === null) return;
  const name = savedName();
  if (name === null) throw new Error('a player without a name is looking for a game');
  const game = soughtGame(code);
  element('seek', HTMLElement).classList.add('docked');
  render({ type: 'waiting' }, game);
  tell('seeking', 'start');
  seekAround({ game, name, size, playing: true });
}

export function wireSeeking(): void {
  wireAttention();
  wireSwapping(swapTo, refresh);
  addEventListener('pageshow', leaveNothingBehind);
  element('accept', HTMLButtonElement).addEventListener('click', acceptOffer);
  element('unseek', HTMLButtonElement).addEventListener('click', stopSeeking);
}
