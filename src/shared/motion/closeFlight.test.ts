import { describe, expect, it } from 'vitest';
import { closeFlight } from './closeFlight';

const screen = { width: 412, height: 915 };
const icons = {
  dock: { dx: -52, dy: 348, scaleX: 62 / 412, scaleY: 62 / 915 },
  grid: { dx: 146, dy: -302, scaleX: 62 / 412, scaleY: 62 / 915 },
};
const lift = { x: 6, y: -90, scale: 0.82, vx: 0, vy: -1800 };
const read = (frame: Keyframe) => (String(frame.transform).match(/-?[\d.]+(?:e-?\d+)?(?=px|,|\))/g) ?? []).map(Number).filter((_, i) => i !== 2);

/** Absolute center and size of the card in each frame. */
const path = (target: typeof icons.dock, from?: typeof lift) => closeFlight(target, 0.48, from).app.map(frame => {
  const [x, y, sx, sy] = read(frame);
  return { x, y, sx, sy };
});

describe('close flight', () => {
  const cases = Object.entries(icons).flatMap(([name, target]) => [
    { name: `${name}, home button`, target, from: undefined }, { name: `${name}, swipe`, target, from: lift },
  ]);

  it.each(cases)('starts at the pose, lands on the icon, and never stalls on the way ($name)', ({ target, from }) => {
    const frames = path(target, from);
    const last = frames[frames.length - 1];
    expect(frames[0].x).toBeCloseTo(from?.x ?? 0);
    expect(frames[0].y).toBeCloseTo(from?.y ?? 0);
    expect(frames[0].sx).toBeCloseTo(from?.scale ?? 1);
    expect(frames[0].sy).toBeCloseTo(from?.scale ?? 1);
    // It comes to rest. A last frame that still moves reads as a jerk.
    expect(Math.hypot(last.x - frames[frames.length - 2].x, last.y - frames[frames.length - 2].y)).toBeLessThan(0.5);
    expect(last.x).toBeCloseTo(target.dx);
    expect(last.y).toBeCloseTo(target.dy);
    expect(last.sx).toBeCloseTo(target.scaleX);
    expect(last.sy).toBeCloseTo(target.scaleY);
    // A plateau shows as a frame that is much slower than the frames on both sides.
    const steps = frames.slice(1).map((frame, i) => Math.hypot(
      frame.x - frames[i].x, frame.y - frames[i].y, (frame.sx - frames[i].sx) * screen.width, (frame.sy - frames[i].sy) * screen.height,
    ));
    const flight = steps.slice(0, 17);
    flight.forEach((step, i) => {
      const slowest = Math.min(Math.max(...flight.slice(0, i), 0), Math.max(...flight.slice(i + 1), 0));
      expect(step, `frame ${i}`).toBeGreaterThan(slowest * 0.6);
    });
  });

  it('moves at once: the first frames are already close to full speed, so the start does not hesitate', () => {
    for (const { target, from } of cases) {
      const frames = path(target, from);
      const widths = frames.slice(1).map((frame, i) => frames[i].sx - frame.sx);
      expect(widths[0]).toBeGreaterThan(Math.max(...widths) * 0.4);
    }
  });

  it('rises above the release point first, then lands on a dock icon without dipping under it', () => {
    for (const from of [undefined, lift]) {
      const ys = path(icons.dock, from).map(frame => frame.y);
      expect(Math.min(...ys)).toBeLessThan((from?.y ?? 0) - 15);
      expect(Math.max(...ys)).toBeLessThan(icons.dock.dy + 0.5);
    }
  });

  it('still bounces a little past a grid icon', () => {
    for (const from of [undefined, lift]) {
      expect(Math.min(...path(icons.grid, from).map(frame => frame.y))).toBeLessThan(icons.grid.dy - 4);
    }
  });

  it('throws a fast flick higher than a slow release', () => {
    const top = (vy: number) => Math.min(...path(icons.dock, { ...lift, vy }).map(frame => frame.y));
    expect(top(-2800)).toBeLessThan(top(-700) - 15);
    expect(top(-90000)).toBe(top(-3000));
  });

  it('keeps the card and the icon layer on the same path', () => {
    const { app, icon } = closeFlight(icons.dock, 0.48, lift);
    app.forEach((frame, i) => {
      const [ax, ay, asx] = read(frame);
      const [ix, iy, isx] = read(icon[i]);
      expect(ax).toBeCloseTo(icons.dock.dx + ix);
      expect(ay).toBeCloseTo(icons.dock.dy + iy);
      expect(asx).toBeCloseTo(isx * icons.dock.scaleX);
    });
  });
});
