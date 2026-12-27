import type { Level } from '../game/level.ts';
import type { Size } from '../game/room.ts';
import type { Command } from '../protocol.ts';
import { savedGrant } from './memory.ts';

interface Game {
  readonly name: string;
  readonly size: Size;
  readonly quick: boolean;
  readonly bots: number;
  readonly level: Level;
}

type Plan = Game | { readonly name: string; readonly daily: true };

function planKey(code: string): string {
  return `scala40-plan-${code}`;
}

export function savePlan(code: string, plan: Plan): void {
  sessionStorage.setItem(planKey(code), JSON.stringify(plan));
}

export function planned(code: string): Command[] {
  const text = sessionStorage.getItem(planKey(code));
  sessionStorage.removeItem(planKey(code));
  if (text === null) return [];
  const plan = JSON.parse(text) as Plan;
  const session = savedGrant()?.session ?? null;
  if ('daily' in plan) return [{ type: 'daily', name: plan.name, session }];
  const { name, size, quick, bots, level } = plan;
  const seated: Command[] = [{ type: 'join', name, session }, { type: 'size', size }, { type: 'quick', quick }];
  const robots = Array.from({ length: bots }, (): Command => ({ type: 'bot', level }));
  return bots === 0 ? seated : [...seated, ...robots, { type: 'start' }];
}
