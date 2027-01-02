import type { TableView } from '../../peppa/table.ts';

const TOWARDS = ['', 'a sinistra', 'di fronte', 'a destra'];

export function towards({ step }: TableView): string {
  return TOWARDS[step] ?? '';
}
