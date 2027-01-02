import { type Host, hostOf, type Way, wayOf } from '../saving.ts';
import { machine } from './device.ts';
import { make } from './dom.ts';

interface Offer extends Event {
  readonly prompt: () => Promise<unknown>;
}

const INSTALL = 'scegli «aggiungi a schermata Home» o «installa»';
const ADD = 'scegli «aggiungi alla schermata Home»';
const SOMETIMES = ', a volte è in •••';
const HOSTS: Readonly<Record<Host, string>> = { google: 'di Google', facebook: 'di Facebook', instagram: 'di Instagram', app: 'dell’app' };

let offer: Offer | null = null;

function sharing(before: string, after: string): HTMLLIElement {
  const step = make('li', '', before);
  step.append(make('span', 'sharing', ''), after);
  return step;
}

function arriving(way: Way): HTMLLIElement[] {
  if (way === 'menu') return [make('li', '', 'nel browser apri di nuovo il menu'), make('li', '', INSTALL)];
  return [sharing('nel browser tocca condividi ', SOMETIMES), make('li', '', ADD)];
}

function leaving(host: Host, way: Way): HTMLLIElement[] {
  const [dots, browser] = way === 'menu' ? ['⋮', 'Chrome'] : ['•••', 'Safari'];
  return [make('li', '', `apri il menu ${HOSTS[host]}, di solito ${dots}`), make('li', '', `scegli «apri in ${browser}» o «apri nel browser»`)];
}

function stepsFor(way: Way, host: Host | null): HTMLLIElement[] {
  if (host !== null) return [...leaving(host, way), ...arriving(way)];
  if (way === 'menu') return [make('li', '', 'apri il menu del browser'), make('li', '', INSTALL)];
  const first = way === 'address' ? sharing('tocca condividi ', ' accanto all’indirizzo') : sharing('tocca condividi ', SOMETIMES);
  return [first, make('li', '', ADD)];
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

function toggleSteps(entry: HTMLElement, way: Way, host: Host | null): void {
  const steps = part(entry, HTMLOListElement);
  const opening = steps.hidden !== false;
  steps.replaceChildren(...stepsFor(way, host));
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
  const host = hostOf(machine());
  if (way === null) return;
  for (const entry of entries()) {
    entry.hidden = false;
    part(entry, HTMLButtonElement).addEventListener('click', () => {
      if (offer === null) {
        toggleSteps(entry, way, host);
        return;
      }
      offer.prompt().catch((error: unknown) => { console.error(error); });
      offer = null;
      foldSteps();
    });
  }
  addEventListener('appinstalled', () => { for (const entry of entries()) entry.hidden = true; });
}
