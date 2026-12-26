import type { Grant } from '../../protocol.ts';
import { hex, proofOf } from '../../password.ts';
import { grantOf } from '../shapes.ts';
import { read, write } from './asking.ts';
import { nothing, words } from './shapes.ts';

function grain(): string {
  return hex(crypto.getRandomValues(new Uint8Array(32)).buffer);
}

async function proven(name: string, password: string): Promise<string> {
  return proofOf(password, await read('salt', { name }, words));
}

export async function registerWith(name: string, password: string): Promise<Grant> {
  const salt = grain();
  return write('register', { name, salt, proof: await proofOf(password, salt) }, grantOf);
}

export async function enterAs(name: string, password: string): Promise<Grant> {
  return write('enter-with', { name, proof: await proven(name, password) }, grantOf);
}

export async function renew(name: string, current: string, next: string): Promise<void> {
  const salt = grain();
  await write('password', { proof: await proven(name, current), salt, renewed: await proofOf(next, salt) }, nothing);
}
