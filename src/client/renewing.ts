const drawn = new WeakMap<Element, string>();

export function renew(place: HTMLElement, fresh: readonly HTMLElement[]): HTMLElement[] {
  const old = [...place.children].filter(child => child instanceof HTMLElement);
  const kept = fresh.map(item => {
    const markup = item.outerHTML;
    drawn.set(item, markup);
    const at = old.findIndex(child => drawn.get(child) === markup);
    return old.splice(at, at < 0 ? 0 : 1)[0] ?? item;
  });
  if (kept.length !== place.children.length || kept.some((item, index) => item !== place.children[index])) place.replaceChildren(...kept);
  return kept;
}
