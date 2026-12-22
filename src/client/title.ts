let title: string | null = null;

export function callBack(reason: string): void {
  if (!document.hidden) return;
  const plain = title ?? document.title;
  if (title === null) document.addEventListener('visibilitychange', () => {
    document.title = plain;
    title = null;
  }, { once: true });
  title = plain;
  document.title = `${reason} · ${plain}`;
}
