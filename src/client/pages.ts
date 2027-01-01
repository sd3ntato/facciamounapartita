import { tableCode } from './link.ts';
import { wireTrials } from './trials.ts';
import { wireVisits } from './visits.ts';

const code = tableCode();
if (code === null) {
  wireVisits();
  wireTrials();
} else location.replace(`/scala40#${code}`);
