import type { GameName } from './game/rules.ts';
import type { Device } from './visiting.ts';

export const FEEDBACK = '/api/feedback';
export const LONGEST_FEEDBACK = 1000;

export type Topic = GameName | 'tornei';

export interface Feedback {
  readonly game: Topic;
  readonly device: Device;
  readonly text: string;
}
