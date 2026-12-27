import { closeFlight, type LiftPose } from './closeFlight';

/** Part of the flight in which the card turns into its icon. The home screen takes over when it ends. */
const FADE_START = 0.12;
const FADE_END = 0.42;
/** The flying copy is softer than the real icon, so it blends into it. A swap in one frame looks like a flicker. */
const HANDOVER_MS = 140;

let settle: (() => void) | undefined;
let clear: (() => void) | undefined;

/** Finish a running close at once, so another action never waits for it or commits before it. */
export function settleLiveClose(): void {
  settle?.();
  clear?.();
}

/** True until the home screen has taken over. */
export const isLiveClosing = () => settle !== undefined;

const closeMs = () => (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ios-app-close-duration')) || 0.48) * 1000;

/**
 * Close an app by moving its real card. A view transition must first take pictures of both screens, and the card stands
 * still under the lifted finger while it does. Here the movement starts on the next frame, and the switch to the home
 * screen (`commit`) runs behind the flight, after the card has turned into its icon.
 * Returns false if the card or its icon cannot be measured. Then nothing has changed.
 */
export function startLiveClose(appId: string, commit: () => void, lift?: LiftPose): boolean {
  const surface = document.querySelector<HTMLElement>('[data-app-surface]');
  const layer = surface?.parentElement;
  const launcher = Array.from(document.querySelectorAll<HTMLElement>('[data-launch-app]')).find(element => element.dataset.launchApp === appId);
  const icon = launcher?.querySelector<HTMLElement>('.phone-app-icon');
  if (!surface?.animate || !layer || !icon) return false;
  const bounds = layer.getBoundingClientRect();
  const target = icon.getBoundingClientRect();
  if (!(bounds.width > 0 && bounds.height > 0 && target.width > 0 && target.height > 0)) return false;

  const duration = closeMs();
  const flight = closeFlight({
    dx: target.x + target.width / 2 - bounds.x - bounds.width / 2,
    dy: target.y + target.height / 2 - bounds.y - bounds.height / 2,
    scaleX: target.width / bounds.width,
    scaleY: target.height / bounds.height,
  }, duration / 1000, lift);

  // The icon copy rides on the card. The real icon stays hidden until the copy lands on it.
  const ghost = icon.cloneNode(true) as HTMLElement;
  ghost.setAttribute('data-close-ghost', '');
  ghost.setAttribute('aria-hidden', 'true');
  Object.assign(ghost.style, {
    left: `${target.x - bounds.x}px`, top: `${target.y - bounds.y}px`, width: `${target.width}px`, height: `${target.height}px`,
  });
  const badge = launcher?.querySelector<HTMLElement>('.phone-app-badge');
  const hidden = [icon, badge].filter((el): el is HTMLElement => Boolean(el));
  for (const element of hidden) element.style.visibility = 'hidden';
  layer.appendChild(ghost);
  surface.dataset.closing = '';

  const move: KeyframeAnimationOptions = { duration, easing: 'linear', fill: 'both' };
  const fade: KeyframeAnimationOptions = { delay: duration * FADE_START, duration: duration * (FADE_END - FADE_START), fill: 'both' };
  const card = [surface.animate(flight.app, move), surface.animate([{ opacity: 1 }, { opacity: 0 }], fade)];
  const ghostMove = ghost.animate(flight.icon, move);
  const ghostFade = ghost.animate([{ opacity: 0 }, { opacity: 1 }], fade);
  // Without a start time, the browser first prepares the layers and only then starts, which holds the card for more frames.
  const now = document.timeline?.currentTime;
  if (now != null) for (const animation of [...card, ghostMove, ghostFade]) animation.startTime = now;

  settle = () => {
    settle = undefined;
    clearTimeout(timer);
    try { commit(); } finally {
      for (const animation of card) animation.cancel();
      delete surface.dataset.closing;
    }
  };
  const timer = setTimeout(() => settle?.(), duration * FADE_END);
  const showIcon = () => { for (const element of hidden) element.style.visibility = ''; };
  const clearThis = () => {
    if (clear !== clearThis) return;
    clear = undefined;
    ghost.remove();
    showIcon();
  };
  clear = clearThis;
  void ghostMove.finished.then(() => {
    if (clear !== clearThis) return;
    settle?.();
    showIcon();
    badge?.animate([{ opacity: 0 }, { opacity: 1 }], HANDOVER_MS);
    return ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: HANDOVER_MS, fill: 'forwards' }).finished.then(clearThis);
  }).catch(() => {});
  return true;
}
