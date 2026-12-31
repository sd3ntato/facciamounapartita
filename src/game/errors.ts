export class GameError extends Error {}

export class Stranded extends Error {}

export function refuse(condition: boolean, message: string): void {
  if (condition) throw new GameError(message);
}

export function present<T>(value: T | null | undefined, message: string): T {
  if (value === null || value === undefined) throw new GameError(message);
  return value;
}

export function entry<T>(list: readonly T[], index: number, what: string): T {
  const found = list[index];
  if (found === undefined) throw new Error(`${what} ${String(index)} does not exist`);
  return found;
}

export function invalid(): GameError {
  return new GameError('messaggio non valido');
}
