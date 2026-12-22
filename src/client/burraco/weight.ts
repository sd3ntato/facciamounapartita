import { isWild } from '../../burraco/meld.ts';
import { weighing } from '../weighing.ts';

export const weight = weighing(isWild);
