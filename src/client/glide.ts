export function glide(item: HTMLElement, box: DOMRect, to: DOMRect, width: number, duration: number): void {
  const aside = to.width > to.height;
  const landing = `rotate(${aside ? '90' : '0'}deg) scale(${String((aside ? to.height : to.width) / width)})`;
  item.classList.add('ghost', 'swept');
  item.style.width = `${String(box.width)}px`;
  document.body.append(item);
  const x = to.left + to.width / 2 - box.width / 2;
  const y = to.top + to.height / 2 - item.getBoundingClientRect().height / 2;
  const flight = item.animate([
    { transform: `translate(${String(box.left)}px, ${String(box.top)}px)`, opacity: 1 },
    { transform: `translate(${String(x)}px, ${String(y)}px) ${landing}`, opacity: 1 },
  ], { duration, easing: 'ease-in-out', fill: 'forwards' });
  flight.addEventListener('finish', () => { item.remove(); });
}
