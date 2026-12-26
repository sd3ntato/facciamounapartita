import type { Grant, Stats } from '../protocol.ts';
import { forgetGrant, saveGrant, stillSaved } from './memory.ts';
import { apiPath } from './link.ts';
import { page } from './page.ts';
import { grantOf, statsOf } from './shapes.ts';
import { tell } from './visits.ts';

export async function body(response: Response): Promise<unknown> {
  if (!response.ok) throw new Error(`${response.url} answered ${String(response.status)}: ${await response.text()}`);
  return response.json();
}

export function signedIn(grant: Grant): void {
  saveGrant(grant);
  tell('signed', '');
}

export async function signIn(credential: string): Promise<void> {
  const response = await fetch('/api/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ credential }) });
  signedIn(grantOf(await body(response)));
}

export async function statsWith(grant: Grant): Promise<Stats | null> {
  const response = await fetch(apiPath(page().game, 'me'), { headers: { Authorization: `Bearer ${grant.session}` } });
  if (response.status !== 401) return statsOf(await body(response));
  if (stillSaved(grant)) forgetGrant();
  return null;
}

export function signOut(): void {
  forgetGrant();
}
