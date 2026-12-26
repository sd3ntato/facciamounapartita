export const SHORTEST_PASSWORD = 8;
export const LONGEST_PASSWORD = 128;
export const SECRET = /^[0-9a-f]{64}$/u;
export const TOO_WEAK = 'password troppo facile da indovinare, scegline un’altra';
const ROUNDS = 600_000;
const BITS = 256;

export function hex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function proofOf(password: string, salt: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(password.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(salt), iterations: ROUNDS }, key, BITS));
}

export async function sealed(proof: string): Promise<string> {
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(proof)));
}

const SIGNS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const GROUPS = 4;
const GROUP = 4;

export function recoveryCode(): string {
  const signs = Array.from(crypto.getRandomValues(new Uint8Array(GROUPS * GROUP)), byte => SIGNS.charAt(byte % SIGNS.length)).join('');
  return Array.from({ length: GROUPS }, (_, index) => signs.slice(index * GROUP, (index + 1) * GROUP)).join('-');
}

export async function recoveryProof(code: string): Promise<string> {
  return sealed(code.toUpperCase().replace(/[^A-Z0-9]/gu, ''));
}

const COMMON = ['password', 'passw0rd', '12345678', '123456789', '1234567890', '87654321', 'qwertyui', 'qwertyuiop', 'qwerty123', 'asdfghjkl', 'abcd1234', 'abc12345', 'password1', 'iloveyou', 'juventus', 'francesco', 'alessandro', 'amoremio', 'ciaociao', 'scala40', 'scopone', 'briscola', 'tressette', 'burraco'];

export function weak(password: string, name: string): boolean {
  const plain = password.toLowerCase();
  return COMMON.includes(plain) || COMMON.includes(plain.replace(/[\d!.]+$/u, '')) || new Set(plain).size < 4 || plain.includes(name.toLowerCase());
}
