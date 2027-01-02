import { landing } from './area.ts';
import type { Page } from './page.ts';
import { denied } from './receive.ts';
import { changed } from './store.ts';

export function throwInput(can: () => boolean, act: (id: number, from: DOMRect) => void): Pick<Page, 'spotAt' | 'drop' | 'tap' | 'kept'> {
  return {
    spotAt: (x, y) => {
      const element = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-drop]') ?? null;
      if (element === null) return null;
      if (element.dataset.drop === 'hand') return { element, target: { kind: 'hand' } };
      return can() ? { element, target: { kind: 'table', at: landing(x, y) } } : null;
    },
    drop: (id, target, from) => {
      if (target.kind === 'hand') changed();
      else act(id, from);
      return false;
    },
    tap: (id, from) => {
      if (can()) act(id, from);
      else denied();
    },
    kept: () => null,
  };
}
