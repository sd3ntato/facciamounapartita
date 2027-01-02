import { dress } from '../dressing.ts';
import { savedGrant } from '../memory.ts';
import { followTastes, sentTastes, unsentTastes } from '../tastes.ts';
import { applyTheme } from '../theme.ts';
import { write } from './asking.ts';
import { refreshMe, watchMe } from './me.ts';
import { nothing } from './shapes.ts';

async function send(): Promise<void> {
  const tastes = unsentTastes();
  if (savedGrant() === null || Object.keys(tastes).length === 0) return;
  await write('tastes', { tastes }, nothing);
  sentTastes(tastes);
  await refreshMe();
}

export function shareTastes(): void {
  send().catch((error: unknown) => { console.error(error); });
}

export function followAccount(): void {
  refreshMe().catch((error: unknown) => { console.error(error); });
}

watchMe(known => {
  if (known === null) return;
  if (followTastes(known.tastes)) {
    applyTheme();
    dress();
  }
  shareTastes();
});
