import { CUTS } from '../phone.ts';
import { cardAddress, onPhone } from './cutting.ts';
import { chosenDeck, type Deck, deckNamed, familyOf } from './decks.ts';

const DRESSED = 'img[src^="/"]:not(.portrait, .trio img, [data-as-drawn] img)';

export function whenBack(act: () => void): void {
  addEventListener('pageshow', ({ persisted }) => { if (persisted) act(); });
}

export function redraw(images: Iterable<HTMLImageElement>, deckFor: (shown: Deck) => Deck): void {
  for (const image of images) {
    const { pathname } = new URL(image.src);
    const [, folder, ...path] = pathname.split('/');
    const file = path.at(-1);
    const shown = deckNamed(folder ?? null);
    if (shown === null || file === undefined) continue;
    const cut = image.closest<HTMLElement>('[data-cut]')?.dataset.cut;
    const address = cardAddress(deckFor(shown), file.replace('.webp', ''), CUTS.find(known => known === cut) ?? 'hand');
    const source = image.closest('picture')?.querySelector('source') ?? null;
    if (address === (source !== null && onPhone() ? source.srcset : pathname)) continue;
    source?.remove();
    image.src = address;
  }
}

export function dress(): void {
  redraw(document.querySelectorAll<HTMLImageElement>(DRESSED), deck => chosenDeck(familyOf(deck)));
}

export function wireDress(): void {
  dress();
  whenBack(dress);
}
