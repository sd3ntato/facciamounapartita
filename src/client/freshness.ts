let opened: string | null = null;
let stale = false;

export function outrun(): boolean {
  return stale;
}

export function keepUp(version: string): void {
  opened ??= version;
  if (opened === version) return;
  stale = true;
  location.reload();
}
