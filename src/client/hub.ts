import './pages.ts';
import { startPulse } from './social/pulse.ts';
import { wireAccount } from './signin.ts';
import { read } from './social/asking.ts';
import { linked, whenOf } from './social/parts.ts';
import { cupsOf } from './social/shapes.ts';
import { wireDress } from './decking.ts';
import { element } from './dom.ts';
import { ofGame, TITLES } from '../game/kin.ts';
import { wireFavourites } from './favourites.ts';
import { wireFinding } from './finding.ts';
import { wireSaving } from './saving.ts';
import { titleOf } from './tallied.ts';

wireFavourites();
wireFinding();
wireDress();
startPulse();
wireSaving();
wireAccount(grant => Promise.resolve(titleOf(grant)));

async function announce(): Promise<void> {
  const next = (await read('cups', {}, cupsOf)).find(({ state }) => state === 'open');
  if (next === undefined) return;
  const line = element('next-cup', HTMLParagraphElement);
  line.append(linked(`${next.title}, torneo ${ofGame(TITLES[next.game].toLowerCase())}`, `/torneo/${next.id}`), ` · ${whenOf(next.starts)}`);
  line.hidden = false;
}

announce().catch((error: unknown) => { console.error(error); });
