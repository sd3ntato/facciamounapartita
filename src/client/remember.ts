export function remember(parent: HTMLElement, selector: string, attribute: string): Map<string, DOMRect> {
  return new Map([...parent.querySelectorAll<HTMLElement>(selector)].map(old => {
    const key = old.dataset[attribute];
    if (key === undefined) throw new Error(`${selector} lost its ${attribute}`);
    return [key, old.getBoundingClientRect()];
  }));
}
