import { primieraOf } from '../scopa/score.ts';
import { element } from './dom.ts';
import { followAccount } from './social/tastes.ts';
import { wireVisits } from './visits.ts';

const SUITS = 4;
const FIGURE = 10;

const best = [0, 1].map(() => Array.from({ length: SUITS }, (): number | null => null));
const choices = [...document.querySelectorAll<HTMLButtonElement>('[data-rank]')];

function numbered(choice: HTMLButtonElement, name: 'side' | 'suit' | 'rank'): number {
  const value = Number(choice.dataset[name]);
  if (!Number.isInteger(value)) throw new Error(`a card has no ${name}`);
  return value;
}

function suitsOf(side: number): (number | null)[] {
  const suits = best[side];
  if (suits === undefined) throw new Error(`there is no side ${String(side)}`);
  return suits;
}

function result(totals: readonly (number | null)[]): string {
  const [own, other] = totals;
  if (own === undefined || other === undefined) throw new Error('a side has no total');
  if (own === null || other === null) {
    if (own === other || best.some(suits => suits.every(rank => rank === null))) return '';
    return `se manca un seme, il punto è ${own === null ? 'loro' : 'vostro'}`;
  }
  if (own === other) return 'pari: il punto non va a nessuno';
  return own > other ? 'il punto è vostro' : 'il punto è loro';
}

function render(): void {
  for (const choice of choices) {
    const [side, suit, rank] = [numbered(choice, 'side'), numbered(choice, 'suit'), numbered(choice, 'rank')];
    choice.ariaPressed = String(suitsOf(side)[suit] === rank);
    choice.disabled = rank !== FIGURE && suitsOf(1 - side)[suit] === rank;
  }
  const totals = best.map(primieraOf);
  totals.forEach((total, side) => {
    const missing = suitsOf(side).filter(rank => rank === null).length;
    element(`total-${String(side)}`, HTMLOutputElement).textContent = total === null ? '–' : String(total);
    element(`missing-${String(side)}`, HTMLElement).textContent = missing === 0 || missing === SUITS ? '' : missing === 1 ? 'manca un seme' : `mancano ${String(missing)} semi`;
  });
  element('won', HTMLElement).textContent = result(totals);
}

for (const choice of choices) {
  choice.addEventListener('click', () => {
    const suits = suitsOf(numbered(choice, 'side'));
    const [suit, rank] = [numbered(choice, 'suit'), numbered(choice, 'rank')];
    suits[suit] = suits[suit] === rank ? null : rank;
    render();
  });
}
element('clear', HTMLButtonElement).addEventListener('click', () => {
  for (const suits of best) suits.fill(null);
  render();
});
render();
wireVisits();
followAccount();
