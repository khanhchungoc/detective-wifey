import { useRef } from 'react';
import type { BoardString } from '../../../../shared/contracts/knowledge-graph';
import { PIN_OFFSET_X, PIN_OFFSET_Y, calculateYarnStringCurve } from '../../graphEngine';
import type { PlacedNode } from '../../types';
import { isDoubleTap, type Tap } from '../../useCorkboardGestures';
import {
  YARN_FIBRE,
  YARN_KEY,
  YARN_KNOT_KEY_ID,
  YARN_KNOT_NEUTRAL_ID,
  YARN_NEUTRAL,
  YARN_SHADOW,
} from './yarn';

interface StringLayerProps {
  svgRef: React.Ref<SVGSVGElement>;
  edges: BoardString[];
  nodeMap: ReadonlyMap<string, PlacedNode>;
  isKeyEdge: (edge: BoardString) => boolean;
  selectedEdgeId: string | null;
  onSelectEdge: (edgeId: string | null) => void;
  onCutEdge?: (edgeId: string) => void;
}

function Knot({ id, color }: { id: string; color: string }) {
  return (
    <marker id={id} viewBox="0 0 12 12" refX="6" refY="6" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse">
      <circle cx="6" cy="6" r="4" fill={color} />
      <path d="M 3.5 7.5 L 8.5 4.5 M 3.5 4.8 L 8 7.4" stroke={YARN_SHADOW} strokeOpacity="0.45" strokeWidth="0.9" />
    </marker>
  );
}

/**
 * Twine pulled straight from pin to pin, with only the sag that gravity gives it.
 * The full-strength string runs under the cards; a faint copy and the knots stay on top, so text stays readable.
 */
export function StringLayer({ svgRef, edges, nodeMap, isKeyEdge, selectedEdgeId, onSelectEdge, onCutEdge }: StringLayerProps) {
  const lastTap = useRef<(Tap & { edgeId: string }) | null>(null);
  const strings = edges.flatMap(edge => {
    const source = nodeMap.get(edge.sourceNodeId);
    const target = nodeMap.get(edge.targetNodeId);
    if (!source || !target) return [];

    const isKeyString = isKeyEdge(edge);
    const isSelected = selectedEdgeId === edge.edgeId;
    const { pathD } = calculateYarnStringCurve(
      source.x + PIN_OFFSET_X,
      source.y + PIN_OFFSET_Y,
      target.x + PIN_OFFSET_X,
      target.y + PIN_OFFSET_Y,
      isKeyString,
    );
    return [{
      edgeId: edge.edgeId,
      pathD,
      isSelected,
      width: (isKeyString ? 3.75 : 2.25) + (isSelected ? 1 : 0),
      color: isKeyString ? YARN_KEY : YARN_NEUTRAL,
      knot: `url(#${isKeyString ? YARN_KNOT_KEY_ID : YARN_KNOT_NEUTRAL_ID})`,
    }];
  });

  return (
    <>
      <svg aria-hidden="true" className="absolute inset-0 w-full h-full pointer-events-none z-10" style={{ overflow: 'visible' }}>
        {strings.map(({ edgeId, pathD, width, color }) => (
          <g key={edgeId} data-edge-under={edgeId}>
            {/* Soft shadow on the board */}
            <path d={pathD} stroke={YARN_SHADOW} strokeWidth={width} strokeOpacity={0.3} fill="none" strokeLinecap="round" transform="translate(0, 3)" />
            <path d={pathD} stroke={color} strokeWidth={width} strokeOpacity={0.85} fill="none" strokeLinecap="round" />
          </g>
        ))}
      </svg>
      <svg ref={svgRef} className="absolute inset-0 w-full h-full pointer-events-none z-30" style={{ overflow: 'visible' }}>
        <defs>
          <Knot id={YARN_KNOT_KEY_ID} color={YARN_KEY} />
          <Knot id={YARN_KNOT_NEUTRAL_ID} color={YARN_NEUTRAL} />
        </defs>
        {strings.map(({ edgeId, pathD, isSelected, width, color, knot }) => (
          <g
            key={edgeId}
            data-edge-id={edgeId}
            className="corkboard-string pointer-events-auto cursor-pointer"
            onClick={event => {
              event.stopPropagation();
              // Tap selects; a second quick tap on the same string cuts it.
              const tap = { edgeId, time: Date.now(), x: event.clientX, y: event.clientY };
              const prev = lastTap.current?.edgeId === edgeId ? lastTap.current : null;
              if (isDoubleTap(prev, tap)) {
                lastTap.current = null;
                onCutEdge?.(edgeId);
              } else {
                lastTap.current = tap;
                onSelectEdge(edgeId);
              }
            }}
          >
            {/* Hit area for tapping string */}
            <path d={pathD} stroke="transparent" strokeWidth="24" fill="none" />
            {isSelected && <path d={pathD} stroke={YARN_FIBRE} strokeWidth={width + 4} strokeOpacity={0.45} fill="none" strokeLinecap="round" />}
            {/* Faint over paper, with a knot at each pin */}
            <path
              d={pathD}
              stroke={color}
              strokeWidth={width}
              strokeOpacity={0.3}
              fill="none"
              strokeLinecap="round"
              markerStart={knot}
              markerEnd={knot}
            />
          </g>
        ))}
      </svg>
    </>
  );
}
