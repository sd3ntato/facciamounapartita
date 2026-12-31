import type { TableView } from '../../peppa/table.ts';

const TOWARDS = ['', 'a destra', 'di fronte', 'a sinistra'];

export function towards({ step }: TableView): string {
  return TOWARDS[step] ?? '';
}
