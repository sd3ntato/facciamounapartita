import { entry, present } from '../../game/errors.ts';
import { sameness, named } from '../../review/naming.ts';
import type { Answer, Choice, Course, Errand, Named, Position, Shot, Theme } from '../../review/report.ts';
import type { Command } from '../../protocol.ts';
import type { AnyView, SeatView } from '../../views.ts';
import { divert } from '../channel.ts';
import { framed } from '../device.ts';
import { element, make, show } from '../dom.ts';
import { savedName } from '../memory.ts';
import { page, type Situation, studiedGame } from '../page.ts';
import { rejected } from '../receive.ts';
import { hideGesture, showGesture } from './demonstrating.ts';
import { lock, panel, placeTable } from './placing.ts';
import { gradeText, moveText } from './telling.ts';
import { tell } from '../visits.ts';
import { worded } from '../wording.ts';

type Result = 'right' | 'wrong';

interface Training {
  readonly worker: Worker;
  readonly course: Course;
  readonly results: Map<number, Result>;
  at: number;
  state: unknown;
  tried: Command | null;
}

const RESTING = 900;
const PACE = 1500;
const SHORTEST = 150;
const PREPARING: readonly string[] = ['stage', 'undo'];
const LAYING: readonly string[] = ['lay', 'attach', 'swap'];

let training: Training | null = null;
let timer = 0;
let turn = 0;
let awaited: readonly number[] = [];

function seat(name: string, bot: boolean): SeatView {
  return { name, online: true, bot, covered: false, profile: null };
}

function viewOf({ table }: Position): AnyView {
  const bots = page().look(table).places.length - 1;
  const seats = [seat(savedName() ?? 'Ospite', false), ...Array.from({ length: bots }, (_, index) => seat(index === 0 ? 'Bot' : `Bot ${String(index + 1)}`, true))];
  return { you: 0, size: seats.length as AnyView['size'], quick: false, daily: null, cup: null, past: null, seats, table };
}

function now({ course, at }: Training): Position {
  return entry(course.positions, at, 'exercise');
}

function bestOf({ choices }: Position): Choice {
  return present(choices.find(({ grade }) => grade === 'best'), 'the exercise has no best move');
}

function themeOf({ course }: Training, { theme }: Position): Theme {
  return present(course.themes.find(({ id }) => id === theme), 'the exercise has no theme');
}

function naming(id: number): string {
  return page().picture(id).alt;
}

function situationOf(position: Position): Situation {
  return present(page().situation, 'the exercises have no context')(viewOf(position), position.table);
}

function playsFromHand({ choices, table }: Position): boolean {
  return choices.some(({ move }) => move.cards.some(id => table.hand?.includes(id) === true));
}

function dots({ course, at, results }: Training): HTMLElement[] {
  const { theme } = entry(course.positions, at, 'exercise');
  return course.positions.flatMap((position, index) => (position.theme === theme ? [make('i', `${results.get(index) ?? ''}${index === at ? ' now' : ''}`.trim(), '')] : []));
}

function following({ course, at }: Training): number {
  const { length } = course.positions;
  const order = Array.from({ length }, (_, step) => (at + 1 + step) % length);
  const { theme } = entry(course.positions, at, 'exercise');
  return framed() ? entry(order.filter(index => entry(course.positions, index, 'exercise').theme === theme), 0, 'exercise') : entry(order, 0, 'exercise');
}

function write(id: string, text: string): void {
  element(id, HTMLElement).textContent = text;
}

function reserve(): void {
  const { style } = document.body;
  style.removeProperty('--reserved');
  style.setProperty('--reserved', `${String(Math.max(SHORTEST, element('lesson-panel', HTMLElement).offsetHeight))}px`);
}

function pose(at: number): void {
  if (training === null) return;
  clearTimeout(timer);
  turn += 1;
  training.at = at;
  const position = now(training);
  training.state = position.game;
  training.tried = null;
  const { title, text } = themeOf(training, position);
  write('lesson-title', title);
  write('lesson-text', text);
  for (const id of ['lesson-grade', 'lesson-better']) write(id, '');
  const { asked, context } = situationOf(position);
  write('lesson-situation', context);
  write('lesson-move', `tocca a te: ${asked}`);
  element('hand', HTMLElement).classList.toggle('idle', !playsFromHand(position));
  write('lesson-next', 'salta');
  show('lesson-again', false);
  show('lesson-show', false);
  element('lesson-dots', HTMLElement).replaceChildren(...dots(training));
  lock(false);
  if (framed()) reserve();
  placeTable(viewOf(position), position.table, false);
  showGesture(position.choices);
}

function ask(errand: Errand): void {
  if (training === null) return;
  awaited = [...awaited, turn];
  training.worker.postMessage(errand);
}

function prepares({ type }: Command, { choices }: Position): boolean {
  return PREPARING.includes(type) || (LAYING.includes(type) && choices.every(({ move }) => move.type !== type));
}

function refuse(reason: string): void {
  rejected({ text: reason, lasting: false });
  element('lesson-grade', HTMLElement).className = 'grade inaccurate';
  write('lesson-grade', reason);
}

function attempt(command: Command): void {
  if (training === null) return;
  training.tried = command;
  ask({ type: 'attempt', trial: { game: studiedGame(), state: training.state, play: command } });
}

function judge(current: Training, move: Named): void {
  const position = now(current);
  const best = bestOf(position);
  const finished = move.type === 'done';
  const choice = finished ? best : position.choices.find(other => sameness(other.move) === sameness(move));
  const right = choice?.grade === 'best' || choice?.grade === 'good';
  if (!current.results.has(current.at)) {
    current.results.set(current.at, right ? 'right' : 'wrong');
    tell('opened', `esercizio ${right ? 'giusto' : 'sbagliato'}`);
  }
  const text = element('lesson-move', HTMLElement);
  text.replaceChildren(make('b', '', 'tu'), ` ${moveText(move, 'you', naming, page().game, position.table)}`);
  const grade = element('lesson-grade', HTMLElement);
  grade.className = `grade ${choice?.grade ?? 'inaccurate'}`;
  grade.textContent = finished ? 'trovata!' : choice === undefined ? 'si può fare, ma c’è di meglio' : gradeText(choice, page().game);
  write('lesson-better', choice?.grade === 'best' ? '' : `${right ? 'anche' : 'meglio'} ${moveText(best.move, 'plain', naming, page().game, position.table)}`);
  write('lesson-text', '');
  write('lesson-situation', '');
  write('lesson-next', 'prossimo');
  show('lesson-again', !right);
  show('lesson-show', true);
  element('lesson-dots', HTMLElement).replaceChildren(...dots(current));
}

function rest({ after, rested }: Shot, view: AnyView, then: () => void): void {
  const still = JSON.stringify(after) === JSON.stringify(rested);
  timer = window.setTimeout(() => {
    if (!still) placeTable(view, rested, true);
    then();
  }, still ? 0 : RESTING);
}

function perform(line: readonly Shot[], view: AnyView): void {
  const [shot, ...others] = line;
  if (shot === undefined) return;
  const name = shot.seat === view.you ? 'tu' : entry(view.seats, shot.seat, 'seat').name;
  element('lesson-move', HTMLElement).replaceChildren(make('b', '', name), ` ${moveText(shot.move, shot.seat === view.you ? 'you' : 'they', naming, page().game, shot.before)}`);
  placeTable(view, shot.after, true);
  rest(shot, view, () => { timer = window.setTimeout(() => { perform(others, view); }, PACE); });
}

function isStale(): boolean {
  const [asked, ...others] = awaited;
  awaited = others;
  return asked !== turn;
}

function heard(answer: Answer): void {
  if (isStale() || training === null) return;
  const view = viewOf(now(training));
  if (answer.type === 'refused') {
    refuse(worded(answer.reason));
    return;
  }
  if (answer.type === 'shown') {
    for (const id of ['lesson-grade', 'lesson-better']) write(id, '');
    placeTable(view, now(training).table, false);
    timer = window.setTimeout(() => { perform(answer.line, view); }, PACE / 2);
    return;
  }
  const { tried } = training;
  training.state = answer.state;
  placeTable(view, answer.shot.after, true);
  write('lesson-grade', '');
  if (tried === null || prepares(tried, now(training))) return;
  lock(true);
  judge(training, named(tried));
  rest(answer.shot, view, () => undefined);
}

function leave(): void {
  hideGesture();
  location.hash = '';
}

export function startLessons(theme: string): void {
  const { game } = page();
  const begin = async (): Promise<void> => {
    const response = await fetch(`/esercizi/${game}.json`);
    if (!response.ok) throw new Error(`the exercises answered ${String(response.status)}`);
    const course = await response.json() as Course;
    const worker = new Worker('/review.js', { type: 'module' });
    worker.addEventListener('message', ({ data }: MessageEvent<Answer>) => { heard(data); });
    worker.addEventListener('error', event => {
      isStale();
      reportError(event.error ?? new Error(event.message)); });
    training = { worker, course, results: new Map(), at: 0, state: null, tried: null };
    divert(attempt);
    panel('lesson-panel', true);
    element('lesson-next', HTMLButtonElement).addEventListener('click', () => { if (training !== null) pose(following(training)); });
    element('lesson-again', HTMLButtonElement).addEventListener('click', () => { if (training !== null) pose(training.at); });
    element('lesson-show', HTMLButtonElement).addEventListener('click', () => {
      if (training === null) return;
      clearTimeout(timer);
      turn += 1;
      const position = now(training);
      ask({ type: 'show', request: { game: studiedGame(), state: position.game, best: bestOf(position).move } });
    });
    element('end-lesson', HTMLButtonElement).addEventListener('click', leave);
    pose(Math.max(0, course.positions.findIndex(position => position.theme === theme)));
  };
  begin().catch((error: unknown) => {
    reportError(error);
    leave();
  });
}
