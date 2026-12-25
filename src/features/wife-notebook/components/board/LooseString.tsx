import { useEffect, useRef } from 'react';
import { CANVAS_HEIGHT, CANVAS_WIDTH, CARD_WIDTH, PIN_OFFSET_X, PIN_OFFSET_Y, calculateYarnStringCurve } from '../../graphEngine';
import type { PlacedNode } from '../../types';
import { YARN_NEUTRAL } from './yarn';

/** Loose end that dangles beside the card, clear of its text. */
export function danglingPath(x: number, y: number): string {
  const edge = x + CARD_WIDTH / 2;
  return `M ${x} ${y} Q ${edge - 24} ${y - 14} ${edge + 8} ${y + 4} Q ${edge + 20} ${y + 34} ${edge + 7} ${y + 58}`;
}

/** Yarn from the pairing pin: dangles on touch, follows a mouse pointer with rAF and direct DOM writes. */
export function LooseString({ source }: { source: PlacedNode }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const x = source.x + PIN_OFFSET_X;
  const y = source.y + PIN_OFFSET_Y;

  useEffect(() => {
    let frame: number | null = null;
    let pointer = { x: 0, y: 0 };
    const draw = () => {
      frame = null;
      const rect = svgRef.current?.getBoundingClientRect();
      if (!rect?.width || !rect.height) return;
      const toX = ((pointer.x - rect.left) * CANVAS_WIDTH) / rect.width;
      const toY = ((pointer.y - rect.top) * CANVAS_HEIGHT) / rect.height;
      pathRef.current?.setAttribute('d', calculateYarnStringCurve(x, y, toX, toY, false).pathD);
    };
    const follow = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      pointer = { x: event.clientX, y: event.clientY };
      frame ??= requestAnimationFrame(draw);
    };
    window.addEventListener('pointermove', follow);
    return () => {
      window.removeEventListener('pointermove', follow);
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, [x, y]);

  return (
    <svg ref={svgRef} data-loose-string aria-hidden="true" className="absolute inset-0 h-full w-full pointer-events-none z-[32]" style={{ overflow: 'visible' }}>
      <path ref={pathRef} d={danglingPath(x, y)} stroke={YARN_NEUTRAL} strokeWidth={3.75} fill="none" strokeLinecap="round" />
      <circle cx={x} cy={y} r={4} fill={YARN_NEUTRAL} />
    </svg>
  );
}
