/** Wait until the first screen has settled, so the offline download does not compete with it. */
const REGISTER_DELAY_MS = 4000;

/** Only production builds cache assets; development remains uncached. */
export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const register = () => {
    void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { updateViaCache: 'none' })
      .then(registration => {
        // Long-lived browser/PWA windows should discover new deployments too.
        window.addEventListener('focus', () => {
          void registration.update().catch(error => console.warn('Offline update check failed:', error));
        });
      })
      .catch(error => console.warn('Offline registration failed:', error));
  };
  const schedule = () => { window.setTimeout(register, REGISTER_DELAY_MS); };
  if (document.readyState === 'complete') schedule();
  else window.addEventListener('load', schedule, { once: true });
}
