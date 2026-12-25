import { useCallback, useState } from 'react';

/**
 * Bonus feature: Browser push notifications for live wickets.
 */
export function useWicketNotifications() {
  const supported = typeof window !== 'undefined' && 'Notification' in window;
  const [enabled, setEnabled] = useState<boolean>(
    () => supported && Notification.permission === 'granted' && localStorage.getItem('krikbuzz_alerts') === 'true'
  );

  const toggle = useCallback(async () => {
    if (!supported) return;
    if (enabled) {
      localStorage.setItem('krikbuzz_alerts', 'false');
      setEnabled(false);
      return;
    }
    const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (perm === 'granted') {
      localStorage.setItem('krikbuzz_alerts', 'true');
      setEnabled(true);
    }
  }, [enabled, supported]);

  const notifyWicket = useCallback((title: string, body: string) => {
    if (!enabled || !supported || Notification.permission !== 'granted') return;
    try {
      new Notification(title, { body, icon: '/icon.svg', tag: 'krikbuzz-wicket' });
    } catch {
      // Fallback via service worker when available
      navigator.serviceWorker?.ready.then((reg) => {
        reg.showNotification(title, { body, icon: '/icon.svg', tag: 'krikbuzz-wicket' });
      }).catch(() => {});
    }
  }, [enabled, supported]);

  return { supported, enabled, toggle, notifyWicket };
}
