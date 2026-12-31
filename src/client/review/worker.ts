import type { Errand } from '../../review/report.ts';
import { REVIEWERS } from '../../review/studies.ts';

addEventListener('message', ({ data }: MessageEvent<Errand>) => {
  if (data.type === 'attempt') postMessage(REVIEWERS[data.trial.game].attempt(data.trial));
  else postMessage(REVIEWERS[data.request.game].show(data.request));
});
