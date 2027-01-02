const SECOND = 1000;
const MINUTE = 60;

function two(value: number): string {
  return String(value).padStart(2, '0');
}

export function clock(spent: number): string {
  const seconds = Math.round(spent / SECOND);
  const [hours, minutes] = [Math.floor(seconds / MINUTE / MINUTE), Math.floor(seconds / MINUTE) % MINUTE];
  return hours === 0 ? `${String(minutes)}:${two(seconds % MINUTE)}` : `${String(hours)}:${two(minutes)}:${two(seconds % MINUTE)}`;
}
