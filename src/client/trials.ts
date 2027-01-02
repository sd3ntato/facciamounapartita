import { make } from './dom.ts';
import { tell } from './visits.ts';

const NEAR = '400px';

function table(link: HTMLAnchorElement): HTMLIFrameElement {
  const frame = make('iframe', '', '');
  frame.src = link.href;
  frame.title = link.closest('figure')?.querySelector('b')?.textContent ?? '';
  frame.inert = true;
  link.before(frame);
  return frame;
}

function wire(link: HTMLAnchorElement, near: IntersectionObserver): void {
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    near.unobserve(link);
    const shown = link.previousElementSibling;
    const ready = shown instanceof HTMLIFrameElement;
    const frame = ready ? shown : table(link);
    frame.inert = false;
    link.remove();
    if (!ready) frame.scrollIntoView({ block: 'center' });
    frame.focus();
    tell('opened', `prova ${new URL(link.href).hash.slice(1)}`);
  });
}

export function wireTrials(): void {
  const near = new IntersectionObserver(seen => {
    for (const { target, isIntersecting } of seen) {
      if (!isIntersecting || !(target instanceof HTMLAnchorElement)) continue;
      near.unobserve(target);
      table(target);
    }
  }, { rootMargin: NEAR });
  for (const link of document.querySelectorAll<HTMLAnchorElement>('.trial .stage>a')) {
    wire(link, near);
    if (new URL(link.href).hash !== '#prova') near.observe(link);
  }
}
