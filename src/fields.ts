import { invalid } from './game/errors.ts';

export function record(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw invalid();
  return Object.fromEntries(Object.entries(value));
}

export function oneOf<T extends string | number>(value: unknown, allowed: readonly T[]): T {
  const found = allowed.find(option => option === value);
  if (found === undefined) throw invalid();
  return found;
}

export function below(value: unknown, limit: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value >= limit) throw invalid();
  return value;
}

export function list<T>(value: unknown, limit: number, item: (entry: unknown) => T): T[] {
  if (!Array.isArray(value) || value.length > limit) throw invalid();
  return value.map(item);
}

export function flag(value: unknown): boolean {
  if (typeof value !== 'boolean') throw invalid();
  return value;
}

export function text(value: unknown, shape: RegExp): string {
  if (typeof value !== 'string' || !shape.test(value)) throw invalid();
  return value;
}

export function maybe<T>(value: unknown, shape: (known: unknown) => T): T | null {
  return value === null ? null : shape(value);
}
