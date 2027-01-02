import type { GameName } from '../game/rules.ts';
import type { Boast } from './boast.ts';
import { element, show } from './dom.ts';
import { postcard, SQUARE, STORY } from './postcard.ts';
import { handed, shares } from './sending.ts';
import { publish } from './social/drafts.ts';

const DONE = 3000;
const PROBE = new File([''], 'prova.jpg', { type: 'image/jpeg' });
const MESSAGING = ['to-message', 'to-story'] as const;
const LINKING = ['to-whatsapp', 'to-telegram', 'to-facebook', 'to-copy', 'to-picture'] as const;

interface Source {
  readonly game: () => GameName | null;
  readonly fan: () => readonly HTMLImageElement[];
}

const answers = new Map<string, ReturnType<typeof setTimeout>>();
const labels = new Map<string, string>();

let boast: Boast | null = null;
let card: Promise<File> | null = null;

function address(): string {
  return `${location.origin}${location.pathname}`;
}

function message({ text }: Boast): string {
  return `${text}\n${address()}`;
}

function current(): Boast {
  if (boast === null) throw new Error('there is no result to share');
  return boast;
}

function answer(id: string, text: string): void {
  const label = element(id, HTMLButtonElement).lastElementChild;
  if (label === null) throw new Error(`#${id} has no label`);
  const before = labels.get(id) ?? label.textContent;
  labels.set(id, before);
  clearTimeout(answers.get(id));
  label.textContent = text;
  answers.set(id, setTimeout(() => { label.textContent = before; }, DONE));
}

function fold(): void {
  card = null;
  show('ways', false);
  element('boast', HTMLButtonElement).ariaExpanded = 'false';
}

export function hideBoast(): void {
  boast = null;
  fold();
}

export function renderBoast(told: Boast): void {
  if (told.text === boast?.text) return;
  fold();
  boast = told;
  const [text, url] = [encodeURIComponent(told.text), encodeURIComponent(address())];
  element('to-whatsapp', HTMLAnchorElement).href = `https://wa.me/?text=${encodeURIComponent(message(told))}`;
  element('to-telegram', HTMLAnchorElement).href = `https://t.me/share/url?url=${url}&text=${text}`;
  element('to-facebook', HTMLAnchorElement).href = `https://www.facebook.com/sharer/sharer.php?u=${url}`;
}

function unfold({ fan }: Source): void {
  const native = shares();
  for (const id of MESSAGING) show(id, native);
  for (const id of LINKING) show(id, !native);
  if (native) show('to-story', 'canShare' in navigator && navigator.canShare({ files: [PROBE] }));
  card = postcard(current(), native ? STORY : SQUARE, fan());
  card.catch((error: unknown) => { console.error(error); });
  show('ways', true);
  element('boast', HTMLButtonElement).ariaExpanded = 'true';
  element('ways', HTMLElement).scrollIntoView({ block: 'nearest' });
}

function picture(): Promise<File> {
  if (card === null) throw new Error('the picture was not asked for');
  return card;
}

async function sendToWall({ game }: Source): Promise<void> {
  if (await publish({ text: current().text, game: game(), cup: null, code: null })) answer('to-wall', 'fatto');
}

async function copy(id: string): Promise<void> {
  await navigator.clipboard.writeText(message(current()));
  answer(id, 'copiato');
}

async function sendMessage(): Promise<void> {
  if (!await handed({ text: current().text, url: address() })) await copy('to-message');
}

async function sendStory(): Promise<void> {
  if (!await handed({ files: [await picture()] })) answer('to-story', 'non riesce');
}

async function savePicture(): Promise<void> {
  const file = await picture();
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => { URL.revokeObjectURL(link.href); }, DONE);
  answer('to-picture', 'salvata');
}

function on(id: string, action: () => Promise<void>): void {
  element(id, HTMLButtonElement).addEventListener('click', () => {
    action().catch((error: unknown) => {
      console.error(error);
      answer(id, 'non riesce');
    });
  });
}

export function wireBoasting(source: Source): void {
  element('boast', HTMLButtonElement).addEventListener('click', () => {
    if (element('ways', HTMLElement).hidden) unfold(source);
    else fold();
  });
  on('to-wall', () => sendToWall(source));
  on('to-message', sendMessage);
  on('to-story', sendStory);
  on('to-copy', () => copy('to-copy'));
  on('to-picture', savePicture);
}
