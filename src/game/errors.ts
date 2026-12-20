export class GameError extends Error {}

export function refuse(condition: boolean, message: string): void {
  if (condition) throw new GameError(message);
}

export function present<T>(value: T | null | undefined, message: string): T {
  if (value === null || value === undefined) throw new GameError(message);
  return value;
}

export function invalid(): GameError {
  return new GameError('messaggio non valido');
}
