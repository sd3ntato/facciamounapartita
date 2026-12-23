import type { Talk } from '../talk.ts';

export type Reaction = 'ask' | 'ready' | 'declined' | 'closed' | 'withdrawn' | 'text' | null;

export interface Consent {
  readonly mine: boolean;
  readonly theirs: readonly string[];
  readonly asking: readonly string[];
  readonly refused: readonly string[];
  readonly declined: readonly string[];
}

export interface Heard {
  readonly consent: Consent;
  readonly reaction: Reaction;
  readonly answer: Talk | null;
}

export const SILENT: Consent = { mine: false, theirs: [], asking: [], refused: [], declined: [] };

function without(names: readonly string[], name: string): string[] {
  return names.filter(other => other !== name);
}

function opened(consent: Consent, name: string, asking: boolean): Heard {
  const { mine, theirs, refused } = consent;
  const known: Consent = { ...consent, declined: without(consent.declined, name) };
  const agreed: Consent = { ...known, theirs: [...without(theirs, name), name] };
  if (refused.includes(name)) return { consent, reaction: null, answer: asking ? { kind: 'close' } : null };
  if (mine) return { consent: agreed, reaction: theirs.includes(name) ? null : 'ready', answer: asking ? { kind: 'open', asking: false } : null };
  if (!asking) return { consent: agreed, reaction: null, answer: null };
  if (consent.asking.includes(name)) return { consent: known, reaction: null, answer: null };
  return { consent: { ...known, asking: [...consent.asking, name] }, reaction: 'ask', answer: null };
}

function closing({ mine, theirs, asking, declined }: Consent, name: string): Reaction {
  if (!mine) return asking.includes(name) ? 'withdrawn' : null;
  if (theirs.includes(name)) return 'closed';
  return declined.includes(name) ? null : 'declined';
}

function closed(consent: Consent, name: string, others: readonly string[]): Heard {
  const declined = [...without(consent.declined, name), name];
  const mine = consent.mine && others.some(other => !declined.includes(other));
  return { consent: { ...consent, mine, theirs: without(consent.theirs, name), asking: without(consent.asking, name), declined }, reaction: closing(consent, name), answer: null };
}

function returned(consent: Consent, name: string): Heard {
  const left: Consent = { ...consent, theirs: without(consent.theirs, name), asking: without(consent.asking, name) };
  return { consent: left, reaction: consent.asking.includes(name) ? 'withdrawn' : null, answer: consent.mine ? { kind: 'open', asking: true } : null };
}

export function hearing(consent: Consent, name: string, talk: Talk, others: readonly string[]): Heard {
  switch (talk.kind) {
    case 'open': return opened(consent, name, talk.asking);
    case 'close': return closed(consent, name, others);
    case 'back': return returned(consent, name);
    case 'text': return { consent, reaction: consent.mine && consent.theirs.includes(name) ? 'text' : null, answer: null };
    case 'phrase': return { consent, reaction: null, answer: null };
  }
}

export function among(consent: Consent, names: readonly string[]): Consent {
  const here = (list: readonly string[]): string[] => list.filter(name => names.includes(name));
  return { mine: consent.mine, theirs: here(consent.theirs), asking: here(consent.asking), refused: here(consent.refused), declined: here(consent.declined) };
}

export function agreeing(consent: Consent): Consent {
  const answering = consent.asking.length > 0;
  return { mine: true, theirs: [...consent.theirs, ...consent.asking], asking: [], refused: answering ? consent.refused : [], declined: answering ? consent.declined : [] };
}

export function refusing(consent: Consent): Consent {
  return { ...SILENT, refused: [...consent.refused, ...consent.asking, ...consent.theirs], declined: consent.declined };
}
