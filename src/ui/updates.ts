import { registerSW } from 'virtual:pwa-register';

const EVERY_MS = 5 * 60_000;

/**
 * Looks for a newer version on opening, on coming back to the app, on reconnecting
 * and every few minutes. A new version installs and reloads the app by itself;
 * saved games carry on from where they were.
 */
export function keepUpToDate() {
  registerSW({
    immediate: true,
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      const check = () => {
        if (navigator.onLine) registration.update().catch(() => {});
      };
      check();
      setInterval(check, EVERY_MS);
      addEventListener('online', check);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check();
      });
    },
  });
}
