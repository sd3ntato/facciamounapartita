const PASSING = ['class', 'style'];
const NAMES = ['key', 'seat', 'won', 'card', 'drop', 'slides'] as const;

function lastingOf(item: Element): Attr[] {
  return [...item.attributes].filter(({ name }) => !PASSING.includes(name));
}

function contentOf(item: Element): string {
  return [item.tagName, ...lastingOf(item).map(({ name, value }) => `${name}=${value}`), item.innerHTML].join('\n');
}

function identityOf(item: HTMLElement): string {
  return [item.tagName, ...NAMES.map(name => item.dataset[name] ?? '-')].join(' ');
}

function childrenOf(item: Element): HTMLElement[] {
  return [...item.children].filter(child => child instanceof HTMLElement);
}

function nested(item: HTMLElement): boolean {
  return item.childElementCount > 0 && item.childElementCount === item.childNodes.length;
}

function adopt(old: HTMLElement, fresh: HTMLElement): HTMLElement {
  if (contentOf(old) !== contentOf(fresh)) {
    if (!nested(old) || !nested(fresh)) return fresh;
    for (const { name } of lastingOf(old)) if (!fresh.hasAttribute(name)) old.removeAttribute(name);
    for (const { name, value } of lastingOf(fresh)) old.setAttribute(name, value);
    renew(old, childrenOf(fresh));
  }
  if (old.className !== fresh.className) old.className = fresh.className;
  return old;
}

function settle(place: HTMLElement, items: readonly HTMLElement[]): void {
  for (const child of [...place.childNodes]) if (!(child instanceof HTMLElement) || !items.includes(child)) child.remove();
  items.forEach((item, index) => { if (place.children[index] !== item) place.insertBefore(item, place.children[index] ?? null); });
}

export function renew(place: HTMLElement, fresh: readonly HTMLElement[]): HTMLElement[] {
  const old = childrenOf(place);
  const claim = (item: HTMLElement, measure: (item: HTMLElement) => string): HTMLElement | null => {
    const wanted = measure(item);
    const at = old.findIndex(child => measure(child) === wanted);
    return at < 0 ? null : old.splice(at, 1)[0] ?? null;
  };
  const same = fresh.map(item => claim(item, contentOf));
  const items = fresh.map((item, index) => {
    const found = same[index] ?? claim(item, identityOf);
    return found === null ? item : adopt(found, item);
  });
  settle(place, items);
  return items;
}
