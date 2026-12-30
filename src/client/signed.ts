export function signed(points: number): string {
  return points > 0 ? `+${String(points)}` : negative(points);
}

export function negative(points: number): string {
  return points < 0 ? `−${String(-points)}` : String(points);
}
