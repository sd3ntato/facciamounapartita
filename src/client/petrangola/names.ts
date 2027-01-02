import { type Shape, worthOf } from '../../petrangola/hands.ts';

const SHAPES: Readonly<Record<Exclude<Shape, 'points'>, string>> = { aces: 'tre assi', run: 'scala', triple: 'tris' };

export function worthName(hand: readonly number[]): string {
  const { shape, points } = worthOf(hand);
  return shape === 'points' ? String(points) : SHAPES[shape];
}

export function heldName(hand: readonly number[]): string {
  const { shape } = worthOf(hand);
  const name = worthName(hand);
  return shape === 'run' ? `una ${name}` : shape === 'triple' ? `un ${name}` : name;
}
