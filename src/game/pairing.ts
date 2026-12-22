const PAIRED = 4;

export function allied(one: number, other: number, seats: number): boolean {
  return one === other || (seats === PAIRED && (one - other) % 2 === 0);
}

export function together(own: readonly number[]): number[] {
  return own.map((_, seat) => own.reduce((total, points, other) => total + (allied(seat, other, own.length) ? points : 0), 0));
}

export function sidesOf(seats: number): number[][] {
  const all = Array.from({ length: seats }, (_, seat) => seat);
  return all.map(seat => all.filter(other => allied(seat, other, seats))).filter(([first], seat) => first === seat);
}

export function leadersOf(points: readonly number[]): number[] {
  const best = Math.max(...points);
  const leaders = points.flatMap((own, seat) => (own === best ? [seat] : []));
  const [first] = leaders;
  if (first === undefined) throw new Error('nobody has played');
  return leaders.every(seat => allied(first, seat, points.length)) ? leaders : [];
}
