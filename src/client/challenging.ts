import { oneHandDaily } from '../game/kin.ts';
import { token } from '../game/random.ts';
import { smallest } from '../game/seating.ts';
import type { Ranking, Today } from '../ranking.ts';
import type { AnyView } from '../views.ts';
import { body } from './account.ts';
import { framed } from './device.ts';
import { element, show } from './dom.ts';
import { startTable } from './entering.ts';
import { apiPath, openTable, tableCode } from './link.ts';
import { savedChallenge, saveChallenge, savedGrant, savedSeat } from './memory.ts';
import { ownName } from './naming.ts';
import { page } from './page.ts';
import { romeDay } from './today.ts';
import { savePlan } from './plan.ts';
import { placed, wireSignature } from './ranking.ts';
import { type Challenge, todayOf } from './shapes.ts';
import { friendAwaitedHere } from './social/awaited.ts';
import { type Standings, wireStandings } from './standings.ts';
import { changed, shownTable, store } from './store.ts';
import { tell } from './visits.ts';

const FRESH = 60_000;

let today: Today | null = null;
let shown = 0;

function current(): Challenge | null {
  const kept = savedChallenge(page().game);
  return kept !== null && kept.day === today?.day && (kept.finish !== null || savedSeat(kept.code) !== null) ? kept : null;
}

function crowd(players: number): string {
  if (players === 0) return 'oggi non l’ha ancora finita nessuno';
  return players === 1 ? 'oggi l’ha finita una persona' : `oggi l’hanno finita in ${String(players)}`;
}

function render(known: Today): void {
  const kept = current();
  const finish = kept?.finish ?? null;
  const { players } = known;
  const place = finish === null ? null : known.place;
  element('daily-score', HTMLParagraphElement).textContent = finish === null ? '' : `${String(finish.own)} a ${String(finish.other)}`;
  element('daily-place', HTMLParagraphElement).textContent = place === null ? '' : placed(place, players);
  show('daily-score', finish !== null);
  show('daily-place', place !== null);
  const button = element('challenge', HTMLButtonElement);
  button.textContent = finish !== null ? 'classifica' : kept === null ? 'gioca' : 'riprendi';
  element('daily-note', HTMLParagraphElement).textContent = finish === null ? [...oneHandDaily(page().game, known.day) ? ['una mano sola'] : [], crowd(players)].join(' · ') : 'domani carte nuove';
  element('daily', HTMLElement).classList.remove('loading');
}

async function ask(query: string): Promise<Today> {
  return todayOf(await body(await fetch(`${apiPath(page().game, 'daily')}${query}`)));
}

async function refresh(): Promise<void> {
  shown = Date.now();
  const kept = savedChallenge(page().game);
  const finish = kept?.finish ?? null;
  today = await ask(finish === null ? '' : `?margin=${String(finish.margin)}`);
  render(today);
}

async function challenge(showStandings: Standings): Promise<void> {
  const button = element('challenge', HTMLButtonElement);
  const offered = button.textContent;
  await refresh();
  if (today === null) throw new Error('the challenge of today is not known yet');
  if (button.textContent !== offered) return;
  const kept = current();
  if (kept !== null && kept.finish !== null) {
    await showStandings(kept.code);
    return;
  }
  if (kept !== null) {
    openTable(page().game, kept.code);
    return;
  }
  const code = token();
  tell('opened', `daily ${String(smallest(page().game))}`);
  savePlan(code, { name: ownName(), daily: true });
  startTable(code);
}

export function atChallenge(code: string): boolean {
  const kept = savedChallenge(page().game);
  return kept?.code === code && (kept.finish !== null || kept.day === romeDay());
}

function remember(challenge: Challenge): void {
  const kept = savedChallenge(page().game);
  if (savedSeat(challenge.code) !== null && (kept === null || kept.day <= challenge.day)) saveChallenge(page().game, challenge);
}

export function begun(code: string, { daily, you }: AnyView): void {
  if (daily !== null && you !== null && savedChallenge(page().game)?.code !== code) remember({ day: daily, code, finish: null });
}

export function ranked(code: string, ranking: Ranking): void {
  const { day, own, other, margin } = ranking;
  remember({ day, code, finish: { own, other, margin } });
  store.ranking = ranking;
  changed();
}

export function challengeOver(): boolean {
  return store.view !== null && store.view.daily !== null && shownTable()?.phase === 'over';
}

export function playAgain(): void {
  const code = token();
  const size = smallest(page().game);
  savePlan(code, { name: ownName(), size, quick: false, bots: size - 1, level: 'easy' });
  openTable(page().game, code);
}

export function wireChallenge(): void {
  wireSignature();
  if (tableCode() !== null || framed()) return;
  const showStandings = wireStandings(ranked);
  const button = element('challenge', HTMLButtonElement);
  button.addEventListener('click', () => {
    button.disabled = true;
    challenge(showStandings).catch((error: unknown) => {
      console.error(error);
      element('daily-note', HTMLParagraphElement).textContent = 'non riesce, riprova';
    }).finally(() => { button.disabled = false; });
  });
  const look = async (): Promise<void> => {
    await refresh();
    const kept = current();
    if (kept !== null && kept.finish !== null && friendAwaitedHere() !== null && savedGrant() !== null) await showStandings(kept.code);
  };
  const glance = (): void => { look().catch((error: unknown) => { console.error(error); }); };
  glance();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - shown > FRESH) glance(); });
}
