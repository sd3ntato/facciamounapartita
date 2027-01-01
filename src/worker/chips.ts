import { type Act, COUNTER, type Counter as Chips, type Shown } from '../chips/counter.ts';
import type { Env } from './env.ts';
import { Party } from './party.ts';

export class Counter extends Party<Chips, Act, Shown> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, COUNTER);
  }
}
