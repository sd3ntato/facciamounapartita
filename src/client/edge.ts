const EDGE = 36;

export function keepEdge(place: HTMLElement, held: (event: TouchEvent) => boolean): void {
  place.addEventListener('touchstart', event => {
    const [touch] = event.changedTouches;
    if (touch === undefined || (touch.clientX >= EDGE && touch.clientX <= innerWidth - EDGE)) return;
    if (event.cancelable && held(event)) event.preventDefault();
  }, { passive: false });
}
