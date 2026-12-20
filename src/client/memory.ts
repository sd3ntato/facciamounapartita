const NAME_KEY = 'scala40-name';

function seatKey(code: string): string {
  return `scala40-seat-${code}`;
}

export function savedSeat(code: string): string | null {
  return localStorage.getItem(seatKey(code));
}

export function saveSeat(code: string, token: string): void {
  localStorage.setItem(seatKey(code), token);
}

export function savedName(): string | null {
  return localStorage.getItem(NAME_KEY);
}

export function saveName(name: string): void {
  localStorage.setItem(NAME_KEY, name);
}
