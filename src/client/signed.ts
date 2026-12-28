export function signed(points: number): string {
  return points > 0 ? `+${String(points)}` : String(points);
}
