import { refuse } from './errors.ts';

const ANYWHERE = ['merd', 'stronz', 'puttan', 'coglion', 'fanculo', 'vaffa', 'frocio', 'froci', 'ricchion', 'culaton', 'pompin', 'sborr', 'porcodio', 'porcamadon', 'hitler', 'mussolini', 'fuck', 'bitch', 'pedofil', 'stupr'];
const ALONE = ['nigger', 'nigga', 'cazzo', 'cazzi', 'cazzone', 'cazzoni', 'cazzata', 'minchia', 'minchione', 'troia', 'zoccola', 'diocane', 'dioporco', 'dioboia', 'figa', 'fica', 'culo', 'negro', 'negra', 'nazi', 'duce', 'troie', 'porco', 'porn', 'porno', 'cunt', 'tette', 'dio', 'gesu', 'madonna', 'allah', 'mongolo', 'handicappato'];
const DIGITS = new Map([['0', 'o'], ['1', 'i'], ['3', 'e'], ['4', 'a'], ['5', 's'], ['7', 't'], ['8', 'b']]);

const SPLIT = ['porcodio', 'porcamadon'];
const SYLLABLE = 2;

export function lettered(text: string): string {
  return text.replace(/\d/gu, digit => DIGITS.get(digit) ?? digit);
}

function plain(name: string): string {
  return lettered(name.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, ''));
}

function squeezed(text: string): string {
  return text.replace(/(.)\1+/gu, '$1');
}

const HIDDEN = ANYWHERE.map(squeezed);
const MILD = new Set(['cazzo', 'cazzi', 'cazzata', 'minchia', 'culo', 'duce', 'porco', 'tette', 'dio', 'gesu', 'madonna', 'allah'].map(squeezed));
const WHOLE = new Set(ALONE.map(squeezed));

export function decent(name: string): boolean {
  const words = plain(name).split(/[^\p{L}]+/u);
  const spelled = words.every(({ length }) => length <= SYLLABLE);
  return !(spelled ? [words.join('')] : words).map(squeezed).some(word => WHOLE.has(word) || HIDDEN.some(part => word.includes(part)));
}

export function civil(text: string): boolean {
  const words = plain(text).split(/[^\p{L}]+/u).filter(word => word !== '').map(squeezed);
  const pairs = words.slice(1).map((word, index) => `${words[index] ?? ''}${word}`);
  const rude = (word: string): boolean => WHOLE.has(word) && !MILD.has(word);
  return !words.some(word => rude(word) || HIDDEN.some(part => word.includes(part))) && !pairs.some(pair => rude(pair) || SPLIT.some(part => pair.startsWith(part)));
}

export function insistDecency(name: string): void {
  refuse(!decent(name), 'in classifica serve un altro nome');
}
