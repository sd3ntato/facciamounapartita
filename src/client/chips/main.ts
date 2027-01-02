import { type Act, MOST_OF_A_KIND, potOf, type Purse, type Shown, VALUES, worthOf } from '../../chips/counter.ts';
import { entry } from '../../game/errors.ts';
import type { PartyView } from '../../party/party.ts';
import { element, make, show } from '../dom.ts';
import { gather } from '../party/party.ts';
import { coinsIn, land, outside, sweep } from './flying.ts';
import { sound, wireSound } from '../sounds.ts';
import { followAccount } from '../social/tastes.ts';
import { wireVisits } from '../visits.ts';

const USUAL: Purse = [10, 6, 5, 2, 0];
const TALLEST = 6;

const starting = [...USUAL];
let view: PartyView<Shown> | null = null;

const going = gather<Act, Shown>({ party: 'fiches', inviting: 'giochiamo? queste sono le tue fiches', paint: receive, heard: () => undefined });

function button(text: string, label: string, press: () => void): HTMLButtonElement {
  const made = make('button', '', text);
  made.type = 'button';
  made.setAttribute('aria-label', label);
  made.addEventListener('click', press);
  return made;
}

function coin(value: number): HTMLImageElement {
  const image = make('img', '', '');
  image.src = `/fiches/${String(value)}.svg`;
  image.alt = '';
  image.draggable = false;
  return image;
}

function paintSetting(): void {
  element('kinds', HTMLElement).replaceChildren(...VALUES.map((value, kind) => {
    const many = entry(starting, kind, 'chip');
    const step = (by: number): void => {
      starting[kind] = many + by;
      paintSetting();
    };
    const row = make('li', '', '');
    const less = button('−', `una da ${String(value)} in meno`, () => { step(-1); });
    const more = button('+', `una da ${String(value)} in più`, () => { step(1); });
    less.disabled = many === 0;
    more.disabled = many === MOST_OF_A_KIND;
    row.append(coin(value), less, make('b', '', String(many)), more);
    return row;
  }));
  element('worth', HTMLElement).textContent = `${String(worthOf(starting))} a testa`;
  element('enter', HTMLButtonElement).disabled = worthOf(starting) === 0;
}

function pile(purse: Purse, kind: number, label: string, press: () => void): HTMLButtonElement {
  const [many, value] = [entry(purse, kind, 'chip'), entry(VALUES, kind, 'value')];
  const made = button('', `${label} una da ${String(value)}, ce ne sono ${String(many)}`, press);
  made.className = 'pile';
  made.dataset.kind = String(kind);
  made.disabled = many === 0;
  const stack = make('span', 'stack', '');
  stack.append(...Array.from({ length: Math.min(Math.max(many, 1), TALLEST) }, () => coin(value)));
  made.append(stack, make('span', '', String(many)));
  return made;
}

function staked(name: string, stake: Purse, own: boolean): HTMLElement {
  const made = make('section', own ? 'stake own' : 'stake', '');
  made.dataset.owner = name;
  const title = make('p', 'small', `${name} `);
  title.append(make('b', '', String(worthOf(stake))));
  const piles = make('div', 'piles', '');
  piles.append(...VALUES.flatMap((_, kind) => {
    if (entry(stake, kind, 'chip') === 0) return [];
    const heap = pile(stake, kind, own ? 'riprendi' : `di ${name},`, () => { going.act({ type: 'back', kind }); });
    heap.disabled = !own;
    return [heap];
  }));
  made.append(piles, title);
  return made;
}

function paint(): void {
  if (view === null) return;
  const { guests, you, state } = view;
  const { mine, stakes, unclaimed } = state;
  const pot = potOf(state);
  element('pot', HTMLElement).replaceChildren(
    ...stakes.flatMap((stake, seat) => (worthOf(stake) === 0 ? [] : [staked(seat === you ? 'tu' : entry(guests, seat, 'guest').name, stake, seat === you)])),
    ...worthOf(unclaimed) === 0 ? [] : [staked('chi è uscito', unclaimed, false)],
  );
  element('pot-worth', HTMLElement).textContent = String(worthOf(pot));
  element('take', HTMLButtonElement).disabled = worthOf(pot) === 0;
  element('mine', HTMLElement).replaceChildren(...VALUES.map((_, kind) => pile(mine, kind, 'metti nel piatto', () => { going.act({ type: 'put', kind }); })));
  element('mine-worth', HTMLElement).textContent = `le tue fiches: ${String(worthOf(mine))}`;
}

function heapOf(place: HTMLElement, kind: number): HTMLElement | null {
  return place.querySelector<HTMLElement>(`.pile[data-kind="${String(kind)}"]`);
}

function topOf(kind: number): DOMRect {
  const pile = heapOf(element('mine', HTMLElement), kind)?.querySelector('.stack img:last-child');
  if (pile === null || pile === undefined) throw new Error('a pile of chips is missing');
  return pile.getBoundingClientRect();
}

function stakeOf(name: string): HTMLElement | null {
  return [...element('pot', HTMLElement).querySelectorAll<HTMLElement>('.stake')].find(({ dataset }) => dataset.owner === name) ?? null;
}

function movesBetween(old: PartyView<Shown>, now: PartyView<Shown>): () => void {
  const lying = coinsIn(element('pot', HTMLElement));
  const own = VALUES.map((_, kind) => topOf(kind));
  if (worthOf(potOf(old.state)) > 0 && worthOf(potOf(now.state)) === 0) {
    const mine = worthOf(now.state.mine) > worthOf(old.state.mine);
    return () => { sweep(lying, kind => (mine ? topOf(kind) : outside())); };
  }
  if (old.guests.length !== now.guests.length) return () => undefined;
  return () => {
    now.state.stakes.forEach((stake, seat) => {
      const before = entry(old.state.stakes, seat, 'stake');
      VALUES.forEach((_, kind) => {
        if (entry(stake, kind, 'chip') <= entry(before, kind, 'chip')) return;
        const pile = stakeOf(seat === now.you ? 'tu' : entry(now.guests, seat, 'guest').name);
        const heap = pile === null ? null : heapOf(pile, kind);
        if (heap !== null) land(heap, seat === now.you ? entry(own, kind, 'pile') : outside());
      });
    });
  };
}

function receive(known: PartyView<Shown>): void {
  const old = view;
  const fly = old === null || old.you === null || !old.state.started ? () => undefined : movesBetween(old, known);
  if (old !== null && worthOf(potOf(old.state)) !== worthOf(potOf(known.state))) sound(['chip'], 0);
  view = known;
  show('counting', known.you !== null && known.state.started);
  if (known.you === 0 && !known.state.started) going.act({ type: 'start', start: starting });
  paint();
  fly();
}

element('take', HTMLButtonElement).addEventListener('click', () => { going.act({ type: 'take' }); });
paintSetting();
wireSound();
wireVisits();
followAccount();
