import type { Errand } from '../../review/report.ts';
import { USUAL } from '../../review/review.ts';
import { REVIEWERS } from '../../review/studies.ts';

addEventListener('message', ({ data }: MessageEvent<Errand>) => {
  if (data.type === 'review') REVIEWERS[data.assignment.game].review(data.assignment, report => { postMessage(report); }, USUAL);
  else if (data.type === 'attempt') postMessage(REVIEWERS[data.trial.game].attempt(data.trial));
  else postMessage(REVIEWERS[data.request.game].show(data.request));
});
