import { type Way, wayOf } from '../saving.ts';
import { machine } from './device.ts';
import { make } from './dom.ts';

interface Offer extends Event {
  readonly prompt: () => Promise<unknown>;
}

let offer: Offer | null = null;

function sharing(before: string, after: string): HTMLLIElement {
  const step = make('li', '', before);
  step.append(make('span', 'sharing', ''), after);
  return step;
}

function stepsFor(way: Way): HTMLLIElement[] {
  if (way === 'menu') return [make('li', '', 'apri il menu del browser'), make('li', '', 'scegli «aggiungi a schermata Home» o «installa»')];
  const first = way === 'address' ? sharing('tocca condividi ', ' accanto all’indirizzo') : sharing('tocca condividi ', ', a volte è in •••');
  return [first, make('li', '', 'scegli «aggiungi alla schermata Home»')];
}

function entries(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('.save')];
}

function part<T extends HTMLElement>(entry: HTMLElement, type: new () => T): T {
  const found = [...entry.children].find((child): child is T => child instanceof type);
  if (found === undefined) throw new Error(`the entry to save the app has no ${type.name}`);
  return found;
}

function unfold(entry: HTMLElement, open: boolean): void {
  part(entry, HTMLOListElement).hidden = !open;
  part(entry, HTMLButtonElement).ariaExpanded = String(open);
}

export function foldSteps(): void {
  for (const entry of entries()) unfold(entry, false);
}

function toggleSteps(entry: HTMLElement, way: Way): void {
  const steps = part(entry, HTMLOListElement);
  const opening = steps.hidden !== false;
  steps.replaceChildren(...stepsFor(way));
  unfold(entry, opening);
  if (opening) steps.scrollIntoView({ block: 'nearest' });
}

function offering(event: Event): event is Offer {
  return 'prompt' in event && typeof event.prompt === 'function';
}

export function wireSaving(): void {
  addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    if (offering(event)) offer = event;
  });
  const way = wayOf(machine());
  if (way === null) return;
  for (const entry of entries()) {
    entry.hidden = false;
    part(entry, HTMLButtonElement).addEventListener('click', () => {
      if (offer === null) {
        toggleSteps(entry, way);
        return;
      }
      offer.prompt().catch((error: unknown) => { console.error(error); });
      offer = null;
      foldSteps();
    });
  }
  addEventListener('appinstalled', () => { for (const entry of entries()) entry.hidden = true; });
}
