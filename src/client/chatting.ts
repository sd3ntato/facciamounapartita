import type { Talk } from '../talk.ts';

export type Reaction = 'ask' | 'ready' | 'declined' | 'closed' | 'text' | null;

export interface Consent {
  readonly mine: boolean;
  readonly theirs: readonly string[];
  readonly asking: readonly string[];
  readonly refused: readonly string[];
}

export interface Heard {
  readonly consent: Consent;
  readonly reaction: Reaction;
  readonly answer: Talk | null;
}

export const SILENT: Consent = { mine: false, theirs: [], asking: [], refused: [] };

function without(names: readonly string[], name: string): string[] {
  return names.filter(other => other !== name);
}

export function hearing(consent: Consent, name: string, talk: Talk): Heard {
  const { mine, theirs, asking, refused } = consent;
  if (talk.kind === 'open') {
    if (!mine) {
      const fresh = !refused.includes(name) && !asking.includes(name);
      return { consent: fresh ? { ...consent, asking: [...asking, name] } : consent, reaction: fresh ? 'ask' : null, answer: refused.includes(name) ? { kind: 'close' } : null };
    }
    return { consent: { ...consent, theirs: [...without(theirs, name), name] }, reaction: theirs.includes(name) ? null : 'ready', answer: talk.asking ? { kind: 'open', asking: false } : null };
  }
  if (talk.kind === 'close') {
    const reaction = mine ? theirs.includes(name) ? 'closed' : 'declined' : null;
    const left = without(theirs, name);
    return { consent: { ...consent, mine: mine && left.length > 0, theirs: left, asking: without(asking, name) }, reaction, answer: null };
  }
  return { consent, reaction: talk.kind === 'text' && mine && theirs.includes(name) ? 'text' : null, answer: null };
}

export function agreeing(consent: Consent): Consent {
  return { mine: true, theirs: [...consent.theirs, ...consent.asking], asking: [], refused: [] };
}

export function refusing(consent: Consent): Consent {
  return { ...SILENT, refused: [...consent.refused, ...consent.asking, ...consent.theirs] };
}
