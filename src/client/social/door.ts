import { GOOGLE_CLIENT_ID } from '../../google.ts';

const DOOR = 'https://accounts.google.com/o/oauth2/v2/auth';

export interface Trip {
  readonly state: string;
  readonly nonce: string;
}

export function tripOf(value: unknown): Trip {
  if (typeof value !== 'object' || value === null || !('state' in value) || !('nonce' in value)) throw new Error('a trip to Google is malformed');
  const { state, nonce } = value;
  if (typeof state !== 'string' || typeof nonce !== 'string') throw new Error('a trip to Google is malformed');
  return { state, nonce };
}

function nonceOf(credential: string): unknown {
  const claims: unknown = JSON.parse(atob((credential.split('.')[1] ?? '').replaceAll('-', '+').replaceAll('_', '/')));
  return typeof claims === 'object' && claims !== null && 'nonce' in claims ? claims.nonce : null;
}

export function doorOf(back: string, { state, nonce }: Trip): string {
  return `${DOOR}?${new URLSearchParams({ client_id: GOOGLE_CLIENT_ID, redirect_uri: back, response_type: 'id_token', scope: 'openid profile', prompt: 'select_account', state, nonce }).toString()}`;
}

export function credentialIn(hash: string, trip: Trip | null): string | null {
  const answer = new URLSearchParams(hash.slice(1));
  if (!answer.has('state')) return null;
  if (answer.get('state') !== trip?.state) throw new Error('Google answered a question nobody asked');
  if (answer.get('error') === 'access_denied') return null;
  const credential = answer.get('id_token');
  if (credential === null) throw new Error(`Google refused: ${String(answer.get('error'))}`);
  if (nonceOf(credential) !== trip.nonce) throw new Error('Google answered with the credential of another trip');
  return credential;
}
