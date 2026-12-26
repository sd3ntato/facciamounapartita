import './pages.ts';
import { startPulse } from './social/pulse.ts';
import { wireAccount } from './signin.ts';
import { titleOf } from './tallied.ts';

startPulse();
wireAccount(grant => Promise.resolve(titleOf(grant)));
