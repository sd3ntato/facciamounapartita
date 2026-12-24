import { WHOLE } from '../../tressette/cards.ts';

const PARTS = ['', '⅓', '⅔'];

export function written(thirds: number): string {
  const whole = Math.floor(thirds / WHOLE);
  const part = PARTS[thirds % WHOLE] ?? '';
  return whole === 0 && part !== '' ? part : `${String(whole)}${part === '' ? '' : ` ${part}`}`;
}
