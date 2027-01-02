import { studied } from '../game/kin.ts';
import type { Grant } from '../protocol.ts';
import { wireAbsence } from './absence.ts';
import { statsWith } from './account.ts';
import { moveBubbles } from './bubbles.ts';
import { wireChallenge } from './challenging.ts';
import { wire } from './controls.ts';
import { wireDecks } from './decking.ts';
import { framed } from './device.ts';
import { element, make } from './dom.ts';
import { wireDrag } from './drag.ts';
import { announceFound } from './found.ts';
import { wireGestures } from './gesture.ts';
import { wireHelp } from './help.ts';
import { wireHint } from './hinting.ts';
import { startTrial, wireHome } from './home.ts';
import { startLessons } from './review/training.ts';
import { wireReview } from './review/reviewing.ts';
import { enterTable } from './entering.ts';
import { keepFaces } from './face.ts';
import { lessonAsked, tableCode, trialAsked } from './link.ts';
import { savedName, stillSaved } from './memory.ts';
import { wirePrize } from './prize.ts';
import { replay } from './motion.ts';
import { type Page, usePage } from './page.ts';
import { wireSaving } from './saving.ts';
import { paint } from './screens.ts';
import { keepSeeking, wireSeeking } from './seeking.ts';
import { wireCursor } from './sharing.ts';
import { wireAccount } from './signin.ts';
import { wireSound } from './sounds.ts';
import { changed, onChange } from './store.ts';
import { watchMe } from './social/me.ts';
import { renderCompany } from './social/company.ts';
import { startPulse } from './social/pulse.ts';
import { wireStudy } from './studying.ts';
import { knownAs, tallied } from './tallied.ts';
import { renderTalk, wireTalk } from './talking.ts';
import { wireUndo } from './undoing.ts';
import { carryVisit, wireVisits } from './visits.ts';

async function greeting(grant: Grant): Promise<string | null> {
  const stats = await statsWith(grant);
  if (stats === null) return null;
  if (stillSaved(grant)) for (const id of ['name', 'player']) element(id, HTMLInputElement).value ||= knownAs(grant) ?? '';
  return tallied(grant, stats);
}

function leaveOutside(): void {
  const base = make('base', '', '');
  base.target = '_top';
  document.head.append(base);
}

export function openPage(page: Page): void {
  usePage(page);
  const inside = framed();
  document.body.classList.toggle('framed', inside);
  if (inside) leaveOutside();
  wireVisits();
  wireStudy();
  addEventListener('load', keepFaces);
  addEventListener('hashchange', () => {
    carryVisit();
    location.reload();
  });
  addEventListener('resize', () => {
    changed();
    moveBubbles();
  });
  wireSaving();
  onChange(paint);
  onChange(replay);
  onChange(renderTalk);
  onChange(renderCompany);
  wire();
  wireGestures();
  wireDrag();
  wireCursor();
  wireAbsence();
  wireSound();
  wireHome();
  wireDecks('le vedi solo tu, gli altri tengono le loro');
  wirePrize();
  wireChallenge();
  wireSeeking();
  wireTalk();
  wireHelp();
  wireHint();
  wireUndo();
  wireReview();
  element('name', HTMLInputElement).value = savedName() ?? '';
  if (!inside) {
    watchMe(changed);
    startPulse();
    wireAccount(greeting);
  }
  const code = tableCode();
  if (code !== null) {
    enterTable(code);
    keepSeeking(code);
  }
  const theme = lessonAsked();
  if (theme !== null && studied(page.game)) startLessons(theme);
  announceFound();
  paint();
  if (inside && trialAsked()) startTrial();
}
