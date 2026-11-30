// Counting events with GoatCounter (no cookies, no personal data).
// Only fixed labels are sent, never what a visitor types (open question Q21).
type GC = { count?: (o: { path: string; title?: string; event: boolean }) => void };

export function track(path: string, title?: string) {
  const send = () => (window as unknown as { goatcounter?: GC }).goatcounter?.count?.({ path, title, event: true });
  if (document.readyState === 'complete') send();
  else window.addEventListener('load', send, { once: true });
}
