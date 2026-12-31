import { ACCESS_NEEDED, SOCIAL } from '../../social.ts';
import { forgetGrant, savedGrant, stillSaved } from '../memory.ts';
import { worded } from '../wording.ts';

export class Rejection extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function ask<T>(path: string, request: RequestInit, shape: (value: unknown) => T): Promise<T> {
  const grant = savedGrant();
  const headers = { ...grant === null ? {} : { Authorization: `Bearer ${grant.session}` }, ...typeof request.body !== 'string' ? {} : { 'Content-Type': 'application/json' } };
  const response = await fetch(`${SOCIAL}${path}`, { ...request, headers });
  if (response.status === ACCESS_NEEDED && grant !== null && stillSaved(grant)) forgetGrant();
  if (!response.ok) throw new Rejection(response.status, await response.text());
  return shape(await response.json());
}

export function read<T>(path: string, asked: Readonly<Record<string, string>>, shape: (value: unknown) => T): Promise<T> {
  const search = new URLSearchParams(asked).toString();
  return ask(search === '' ? path : `${path}?${search}`, {}, shape);
}

export function write<T>(path: string, body: Readonly<Record<string, unknown>>, shape: (value: unknown) => T): Promise<T> {
  return ask(path, { method: 'POST', body: JSON.stringify(body), keepalive: true }, shape);
}

export function send<T>(path: string, body: Blob, shape: (value: unknown) => T): Promise<T> {
  return ask(path, { method: 'POST', body }, shape);
}

export function reason(error: unknown): string {
  if (error instanceof Rejection && error.status < 500) return error.status === 429 ? 'troppe richieste, riprova tra un minuto' : worded(error.message);
  console.error(error);
  return 'non riesce, riprova tra poco';
}
