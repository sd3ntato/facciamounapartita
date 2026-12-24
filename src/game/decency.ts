import { refuse } from './errors.ts';

const ANYWHERE = ['merd', 'stronz', 'puttan', 'coglion', 'fanculo', 'vaffa', 'frocio', 'froci', 'ricchion', 'culaton', 'pompin', 'sborr', 'porcodio', 'porcamadon', 'hitler', 'mussolini', 'fuck', 'niger', 'bitch', 'pedofil', 'stupr'];
const ALONE = ['cazzo', 'cazzi', 'cazzone', 'cazzoni', 'cazzata', 'minchia', 'minchione', 'troia', 'zoccola', 'diocane', 'dioporco', 'dioboia', 'figa', 'fica', 'culo', 'negro', 'negra', 'nazi', 'duce', 'troie', 'porco', 'porn', 'porno', 'cunt', 'tette', 'dio', 'gesu', 'madonna', 'allah', 'mongolo', 'handicappato'];
const DIGITS = new Map([['0', 'o'], ['1', 'i'], ['3', 'e'], ['4', 'a'], ['5', 's'], ['7', 't'], ['8', 'b']]);

function plain(name: string): string {
  return name.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '').replace(/\d/gu, digit => DIGITS.get(digit) ?? digit);
}

function squeezed(text: string): string {
  return text.replace(/[^\p{L}]/gu, '').replace(/(.)\1+/gu, '$1');
}

const HIDDEN = ANYWHERE.map(squeezed);
const WHOLE = new Set(ALONE.map(squeezed));

export function decent(name: string): boolean {
  const text = plain(name);
  const whole = squeezed(text);
  return !HIDDEN.some(word => whole.includes(word)) && ![text, ...text.split(/[^\p{L}]+/u)].some(word => WHOLE.has(squeezed(word)));
}

export function insistDecency(name: string): void {
  refuse(!decent(name), 'in classifica serve un altro nome');
}
