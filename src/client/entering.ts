import { element } from './dom.ts';
import { keepFaces } from './face.ts';
import { joinTable } from './joining.ts';
import { changed } from './store.ts';

export function enterTable(code: string): void {
  element('viewport', HTMLMetaElement).content += ', maximum-scale=1';
  joinTable(code);
  keepFaces();
}

export function startTable(code: string): void {
  history.pushState(null, '', `#${code}`);
  scrollTo(0, 0);
  changed();
  enterTable(code);
}
