import { token } from '../../game/random.ts';
import { credentialIn, doorOf, tripOf } from './door.ts';

const TRIP_KEY = 'scala40-google';
const BACK = '/accedi';

export function goToGoogle(): void {
  const trip = { state: token(), nonce: token() };
  sessionStorage.setItem(TRIP_KEY, JSON.stringify(trip));
  location.assign(doorOf(`${location.origin}${BACK}`, trip));
}

export function broughtByGoogle(): string | null {
  const saved = sessionStorage.getItem(TRIP_KEY);
  const { hash } = location;
  if (hash === '') return null;
  sessionStorage.removeItem(TRIP_KEY);
  history.replaceState(null, '', location.pathname);
  return credentialIn(hash, saved === null ? null : tripOf(JSON.parse(saved)));
}
