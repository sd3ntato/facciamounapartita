import type { Plain } from '../../game/french.ts';

export type Shown = Pick<Plain, 'rank' | 'suit'>;

export interface Lesson {
  readonly held: readonly Shown[];
  readonly drawn: Shown;
  readonly kept: Shown;
  readonly discard: Shown;
  readonly captions: readonly [string, string, string];
}
