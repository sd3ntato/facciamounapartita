import { wireDress } from './dressing.ts';
import { tableCode } from './link.ts';
import { wireTrials } from './trials.ts';
import { followAccount } from './social/tastes.ts';
import { wireVisits } from './visits.ts';

const code = tableCode();
if (code === null) {
  wireDress();
  wireVisits();
  if (document.getElementById('signin') === null) followAccount();
  wireTrials();
} else location.replace(`/scala40#${code}`);
