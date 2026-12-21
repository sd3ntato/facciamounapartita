const NAME = /^[\p{L}\p{N}](?:[\p{L}\p{N} _'-]{0,14}[\p{L}\p{N}])?$/u;

export const NAME_RULE = 'il nome deve avere da 1 a 16 lettere o numeri';

export function validName(name: string): boolean {
  return NAME.test(name);
}
