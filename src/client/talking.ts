import { entry } from '../game/errors.ts';
import { PHRASES, type Talk, TEXT_RULE, validText } from '../talk.ts';
import type { AnyView } from '../views.ts';
import { hideBubble, showBubble } from './bubbles.ts';
import { send } from './channel.ts';
import { agreeing, type Consent, hearing, refusing, SILENT } from './chatting.ts';
import { dismissible } from './dismissing.ts';
import { element, make, show } from './dom.ts';
import { tableCode } from './link.ts';
import { sound } from './sounds.ts';
import { store } from './store.ts';

const SHOWN = 5000;
const PER_LETTER = 60;
const ANSWERING = 20_000;

let consent: Consent = SILENT;
let muted = false;
let panel = false;

function chattingKey(): string {
  const code = tableCode();
  if (code === null) throw new Error('there is no table to chat at');
  return `scala40-chatting-${code}`;
}

function say(talk: Talk): void {
  send({ type: 'talk', talk });
}

function people(view: AnyView): number[] {
  return view.seats.flatMap((seat, index) => seat.bot || index === view.you ? [] : [index]);
}

function own(): number {
  const you = store.view?.you ?? null;
  if (you === null) throw new Error('only seated players talk');
  return you;
}

function speak(seat: number, text: string): void {
  showBubble(seat, [text], SHOWN + text.length * PER_LETTER);
}

function open(shown: boolean): void {
  panel = shown;
  renderTalk();
}

function settle(next: Consent): void {
  consent = next;
  if (consent.mine) sessionStorage.setItem(chattingKey(), 'yes');
  else sessionStorage.removeItem(chattingKey());
  renderTalk();
}

function agree(): void {
  settle(agreeing(consent));
  say({ kind: 'open', asking: true });
  if (consent.theirs.length > 0) open(true);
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
    hideBubble(seat);
    act();
  });
  return button;
}

function propose(seat: number): void {
  showBubble(seat, ['chiacchieriamo?', choice('sì', seat, agree), choice('no', seat, refuse)], ANSWERING);
}

function react(seat: number, talk: Talk, name: string): boolean {
  const { consent: next, reaction, answer } = hearing(consent, name, talk);
  settle(next);
  if (answer !== null) say(answer);
  if (reaction === 'ask') propose(seat);
  else if (reaction === 'ready') speak(seat, 'ora potete scrivere');
  else if (reaction === 'declined') speak(seat, 'preferisce solo giocare');
  else if (reaction === 'closed') speak(seat, 'ha chiuso la chat');
  else if (reaction === 'text' && talk.kind === 'text') speak(seat, talk.text);
  return reaction !== null;
}

export function heard(seat: number, talk: Talk): void {
  const { view } = store;
  if (view === null || view.you === null || view.table === null || muted) return;
  const { name } = entry(view.seats, seat, 'seat');
  if (talk.kind === 'phrase') speak(seat, entry(PHRASES, talk.phrase, 'phrase'));
  else if (!react(seat, talk, name)) return;
  sound(['word'], 0);
}

export function greetTable(): void {
  if (sessionStorage.getItem(chattingKey()) === null) return;
  consent = { ...consent, mine: true };
  say({ kind: 'open', asking: true });
}

function status(): string {
  if (!consent.mine) return consent.asking.length > 0 ? 'vogliono chiacchierare con te' : '';
  return consent.theirs.length === 0 ? 'aspetto un sì…' : '';
}

export function renderTalk(): void {
  const { view } = store;
  const possible = view !== null && view.you !== null && view.table !== null && people(view).length > 0;
  if (!possible) panel = false;
  const writing = consent.mine && consent.theirs.length > 0;
  show('chat', possible);
  show('talk', panel);
  show('phrases', !muted);
  show('write', writing && !muted);
  show('agree', !consent.mine && !muted);
  show('hush', consent.mine && !muted);
  element('chat', HTMLButtonElement).setAttribute('aria-expanded', String(panel));
  element('chat', HTMLButtonElement).classList.toggle('asked', consent.asking.length > 0 && !muted);
  element('talk-note', HTMLParagraphElement).textContent = muted ? 'non vedi i messaggi degli altri' : status();
  element('mute', HTMLButtonElement).textContent = muted ? 'riattiva' : 'silenzia';
}

function write(): void {
  const input = element('text', HTMLInputElement);
  const text = input.value.trim();
  if (text === '') return;
  input.setCustomValidity(validText(text) ? '' : TEXT_RULE);
  if (!input.reportValidity()) return;
  say({ kind: 'text', text });
  speak(own(), text);
  input.value = '';
}

function phrase(text: string, index: number): HTMLButtonElement {
  const button = make('button', '', text);
  button.type = 'button';
  button.addEventListener('click', () => {
    say({ kind: 'phrase', phrase: index });
    speak(own(), text);
    open(false);
  });
  return button;
}

export function wireTalk(): void {
  element('phrases', HTMLElement).append(...PHRASES.map(phrase));
  element('chat', HTMLButtonElement).addEventListener('click', () => { open(!panel); });
  element('agree', HTMLButtonElement).addEventListener('click', agree);
  element('hush', HTMLButtonElement).addEventListener('click', refuse);
  element('mute', HTMLButtonElement).addEventListener('click', () => {
    muted = !muted;
    if (muted) element('bubbles', HTMLElement).replaceChildren();
    renderTalk();
  });
  element('text', HTMLInputElement).addEventListener('input', ({ target }) => { if (target instanceof HTMLInputElement) target.setCustomValidity(''); });
  element('write', HTMLFormElement).addEventListener('submit', event => {
    event.preventDefault();
    write();
  });
  dismissible(() => panel, '#talk, #chat', () => { open(false); });
}
