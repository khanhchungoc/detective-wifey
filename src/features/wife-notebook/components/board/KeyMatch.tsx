import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { BoardString } from '../../../../shared/contracts/knowledge-graph';
import { PIN_OFFSET_X, PIN_OFFSET_Y, calculateYarnStringCurve } from '../../graphEngine';
import { REDUCED_FADE, SNAP } from '../../confrontationMotion';
import type { PlacedNode } from '../../types';
import { findNewKeyEdgeIds } from './keyMatchRule';
import { YARN_KEY } from './yarn';

const SNAP_MS = 1600;

interface KeyMatchProps {
  verifiedKeyEdgeIds?: readonly string[];
  edges: BoardString[];
  nodeMap: ReadonlyMap<string, PlacedNode>;
}

/** String snap when strings turn red while the board is mounted; a whole group snaps together. */
export function KeyMatch({ verifiedKeyEdgeIds, edges, nodeMap }: KeyMatchProps) {
  const reduced = Boolean(useReducedMotion());
  const previousRef = useRef<ReadonlySet<string> | null>(null);
  const [matchedIds, setMatchedIds] = useState<readonly string[]>([]);

  useEffect(() => {
    const ids = verifiedKeyEdgeIds ?? [];
    const added = findNewKeyEdgeIds(previousRef.current, ids);
    previousRef.current = new Set(ids);
    if (added.length > 0) setMatchedIds(added);
  }, [verifiedKeyEdgeIds]);

  useEffect(() => {
    if (matchedIds.length === 0) return;
    const timer = setTimeout(() => setMatchedIds([]), SNAP_MS);
    return () => clearTimeout(timer);
  }, [matchedIds]);

  const routes = matchedIds.flatMap(id => {
    const edge = edges.find(item => item.edgeId === id);
    const source = edge && nodeMap.get(edge.sourceNodeId);
    const target = edge && nodeMap.get(edge.targetNodeId);
    return source && target ? [{ id, ...calculateYarnStringCurve(
      source.x + PIN_OFFSET_X,
      source.y + PIN_OFFSET_Y,
      target.x + PIN_OFFSET_X,
      target.y + PIN_OFFSET_Y,
      true,
    ) }] : [];
  });

  return routes.length > 0 && (
    <svg aria-hidden="true" className="absolute inset-0 h-full w-full pointer-events-none z-[33]" style={{ overflow: 'visible' }}>
      {routes.map(route => (
        <motion.path
          key={route.id}
          d={route.pathD}
          stroke={YARN_KEY}
          strokeWidth={7}
          strokeLinecap="round"
          fill="none"
          initial={reduced ? { opacity: 0.8 } : { opacity: 0.9, y: -7 }}
          animate={reduced ? { opacity: 0 } : { opacity: 0, y: 0 }}
          transition={reduced ? REDUCED_FADE : { y: SNAP, opacity: { duration: 0.6 } }}
        />
      ))}
    </svg>
  );
}
