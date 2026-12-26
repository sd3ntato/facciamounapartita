import type { Grant } from '../../protocol.ts';
import { hex, proofOf, recoveryCode, recoveryProof } from '../../password.ts';
import { grantOf } from '../shapes.ts';
import { read, write } from './asking.ts';
import { nothing, words } from './shapes.ts';

function grain(): string {
  return hex(crypto.getRandomValues(new Uint8Array(32)).buffer);
}

export async function proven(name: string, password: string): Promise<string> {
  return proofOf(password, await read('salt', { name }, words));
}

export interface Registered {
  readonly grant: Grant;
  readonly code: string;
}

export async function registerWith(name: string, password: string): Promise<Registered> {
  const salt = grain();
  const code = recoveryCode();
  const grant = await write('register', { name, salt, proof: await proofOf(password, salt), recovery: await recoveryProof(code) }, grantOf);
  return { grant, code };
}

export async function newRecovery(name: string, password: string): Promise<string> {
  const code = recoveryCode();
  await write('recovery', { proof: await proven(name, password), recovery: await recoveryProof(code) }, nothing);
  return code;
}

export async function enterAs(name: string, password: string): Promise<Grant> {
  return write('enter-with', { name, proof: await proven(name, password) }, grantOf);
}

export async function renew(name: string, current: string, next: string): Promise<Grant> {
  const salt = grain();
  return write('password', { proof: await proven(name, current), salt, renewed: await proofOf(next, salt) }, grantOf);
}
