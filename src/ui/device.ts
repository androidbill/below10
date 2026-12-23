/** App-wide actions: installing, refreshing and sharing. */
export const APP_NAME = 'Below 10';
export const APP_VERSION = __APP_VERSION__;

interface InstallPrompt extends Event { prompt(): Promise<unknown> }
let waiting: InstallPrompt | null = null;

// The browser offers installation once, early, so catch it before the screens load.
addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  waiting = event as InstallPrompt;
});
addEventListener('appinstalled', () => { waiting = null; });

export const isInstalled = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

export const isApple = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

/** Opens the browser's install dialog. Returns false if it has none to offer. */
export async function install(): Promise<boolean> {
  if (!waiting) return false;
  const prompt = waiting;
  waiting = null;
  await prompt.prompt();
  return true;
}

/** Fetches any newer version, then reloads. Saved games are kept. */
export async function refresh() {
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    await registration?.update();
    const next = registration?.installing ?? registration?.waiting;
    if (next) {
      await new Promise<void>((done) => {
        next.addEventListener('statechange', () => { if (next.state === 'activated') done(); });
        setTimeout(done, 4000);
      });
    }
  } catch {
    // Offline: reload what we have.
  }
  location.reload();
}

/** Uses the phone's share menu, or copies the link where there isn't one. */
export async function shareApp(): Promise<'shared' | 'copied' | 'failed'> {
  const url = location.origin + location.pathname;
  try {
    if (navigator.share) {
      await navigator.share({ title: APP_NAME, text: `Play ${APP_NAME} with me`, url });
      return 'shared';
    }
    await navigator.clipboard.writeText(url);
    return 'copied';
  } catch (error) {
    // Closing the share menu is not a failure.
    return (error as Error).name === 'AbortError' ? 'shared' : 'failed';
  }
}
