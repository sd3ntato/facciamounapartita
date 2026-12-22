import { send } from '../channel.ts';
import { element, show } from '../dom.ts';
import { face } from '../face.ts';
import { measured } from '../landing.ts';
import { launch } from '../motion.ts';
import { renew } from '../renewing.ts';
import { changed } from '../store.ts';

let open = false;

export function spreadOpen(): boolean {
  return open;
}

function cards(): string[] {
  return [...document.querySelectorAll<HTMLElement>('#spread .card')].map(({ dataset }) => `[data-card="${dataset.card ?? ''}"]`);
}

function unfold(): void {
  open = true;
  const from = measured('#pile > :first-child');
  changed();
  for (const card of cards()) launch(`#spread ${card}`, from, 0);
}

function close(): void {
  const from = new Map(cards().map(card => [card, measured(`#spread ${card}`)]));
  open = false;
  changed();
  for (const [card, box] of from) if (document.querySelector(`#pile ${card}`) !== null) launch(`#pile ${card}`, box, 0);
}

export function foldSpread(): void {
  open = false;
}

export function turnSpread(): void {
  if (open) close();
  else unfold();
}

export function wireSpread(): void {
  addEventListener('click', event => { if (open && event.detail < 2 && !event.composedPath().some(item => item instanceof Element && item.matches('#take,#pile'))) close(); });
  addEventListener('keydown', event => { if (open && event.key === 'Escape') close(); });
  element('take', HTMLButtonElement).addEventListener('click', event => { if (event.detail < 2) send({ type: 'take' }); });
}

export function renderSpread(pile: readonly number[], drawing: boolean): void {
  open &&= pile.length > 0;
  const fan = element('fan', HTMLElement);
  fan.style.setProperty('--count', String(pile.length));
  renew(fan, open ? pile.map(face) : []);
  show('take', drawing);
  show('spread', open);
}
