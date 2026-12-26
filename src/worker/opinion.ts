import { oneOf, record } from '../fields.ts';
import { type Feedback, LONGEST_FEEDBACK, type Topic } from '../feedback.ts';
import { invalid } from '../game/errors.ts';
import { DEVICES } from '../visiting.ts';

const TOPICS: readonly Topic[] = ['scala40', 'briscola', 'scopa', 'burraco', 'tressette', 'tornei'];
const WRITTEN = /^[^\p{Cc}]*$/u;

export function opinion(value: unknown): Feedback {
  const { game, device, text } = record(value);
  if (typeof text !== 'string' || text.trim() === '' || text.length > LONGEST_FEEDBACK || !WRITTEN.test(text.replaceAll(/[\n\t]/gu, ''))) throw invalid();
  return { game: oneOf(game, TOPICS), device: oneOf(device, DEVICES), text };
}
