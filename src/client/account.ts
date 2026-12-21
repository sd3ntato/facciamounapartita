import type { Stats } from '../protocol.ts';
import { send } from './channel.ts';
import { forgetGrant, saveGrant, savedGrant } from './memory.ts';
import { grantOf, statsOf } from './shapes.ts';
import { store } from './store.ts';

async function body(response: Response): Promise<unknown> {
  if (!response.ok) throw new Error(`${response.url} answered ${String(response.status)}: ${await response.text()}`);
  return response.json();
}

export async function signIn(credential: string): Promise<void> {
  const response = await fetch('/api/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ credential }) });
  const grant = grantOf(await body(response));
  saveGrant(grant);
  if (store.view?.you === null) send({ type: 'resume', token: null, session: grant.session });
}

export async function myStats(): Promise<Stats | null> {
  const grant = savedGrant();
  if (grant === null) return null;
  const response = await fetch('/api/me', { headers: { Authorization: `Bearer ${grant.session}` } });
  if (response.status !== 401) return statsOf(await body(response));
  forgetGrant();
  return null;
}

export function signOut(): void {
  forgetGrant();
}
