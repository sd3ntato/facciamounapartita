const GOOGLE_SCRIPT = 'https://accounts.google.com/gsi/client';
const READY_WITHIN = 10_000;

export function loadGoogle(): Promise<void> {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = GOOGLE_SCRIPT;
    script.addEventListener('load', () => { resolve(); });
    script.addEventListener('error', () => { reject(new Error('Google sign-in could not be loaded')); });
    document.head.append(script);
  });
}

export function drawn(holder: HTMLElement): Promise<void> {
  return new Promise((resolve, reject) => {
    const watcher = new MutationObserver(() => {
      if (holder.querySelector('iframe') === null || holder.querySelector('[role=button]') !== null) return;
      clearTimeout(timer);
      watcher.disconnect();
      resolve();
    });
    const timer = setTimeout(() => {
      watcher.disconnect();
      reject(new Error('Google sign-in button never finished drawing'));
    }, READY_WITHIN);
    watcher.observe(holder, { subtree: true, childList: true });
  });
}
