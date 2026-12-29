import { type Way, wayOf } from '../saving.ts';
import { installed, machine } from './device.ts';
import { element, make, show } from './dom.ts';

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

function toggleSteps(way: Way): void {
  const steps = element('save-steps', HTMLOListElement);
  steps.replaceChildren(...stepsFor(way));
  steps.hidden = !steps.hidden;
  element('save-app', HTMLButtonElement).ariaExpanded = String(!steps.hidden);
}

function offering(event: Event): event is Offer {
  return 'prompt' in event && typeof event.prompt === 'function';
}

export function wireSaving(): void {
  addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    if (offering(event)) offer = event;
  });
  const way = installed() ? null : wayOf(machine());
  if (way === null) return;
  show('save', true);
  element('save-app', HTMLButtonElement).addEventListener('click', () => {
    if (offer === null) {
      toggleSteps(way);
      return;
    }
    offer.prompt().catch((error: unknown) => { console.error(error); });
    offer = null;
  });
  addEventListener('appinstalled', () => { show('save', false); });
}
