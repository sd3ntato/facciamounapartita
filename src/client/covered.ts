export function uncovered(act: () => void, signal: AbortSignal): void {
  const cover = frameElement;
  if (cover?.hasAttribute('inert') !== true) {
    act();
    return;
  }
  const watching = new MutationObserver(() => {
    watching.disconnect();
    act();
  });
  watching.observe(cover, { attributeFilter: ['inert'] });
  signal.addEventListener('abort', () => { watching.disconnect(); });
}
