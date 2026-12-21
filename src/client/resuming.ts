import type { Message } from '../protocol.ts';
import type { View } from '../views.ts';

let waiting = false;
let early: View | null = null;

export function startResuming(): void {
  waiting = true;
  early = null;
}

export function afterResuming(message: Message): View | null {
  if (message.type === 'view') {
    if (!waiting || message.view.you !== null) return message.view;
    early = message.view;
    return null;
  }
  if (message.type === 'cursor') return null;
  const kept = message.type === 'seat' && message.token !== null ? null : early;
  waiting = false;
  early = null;
  return kept;
}
