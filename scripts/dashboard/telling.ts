import type { EventRow } from './rows.ts';

const CLICKS = new Map([
  ['share', 'condivide il link'],
  ['copy', 'copia il link'],
  ['support', 'apre le donazioni'],
  ['unseek', 'smette di cercare'],
]);
const WITH = new Map([
  ['ai', 'sceglie il computer'],
  ['friends', 'apre un tavolo per gli amici'],
  ['search', 'cerca un avversario'],
]);
const CLOSERS = new Map([
  ['io', 'chiude una mano'],
  ['bot', 'il bot chiude una mano'],
  ['altro', 'l’altro chiude una mano'],
]);

function opened(detail: string): string {
  const [mode, size] = detail.split(' ');
  return `${WITH.get(mode ?? '') ?? detail}, in ${size ?? '?'}`;
}

function began(detail: string): string {
  const [people, bots] = detail.split(', ');
  return people === '1 persone' ? `inizia contro ${bots ?? '?'}` : `inizia in ${detail}`;
}

export function told({ kind, detail }: Pick<EventRow, 'kind' | 'detail'>): string | null {
  switch (kind) {
    case 'entered': return detail === '' ? 'arriva' : `arriva da ${detail}`;
    case 'opened': return opened(detail);
    case 'started': return began(detail);
    case 'hand': return CLOSERS.get(detail) ?? 'finisce una mano';
    case 'over': return `partita ${detail}`;
    case 'offered': return 'riceve una proposta';
    case 'found': return 'trova un avversario!';
    case 'installed': return 'installa il sito';
    case 'signed': return 'accede con Google';
    case 'error': return `errore: ${detail}`;
    case 'click': return CLICKS.get(detail) ?? null;
    case 'moved':
    case 'returned':
    case 'seeking':
    case 'seconds':
    case 'depth': return null;
  }
}
