import { dismissible } from '../dismissing.ts';
import { element, show } from '../dom.ts';
import { face } from '../face.ts';
import { measured } from '../landing.ts';
import { launch } from '../motion.ts';
import { renew } from '../renewing.ts';
import { laidTurn } from '../../game/laid.ts';
import { changed } from '../store.ts';
import type { LaidTable } from './laying.ts';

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

export function foldSpread(before: LaidTable | null, now: LaidTable | null, fresh: boolean, you: number | null): void {
  const drew = before?.phase === 'draw' && now?.phase === 'play' && before.turn === you;
  if (fresh || drew || (now !== null && laidTurn(now) === null)) open = false;
}

export function turnSpread(): void {
  if (open) close();
  else unfold();
}

export function wireSpread(kept: string): void {
  dismissible(spreadOpen, `${kept},#pile`, close);
}

export function renderSpread(pile: readonly number[]): void {
  open &&= pile.length > 0;
  const fan = element('fan', HTMLElement);
  fan.style.setProperty('--count', String(pile.length));
  renew(fan, open ? pile.map(face) : []);
  show('spread', open);
}
