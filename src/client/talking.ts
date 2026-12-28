import { entry } from '../game/errors.ts';
import { PHRASES, type Talk, TEXT_RULE, validText } from '../talk.ts';
import type { AnyView } from '../views.ts';
import { askInBubble, hideQuestion, showBubble } from './bubbles.ts';
import { send } from './channel.ts';
import { agreeing, among, type Consent, hearing, type Reaction, refusing, SILENT } from './chatting.ts';
import { element, make, show } from './dom.ts';
import { tableCode } from './link.ts';
import { fold, foldable } from './panel.ts';
import { sound } from './sounds.ts';
import { store } from './store.ts';

const SHOWN = 5000;
const PER_LETTER = 60;
const ANSWERING = 20_000;

type Choice = 'chatting' | 'muted' | 'refused';

let consent: Consent = SILENT;

function keyOf(choice: Choice): string {
  const code = tableCode();
  if (code === null) throw new Error('there is no table to chat at');
  return `scala40-${choice}-${code}`;
}

function kept(choice: Choice): boolean {
  return sessionStorage.getItem(keyOf(choice)) !== null;
}

function keep(choice: Choice, chosen: boolean): void {
  if (chosen) sessionStorage.setItem(keyOf(choice), 'yes');
  else sessionStorage.removeItem(keyOf(choice));
}

function say(talk: Talk): boolean {
  return send({ type: 'talk', talk });
}

function people(view: AnyView): number[] {
  return view.seats.flatMap((seat, index) => seat.bot || index === view.you ? [] : [index]);
}

function namesOf(view: AnyView): string[] {
  return people(view).map(index => entry(view.seats, index, 'seat').name);
}

function own(): number {
  const you = store.view?.you ?? null;
  if (you === null) throw new Error('only seated players talk');
  return you;
}

function speak(seat: number, text: string): void {
  showBubble(seat, text, SHOWN + text.length * PER_LETTER);
}

function settle(next: Consent): void {
  consent = next;
  keep('chatting', consent.mine);
  sessionStorage.setItem(keyOf('refused'), JSON.stringify(consent.refused));
  renderTalk();
}

function agree(): void {
  const asking = consent.asking.length === 0;
  settle(agreeing(consent));
  say({ kind: 'open', asking });
  if (consent.theirs.length > 0) fold('chat', 'talk', true);
}

function refuse(): void {
  settle(refusing(consent));
  say({ kind: 'close' });
}

function choice(label: string, seat: number, act: () => void): HTMLButtonElement {
  const button = make('button', '', label);
  button.type = 'button';
  button.addEventListener('click', event => {
    event.stopPropagation();
    hideQuestion(seat);
    act();
  });
  return button;
}

function propose(seat: number): void {
  askInBubble(seat, ['chiacchieriamo?', choice('sì', seat, agree), choice('no', seat, refuse)], ANSWERING);
}

function react(seat: number, talk: Talk, reaction: Reaction): boolean {
  if (talk.kind === 'phrase') speak(seat, entry(PHRASES, talk.phrase, 'phrase'));
  if (reaction === 'ask') propose(seat);
  else if (reaction === 'ready') speak(seat, 'ora potete scrivere');
  else if (reaction === 'declined') speak(seat, 'preferisce solo giocare');
  else if (reaction === 'withdrawn') hideQuestion(seat);
  else if (reaction === 'closed') speak(seat, 'ha chiuso la chat');
  else if (reaction === 'text' && talk.kind === 'text') speak(seat, talk.text);
  return (reaction !== null && reaction !== 'withdrawn') || talk.kind === 'phrase';
}

export function heard(seat: number, talk: Talk): void {
  const { view } = store;
  if (view === null || view.you === null) return;
  const names = namesOf(view);
  const { consent: next, reaction, answer } = hearing(among(consent, names), entry(view.seats, seat, 'seat').name, talk, names);
  settle(next);
  if (answer !== null) say(answer);
  if (view.table !== null && !kept('muted') && react(seat, talk, reaction)) sound(['word'], 0);
}

export function greetTable(): void {
  const mine = kept('chatting');
  const refused = sessionStorage.getItem(keyOf('refused'));
  consent = { ...consent, mine, theirs: [], refused: refused === null ? consent.refused : JSON.parse(refused) as string[] };
  say(mine ? { kind: 'open', asking: true } : { kind: 'back' });
}

function status(): string {
  if (!consent.mine) return consent.asking.length > 0 ? 'vogliono chiacchierare con te' : '';
  return consent.theirs.length === 0 ? 'aspetto un sì…' : '';
}

export function renderTalk(): void {
  const { view } = store;
  const possible = view !== null && view.you !== null && view.table !== null && people(view).length > 0;
  if (!possible) fold('chat', 'talk', false);
  show('chat', possible);
  if (!possible) return;
  consent = among(consent, namesOf(view));
  const muted = kept('muted');
  const asked = consent.asking.length > 0;
  const writing = consent.mine && consent.theirs.length > 0;
  show('phrases', !muted);
  show('write', writing && !muted);
  show('agree', !consent.mine && !muted);
  show('hush', (consent.mine || asked) && !muted);
  element('hush', HTMLButtonElement).textContent = consent.mine ? 'chiudi la chat' : 'no, grazie';
  element('chat', HTMLButtonElement).classList.toggle('asked', asked && !muted);
  element('talk-note', HTMLParagraphElement).textContent = muted ? 'non vedi i messaggi degli altri' : status();
  element('mute', HTMLButtonElement).textContent = muted ? 'riattiva' : 'silenzia';
}

function write(): void {
  const input = element('text', HTMLInputElement);
  const text = input.value.trim();
  if (text === '') return;
  input.setCustomValidity(validText(text) ? '' : TEXT_RULE);
  if (!input.reportValidity()) return;
  if (!say({ kind: 'text', text })) return;
  speak(own(), text);
  input.value = '';
}

function phrase(text: string, index: number): HTMLButtonElement {
  const button = make('button', '', text);
  button.type = 'button';
  button.addEventListener('click', () => {
    if (say({ kind: 'phrase', phrase: index })) speak(own(), text);
    fold('chat', 'talk', false);
  });
  return button;
}

export function wireTalk(): void {
  element('phrases', HTMLElement).append(...PHRASES.map(phrase));
  foldable('chat', 'talk');
  element('agree', HTMLButtonElement).addEventListener('click', agree);
  element('hush', HTMLButtonElement).addEventListener('click', refuse);
  element('mute', HTMLButtonElement).addEventListener('click', () => {
    keep('muted', !kept('muted'));
    if (kept('muted')) element('bubbles', HTMLElement).replaceChildren();
    renderTalk();
  });
  element('text', HTMLInputElement).addEventListener('input', ({ target }) => { if (target instanceof HTMLInputElement) target.setCustomValidity(''); });
  element('write', HTMLFormElement).addEventListener('submit', event => {
    event.preventDefault();
    write();
  });
}
