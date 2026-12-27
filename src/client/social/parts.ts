import { type Person, slugOf } from '../../social.ts';
import { element, make } from '../dom.ts';
import { reason, write } from './asking.ts';
import { nothing } from './shapes.ts';

const CERTAIN = 4000;

export function playerPath(name: string): string {
  return `/giocatori/${slugOf(name)}`;
}

export function portrait(avatar: string): HTMLImageElement {
  const picture = make('img', 'portrait', '');
  picture.src = `/${avatar}.webp`;
  picture.alt = '';
  return picture;
}

export function linked(text: string, href: string): HTMLAnchorElement {
  const link = make('a', '', text);
  link.href = href;
  return link;
}

export function personLink({ name, avatar }: Person): HTMLAnchorElement {
  const link = linked('', playerPath(name));
  link.className = 'person';
  link.append(portrait(avatar), make('span', '', name));
  return link;
}

export function say(text: string): void {
  element('said', HTMLParagraphElement).textContent = text;
}

export function button(text: string, label: string, act: () => Promise<void> | void): HTMLButtonElement {
  const made = make('button', '', text);
  made.type = 'button';
  made.dataset.label = label;
  made.addEventListener('click', () => { attempt(made, act); });
  return made;
}

export function attempt(pressed: HTMLButtonElement, act: () => Promise<void> | void): void {
  pressed.disabled = true;
  say('');
  Promise.resolve().then(act).catch((error: unknown) => { say(reason(error)); }).finally(() => { pressed.disabled = false; });
}

export function certain(text: string, label: string, act: () => Promise<void>): HTMLButtonElement {
  let asked = false;
  const made = button(text, label, () => {
    if (asked) return act();
    asked = true;
    made.textContent = 'sicuro?';
    setTimeout(() => {
      asked = false;
      made.textContent = text;
    }, CERTAIN);
    return undefined;
  });
  return made;
}

export function quiet(made: HTMLButtonElement): HTMLButtonElement {
  made.className = 'link grey small';
  return made;
}

export function solid(made: HTMLButtonElement): HTMLButtonElement {
  made.className = 'solid';
  return made;
}

export function onSubmit(id: string, act: (submitter: HTMLButtonElement) => Promise<void>): void {
  element(id, HTMLFormElement).addEventListener('submit', event => {
    event.preventDefault();
    if (!(event.submitter instanceof HTMLButtonElement)) throw new Error(`#${id} was sent without a button`);
    const { submitter } = event;
    attempt(submitter, () => act(submitter));
  });
}

export function whenOf(at: number): string {
  return new Date(at).toLocaleString('it-IT', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function hourOf(at: number): string {
  return new Date(at).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
}

export function agoOf(at: number, now: number): string {
  const minutes = Math.floor((now - at) / 60_000);
  if (minutes < 1) return 'adesso';
  if (minutes < 60) return `${String(minutes)} min fa`;
  if (minutes < 24 * 60) return `${String(Math.floor(minutes / 60))} h fa`;
  return new Date(at).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
}

export function reporting(kind: 'player' | 'cup', target: Readonly<Record<string, string>>): HTMLButtonElement {
  return quiet(certain('segnala il nome', 'segnala un nome', async () => {
    await write('complain', { kind, ...target }, nothing);
    say('segnalato, grazie: ci guardiamo noi');
  }));
}
