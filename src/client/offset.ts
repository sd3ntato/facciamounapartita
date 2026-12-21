function lying(box: DOMRect): boolean {
  return box.width > box.height;
}

export function offset(item: HTMLElement, from: DOMRect): string | null {
  const to = item.getBoundingClientRect();
  const turned = lying(to) !== lying(from);
  const x = from.left + from.width / 2 - to.left - to.width / 2;
  const y = from.top + from.height / 2 - to.top - to.height / 2;
  const scale = Math.min(from.width, from.height) / Math.min(to.width, to.height);
  if (!turned && Math.hypot(x, y) < 1 && Math.abs(scale - 1) < 0.01) return null;
  return `translate(${String(x)}px, ${String(y)}px) rotate(${turned ? '90' : '0'}deg) scale(${String(scale)})`;
}
