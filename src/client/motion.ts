const FLIGHT = 400;
const NUDGE = 200;

function moved(item: HTMLElement, from: string, duration: number): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  item.animate([{ transform: from }, { transform: 'none' }], { duration, easing: 'ease-out', composite: 'add' });
}

export function fly(item: HTMLElement, from: DOMRect): void {
  const to = item.getBoundingClientRect();
  const lying = to.width > to.height;
  const x = from.left + from.width / 2 - to.left - to.width / 2;
  const y = from.top + from.height / 2 - to.top - to.height / 2;
  const scale = from.width / (lying ? to.height : to.width);
  moved(item, `translate(${String(x)}px, ${String(y)}px) rotate(${lying ? '90' : '0'}deg) scale(${String(scale)})`, FLIGHT);
}

export function nudge(item: HTMLElement, left: number): void {
  const x = left - item.getBoundingClientRect().left;
  if (Math.abs(x) >= 1) moved(item, `translate(${String(x)}px)`, NUDGE);
}
