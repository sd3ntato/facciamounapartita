export const LONGEST_NAME = 16;

const NAME = new RegExp(`^[\\p{L}\\p{N}](?:[\\p{L}\\p{N} _'-]{0,${String(LONGEST_NAME - 2)}}[\\p{L}\\p{N}])?$`, 'u');

export const NAME_RULE = `il nome deve avere da 1 a ${String(LONGEST_NAME)} lettere o numeri`;

export function validName(name: string): boolean {
  return NAME.test(name);
}
