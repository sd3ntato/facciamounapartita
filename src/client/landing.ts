export function fanOf(seat: number): string {
  return `.seats [data-seat="${String(seat)}"] .back:last-child`;
}

export function measured(selector: string): DOMRect {
  const found = document.querySelector(selector);
  if (found === null) throw new Error(`${selector} is not on the table`);
  return found.getBoundingClientRect();
}
