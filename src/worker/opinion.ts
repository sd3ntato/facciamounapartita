import { type Feedback, LONGEST_FEEDBACK } from '../feedback.ts';
import { invalid } from '../game/errors.ts';
import type { GameName } from '../game/rules.ts';
import { DEVICES } from '../visiting.ts';
import { oneOf, record } from './fields.ts';

const GAMES: readonly GameName[] = ['scala40', 'briscola', 'scopa', 'burraco', 'tressette'];
const WRITTEN = /^[^\p{Cc}]*$/u;

export function opinion(value: unknown): Feedback {
  const { game, device, text } = record(value);
  if (typeof text !== 'string' || text.trim() === '' || text.length > LONGEST_FEEDBACK || !WRITTEN.test(text.replaceAll(/[\n\t]/gu, ''))) throw invalid();
  return { game: oneOf(game, GAMES), device: oneOf(device, DEVICES), text };
}
