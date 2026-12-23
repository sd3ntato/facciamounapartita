import { element } from './dom.ts';
import { joinTable } from './joining.ts';

export function enterTable(code: string): void {
  element('viewport', HTMLMetaElement).content += ', maximum-scale=1';
  joinTable(code);
}
