/** Pose of an app card dragged up by the home gesture; the close flight starts from it. Speed is the finger speed in px/s. */
export interface LiftPose { x: number; y: number; scale: number; vx?: number; vy?: number }
interface IconTarget { dx: number; dy: number; scaleX: number; scaleY: number }

const SAMPLES = 36;
/** Position is the softer spring, so the card keeps its throw while it shrinks, then lands with a small bounce. */
const POSITION_SPRING = { frequency: 14, damping: 0.72 };
const SIZE_SPRING = { frequency: 18, damping: 1 };
/** Upward speeds in px/s. The home button has no finger speed, so it uses a fixed one. */
const BUTTON_THROW = 2200;
/** The dragged card follows the finger at about half speed, so a flick needs a push to feel like a throw. */
const FLICK_GAIN = 1.5;
const MIN_THROW = 1700;
const MAX_THROW = 3600;
const MAX_SIDE_THROW = 1200;
/** The drag already shrinks the card, so the flight starts with some shrink speed. From zero, the start looks like a pause. */
const SHRINK_PER_THROW = 1 / 800;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

interface Spring { frequency: number; damping: number }

/** Progress from 0 to 1 of a spring that starts at rest. */
function pull(time: number, { frequency, damping }: Spring): number {
  const decay = Math.exp(-damping * frequency * time);
  if (damping >= 1) return 1 - decay * (1 + frequency * time);
  const wave = frequency * Math.sqrt(1 - damping * damping);
  return 1 - decay * (Math.cos(wave * time) + (damping * frequency / wave) * Math.sin(wave * time));
}

/** Seconds of travel that the same spring adds for each px/s of start speed. */
function carry(time: number, { frequency, damping }: Spring): number {
  if (damping >= 1) return time * Math.exp(-frequency * time);
  const wave = frequency * Math.sqrt(1 - damping * damping);
  return Math.exp(-damping * frequency * time) * Math.sin(wave * time) / wave;
}

/**
 * Close flight of an app: thrown from its pose, then caught by a spring at the icon. Position and size have their own
 * springs, so the card never stops in the middle. One transform list per layer keeps the card and the icon locked.
 */
export function closeFlight(target: IconTarget, seconds: number, lift?: LiftPose): { app: Keyframe[]; icon: Keyframe[] } {
  const from = { x: lift?.x ?? 0, y: lift?.y ?? 0, scale: lift && lift.scale > 0 ? lift.scale : 1 };
  const throwX = clamp(lift?.vx ?? 0, -MAX_SIDE_THROW, MAX_SIDE_THROW);
  const throwY = lift ? -clamp(-(lift.vy ?? 0) * FLICK_GAIN, MIN_THROW, MAX_THROW) : -BUTTON_THROW;
  const pose = (time: number) => {
    const moved = pull(time, POSITION_SPRING);
    const sized = pull(time, SIZE_SPRING) - (throwY * SHRINK_PER_THROW / from.scale) * carry(time, SIZE_SPRING);
    const thrown = carry(time, POSITION_SPRING);
    return {
      x: from.x + (target.dx - from.x) * moved + throwX * thrown,
      y: from.y + (target.dy - from.y) * moved + throwY * thrown,
      sx: from.scale + (target.scaleX - from.scale) * sized,
      sy: from.scale + (target.scaleY - from.scale) * sized,
    };
  };
  const end = pose(seconds);
  const app: Keyframe[] = [];
  const icon: Keyframe[] = [];
  for (let index = 0; index <= SAMPLES; index++) {
    const part = index / SAMPLES;
    const now = pose(part * seconds);
    // Spread the last fraction of a pixel over the flight, so the card lands exactly on the icon.
    const x = now.x + (target.dx - end.x) * part;
    const y = now.y + (target.dy - end.y) * part;
    const sx = now.sx + (target.scaleX - end.sx) * part;
    const sy = now.sy + (target.scaleY - end.sy) * part;
    app.push({ transform: `translate3d(${x}px, ${y}px, 0) scale(${sx}, ${sy})` });
    // The icon copy already has the place and size of the real icon, so its values are relative to it.
    icon.push({ transform: `translate3d(${x - target.dx}px, ${y - target.dy}px, 0) scale(${sx / target.scaleX}, ${sy / target.scaleY})` });
  }
  return { app, icon };
}
