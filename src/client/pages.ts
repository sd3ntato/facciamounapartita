import { tableCode } from './link.ts';
import { wireVisits } from './visits.ts';

const code = tableCode();
if (code === null) wireVisits();
else location.replace(`/scala40#${code}`);
