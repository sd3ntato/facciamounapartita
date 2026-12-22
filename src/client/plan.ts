import type { Size } from '../game/room.ts';
import type { Command } from '../protocol.ts';
import { savedGrant, savedName } from './memory.ts';

interface Plan {
  readonly size: Size;
  readonly quick: boolean;
  readonly bots: number;
}

function planKey(code: string): string {
  return `scala40-plan-${code}`;
}

export function savePlan(code: string, plan: Plan): void {
  sessionStorage.setItem(planKey(code), JSON.stringify(plan));
}

export function planned(code: string): Command[] {
  const text = sessionStorage.getItem(planKey(code));
  sessionStorage.removeItem(planKey(code));
  const name = savedName();
  if (text === null || name === null) return [];
  const { size, quick, bots } = JSON.parse(text) as Plan;
  const seated: Command[] = [{ type: 'join', name, session: savedGrant()?.session ?? null }, { type: 'size', size }, { type: 'quick', quick }];
  const robots = Array.from({ length: bots }, (): Command => ({ type: 'bot' }));
  return bots === 0 ? seated : [...seated, ...robots, { type: 'start' }];
}
