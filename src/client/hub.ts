import './pages.ts';
import { wireAccount } from './signin.ts';
import { titleOf } from './tallied.ts';

wireAccount(grant => Promise.resolve(titleOf(grant)));
