import { isJoker } from '../../game/french.ts';
import { weighing } from '../weighing.ts';

export const weight = weighing(isJoker);
