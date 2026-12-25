import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { IoCheckmarkCircle } from 'react-icons/io5';
import type { CaseGraphEdge } from '../../../../shared/contracts/knowledge-graph';
import { PIN_OFFSET_X, PIN_OFFSET_Y, calculateYarnStringCurve } from '../../graphEngine';
import { POP, REDUCED_FADE, SNAP } from '../../confrontationMotion';
import type { PlacedNode } from '../../types';
import { findNewKeyEdgeIds } from './keyMatchRule';
import { YARN_KEY } from './yarn';

const STAMP_MS = 1600;

interface KeyMatchProps {
  verifiedKeyEdgeIds?: readonly string[];
  edges: CaseGraphEdge[];
  nodeMap: ReadonlyMap<string, PlacedNode>;
}

/** Small "Khớp" tag and string snap when a link becomes a verified key while the board is mounted. */
export function KeyMatch({ verifiedKeyEdgeIds, edges, nodeMap }: KeyMatchProps) {
  const reduced = Boolean(useReducedMotion());
  const previousRef = useRef<ReadonlySet<string> | null>(null);
  const [matchedId, setMatchedId] = useState<string | null>(null);

  useEffect(() => {
    const ids = verifiedKeyEdgeIds ?? [];
    const [added] = findNewKeyEdgeIds(previousRef.current, ids);
    previousRef.current = new Set(ids);
    if (added) setMatchedId(added);
  }, [verifiedKeyEdgeIds]);

  useEffect(() => {
    if (!matchedId) return;
    const timer = setTimeout(() => setMatchedId(null), STAMP_MS);
    return () => clearTimeout(timer);
  }, [matchedId]);

  const edge = matchedId ? edges.find(item => item.edgeId === matchedId) : undefined;
  const source = edge && nodeMap.get(edge.sourceNodeId);
  const target = edge && nodeMap.get(edge.targetNodeId);
  const route = source && target ? calculateYarnStringCurve(
    source.x + PIN_OFFSET_X,
    source.y + PIN_OFFSET_Y,
    target.x + PIN_OFFSET_X,
    target.y + PIN_OFFSET_Y,
    true,
  ) : null;

  return (
    <>
      <span role="status" aria-live="polite" className="sr-only">
        {route ? 'Khớp. Đã nối đúng một mắt xích.' : ''}
      </span>
      {route && (
        <>
          <svg aria-hidden="true" className="absolute inset-0 h-full w-full pointer-events-none z-[33]" style={{ overflow: 'visible' }}>
            <motion.path
              key={matchedId}
              d={route.pathD}
              stroke={YARN_KEY}
              strokeWidth={7}
              strokeLinecap="round"
              fill="none"
              initial={reduced ? { opacity: 0.8 } : { opacity: 0.9, y: -7 }}
              animate={reduced ? { opacity: 0 } : { opacity: 0, y: 0 }}
              transition={reduced ? REDUCED_FADE : { y: SNAP, opacity: { duration: 0.6 } }}
            />
          </svg>
          <div
            data-key-match-stamp
            aria-hidden="true"
            className="pointer-events-none absolute z-[35] -translate-x-1/2 -translate-y-1/2"
            style={{ left: route.mid[0], top: route.mid[1] }}
          >
            <motion.div
              key={matchedId}
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1 }}
              transition={reduced ? REDUCED_FADE : POP}
            >
              <span className="flex items-center gap-1 rounded-full bg-game-paper py-1 pl-1.5 pr-2.5 font-sans text-ios-footnote text-game-ink shadow-md">
                <IoCheckmarkCircle className="h-4 w-4 text-game-emerald" />
                Khớp
              </span>
            </motion.div>
          </div>
        </>
      )}
    </>
  );
}
