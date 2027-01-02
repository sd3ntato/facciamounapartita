import { entry } from '../../game/errors.ts';
import { bluffed, studied } from '../../game/kin.ts';
import type { Recording } from '../../game/recording.ts';
import type { Errand, Report, Shot, Verdict } from '../../review/report.ts';
import type { AnyTable, AnyView } from '../../views.ts';
import { onlyBots } from '../alone.ts';
import { send } from '../channel.ts';
import { breakContinuity } from '../continuity.ts';
import { element, make, show } from '../dom.ts';
import { page, studiedGame } from '../page.ts';
import { changed, onChange, store } from '../store.ts';
import { panel, placeTable } from './placing.ts';
import { drawCurve } from './curve.ts';
import { gradeText, moveText } from './telling.ts';

interface Session {
  readonly worker: Worker;
  readonly view: AnyView;
  readonly chances: Map<number, number>;
  readonly verdicts: Map<number, Verdict>;
  latest: AnyView;
  shots: readonly Shot[];
  deals: readonly number[];
  at: number;
  aside: { readonly line: readonly Shot[]; readonly step: number } | null;
  expected: number;
  done: boolean;
}

const RESTING = 900;

let session: Session | null = null;
let settling = 0;

function wrong({ grade }: Verdict): boolean {
  return grade === 'inaccurate' || grade === 'mistake';
}

export function reviewable(view: AnyView): boolean {
  return view.table?.phase === 'over' && view.you !== null && view.daily === null && studied(page().game) && (!bluffed(page().game) || onlyBots(view));
}

function place(table: AnyTable, moving: boolean): void {
  if (session !== null) placeTable(session.view, table, moving);
}

function shotAt({ aside, shots, at }: Session): Shot | null {
  return aside === null ? shots[at] ?? null : aside.line[aside.step] ?? null;
}

function still(): void {
  clearTimeout(settling);
  settling = 0;
}

function settle(table: AnyTable, moving: boolean): void {
  settling = window.setTimeout(() => {
    settling = 0;
    place(table, moving);
  }, RESTING);
}

function lay(shot: Shot): void {
  still();
  place(shot.before, false);
}

function goTo(at: number): void {
  if (session === null) return;
  session.aside = null;
  session.at = at;
  lay(entry(session.shots, at, 'shot'));
}

function forward(): void {
  if (session === null) return;
  const shot = shotAt(session);
  if (shot === null) return;
  const { aside, shots, at } = session;
  const last = aside === null ? at + 1 >= shots.length : aside.step + 1 > aside.line.length;
  if (aside === null && last) {
    close();
    return;
  }
  if (aside === null) session.at = at + 1;
  else session.aside = { ...aside, step: aside.step + 1 };
  if (settling !== 0) lay(shot);
  place(shot.after, true);
  const dealt = aside === null && session.deals.includes(session.at);
  if (dealt) settle(entry(shots, at + 1, 'shot').before, false);
  else if (JSON.stringify(shot.after) !== JSON.stringify(shot.rested)) settle(shot.rested, true);
}

function backward(): void {
  if (session === null) return;
  const { aside } = session;
  if (aside === null) goTo(Math.max(0, session.at - 1));
  else if (aside.step === 0) goTo(session.at);
  else {
    session.aside = { ...aside, step: aside.step - 1 };
    lay(entry(aside.line, aside.step - 1, 'shot'));
  }
}

function nextWrong({ verdicts, at }: Session): number | null {
  const all = [...verdicts].filter(([, verdict]) => wrong(verdict)).map(([index]) => index).sort((one, other) => one - other);
  return all.find(index => index > at) ?? all.find(index => index !== at) ?? null;
}

function explore(): void {
  if (session === null) return;
  const line = session.verdicts.get(session.at)?.line ?? [];
  if (session.aside !== null) goTo(session.at);
  else if (line.length > 0) {
    session.aside = { line, step: 0 };
    lay(entry(line, 0, 'shot'));
    forward();
  }
}

function chanceNow({ chances, at }: Session): number | null {
  const known = [...chances.keys()].filter(index => index <= at);
  return known.length === 0 ? chances.get(Math.min(...chances.keys())) ?? null : chances.get(Math.max(...known)) ?? null;
}

function summary({ verdicts, expected, done }: Session): string {
  if (!done) return `guardo le tue mosse, ${String(verdicts.size)} su ${String(expected)}…`;
  const count = (grade: Verdict['grade']): number => [...verdicts.values()].filter(verdict => verdict.grade === grade).length;
  const [slips, errors] = [count('inaccurate'), count('mistake')];
  const unjudged = expected - verdicts.size;
  return [slips + errors === 0 ? 'nessun errore' : '', slips === 0 ? '' : slips === 1 ? 'una imprecisa' : `${String(slips)} imprecise`, errors === 0 ? '' : errors === 1 ? 'una sbagliata' : `${String(errors)} sbagliate`, unjudged === 0 ? '' : `${String(unjudged)} senza giudizio`].filter(part => part !== '').join(', ');
}

function mark(shot: Shot, verdict: Verdict | null): void {
  const game = element('game', HTMLElement);
  const better = verdict?.better ?? null;
  for (const card of game.querySelectorAll<HTMLElement>('.card[data-card]')) {
    const id = Number(card.dataset.card);
    card.classList.toggle('played', shot.move.cards.includes(id));
    card.classList.toggle('advised', better?.cards.includes(id) === true);
  }
  game.classList.toggle('to-stock', better?.type === 'draw');
  game.classList.toggle('to-pile', better?.type === 'take');
}

function tell(now: Session, shot: Shot): void {
  const naming = (id: number): string => page().picture(id).alt;
  const name = shot.seat === now.view.you ? 'tu' : entry(now.view.seats, shot.seat, 'seat').name;
  const move = element('reviewed-move', HTMLElement);
  move.replaceChildren(make('b', '', name), ` ${moveText(shot.move, shot.seat === now.view.you ? 'you' : 'they', naming, page().game, shot.before)}`);
  const grade = element('reviewed-grade', HTMLElement);
  element('reviewed-better', HTMLElement).before(...now.aside === null ? [move, grade] : [grade, move]);
  const verdict = now.aside === null ? now.verdicts.get(now.at) ?? null : null;
  grade.className = verdict?.grade ?? '';
  grade.textContent = now.aside !== null ? 'poteva continuare così:' : verdict === null ? '' : gradeText(verdict, page().game);
  element('reviewed-better', HTMLElement).textContent = verdict?.better === null || verdict === null ? '' : `meglio ${moveText(verdict.better, 'plain', naming, page().game, shot.before)}`;
  show('explore', now.aside !== null || (verdict?.line.length ?? 0) > 0);
  element('explore', HTMLButtonElement).textContent = now.aside === null ? 'e poi?' : 'torna alla partita';
  if (now.aside === null) mark(shot, verdict);
}

function render(): void {
  const offered = store.view !== null && reviewable(store.view);
  show('review', offered);
  show('turn', !offered);
  if (session === null) return;
  const { chances, verdicts, shots, deals, at } = session;
  const shot = shotAt(session);
  const chance = chanceNow(session);
  const bar = element('odds', HTMLElement);
  bar.classList.toggle('unknown', chance === null);
  bar.style.setProperty('--odds', String(chance ?? 0.5));
  element('odds-text', HTMLElement).textContent = chance === null ? '' : `${String(Math.round(chance * 100))}%`;
  element('summary', HTMLElement).textContent = summary(session);
  element('review-panel', HTMLElement).classList.toggle('judged', session.done);
  const hand = deals.filter(deal => deal <= at).length;
  element('step', HTMLElement).textContent = session.aside !== null ? '' : deals.length > 1 ? `mano ${String(hand)}, ${String(at + 1)} di ${String(shots.length)}` : `${String(at + 1)} di ${String(shots.length)}`;
  element('step-back', HTMLButtonElement).disabled = session.at === 0 && session.aside === null;
  element('step-on', HTMLButtonElement).disabled = session.shots.length === 0 || (session.aside !== null && shot === null);
  show('next-wrong', session.aside === null);
  element('next-wrong', HTMLButtonElement).disabled = nextWrong(session) === null;
  drawCurve({ chances, deals, marks: new Map([...verdicts].filter(([, verdict]) => wrong(verdict)).map(([index, { grade }]) => [index, grade])), length: shots.length, at }, goTo);
  if (shot !== null) tell(session, shot);
}

export function close(): void {
  if (session === null) return;
  const { latest, worker } = session;
  worker.terminate();
  still();
  session = null;
  panel('review-panel', false);
  breakContinuity();
  store.view = latest;
  changed();
}

export function heldBack(view: AnyView): boolean {
  if (session === null) return false;
  if (view.table === null || view.table.outcome === null) {
    close();
    return false;
  }
  session.latest = view;
  return true;
}

function hear(report: Report): void {
  if (session === null) return;
  if (report.type === 'shots') {
    session.shots = report.shots;
    session.deals = report.deals;
    session.expected = report.judged;
    if (report.shots.length > 0) goTo(0);
    return;
  }
  if (report.type === 'done') session.done = true;
  else {
    session.chances.set(report.index, report.chance);
    if (report.verdict !== null) session.verdicts.set(report.index, report.verdict);
  }
  render();
}

export function startReview(recordings: readonly Recording<unknown>[]): void {
  const { view } = store;
  if (view === null || view.you === null || session !== null) return;
  const worker = new Worker('/review.js', { type: 'module' });
  panel('review-panel', true);
  session = { worker, view, latest: view, chances: new Map(), verdicts: new Map(), shots: [], deals: [], at: 0, aside: null, expected: 0, done: false };
  worker.addEventListener('message', ({ data }: MessageEvent<Report>) => { hear(data); });
  worker.addEventListener('error', event => {
    reportError(event.error ?? new Error(event.message));
    close();
  });
  const errand: Errand = { type: 'review', assignment: { game: studiedGame(), recordings, you: view.you } };
  worker.postMessage(errand);
}

export function wireReview(): void {
  const press = (id: string, action: () => void): void => { element(id, HTMLButtonElement).addEventListener('click', action); };
  press('review', () => { send({ type: 'review' }); });
  press('step-back', backward);
  press('step-on', forward);
  press('explore', explore);
  press('end-review', close);
  press('next-wrong', () => {
    const at = session === null ? null : nextWrong(session);
    if (at !== null) goTo(at);
  });
  addEventListener('keydown', event => {
    if (session === null) return;
    if (event.key === 'ArrowRight') forward();
    else if (event.key === 'ArrowLeft') backward();
    else if (event.key === 'Escape') close();
    else return;
    event.preventDefault();
  });
  onChange(render);
}
