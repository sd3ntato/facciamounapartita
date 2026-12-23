export function dismissible(open: () => boolean, kept: string, close: () => void): void {
  addEventListener('click', event => { if (open() && event.detail < 2 && !event.composedPath().some(item => item instanceof Element && item.matches(kept))) close(); });
  addEventListener('keydown', event => { if (open() && event.key === 'Escape') close(); });
}
