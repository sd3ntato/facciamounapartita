export function onAway(leave: () => void, comeBack: () => void): () => void {
  const returned = ({ persisted }: PageTransitionEvent): void => { if (persisted) comeBack(); };
  addEventListener('pagehide', leave);
  addEventListener('pageshow', returned);
  return () => {
    removeEventListener('pagehide', leave);
    removeEventListener('pageshow', returned);
  };
}
