import type { Message } from '../protocol.ts';
import type { AnyTable, AnyView } from '../views.ts';

let waiting = false;
let early: AnyView | null = null;

export function startResuming(): void {
  waiting = true;
  early = null;
}

export function afterResuming(message: Exclude<Message<AnyTable>, { readonly type: 'version' }>): AnyView | null {
  if (message.type === 'view') {
    if (!waiting || message.view.you !== null) return message.view;
    early = message.view;
    return null;
  }
  if (message.type === 'cursor' || message.type === 'talk' || message.type === 'ranking') return null;
  const kept = message.type === 'seat' && message.token !== null ? null : early;
  waiting = false;
  early = null;
  return kept;
}
