import type { Meld, Melds } from '../../tarocchino/melds.ts';

const SUITED: readonly Meld['kind'][] = ['spade', 'coppe', 'bastoni', 'denari'];

function meldName({ kind, size }: Meld): string {
  if (kind === 'grande') return `grande di ${String(size)}`;
  return SUITED.includes(kind) ? `${String(size)} in fila di ${kind}` : `${String(size)} ${kind}`;
}

export function meldNames({ sets, rows }: Pick<Melds, 'sets' | 'rows'>): string[] {
  return [...sets, ...rows].map(meldName);
}
