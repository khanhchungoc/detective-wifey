import type { CaseGraphEdge } from '../../../../shared/contracts/knowledge-graph';
import { PIN_OFFSET_X, PIN_OFFSET_Y, calculateYarnRoute } from '../../graphEngine';
import type { PlacedNode } from '../../types';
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
  edges: CaseGraphEdge[];
  nodeMap: ReadonlyMap<string, PlacedNode>;
  isKeyEdge: (edge: CaseGraphEdge) => boolean;
  selectedEdgeId: string | null;
  onSelectEdge: (edgeId: string | null) => void;
  onSeverEdge: (edgeId: string) => void;
}

function Knot({ id, color }: { id: string; color: string }) {
  return (
    <marker id={id} viewBox="0 0 12 12" refX="6" refY="6" markerWidth="12" markerHeight="12" markerUnits="userSpaceOnUse">
      <circle cx="6" cy="6" r="4" fill={color} />
      <path d="M 3.5 7.5 L 8.5 4.5 M 3.5 4.8 L 8 7.4" stroke={YARN_SHADOW} strokeOpacity="0.45" strokeWidth="0.9" />
    </marker>
  );
}

/** Pinned yarn on top of the cards, routed so it never crosses the two cards it links. */
export function StringLayer({ svgRef, edges, nodeMap, isKeyEdge, selectedEdgeId, onSelectEdge, onSeverEdge }: StringLayerProps) {
  return (
    <svg ref={svgRef} className="absolute inset-0 w-full h-full pointer-events-none z-30" style={{ overflow: 'visible' }}>
      <defs>
        <Knot id={YARN_KNOT_KEY_ID} color={YARN_KEY} />
        <Knot id={YARN_KNOT_NEUTRAL_ID} color={YARN_NEUTRAL} />
      </defs>
      {edges.map(edge => {
        const source = nodeMap.get(edge.sourceNodeId);
        const target = nodeMap.get(edge.targetNodeId);
        if (!source || !target) return null;

        const isKeyString = isKeyEdge(edge);
        const isSelected = selectedEdgeId === edge.edgeId;
        const { pathD } = calculateYarnRoute(
          source.x + PIN_OFFSET_X,
          source.y + PIN_OFFSET_Y,
          target.x + PIN_OFFSET_X,
          target.y + PIN_OFFSET_Y,
          isKeyString,
        );
        const width = isSelected ? 5 : 3.75;
        const knot = `url(#${isKeyString ? YARN_KNOT_KEY_ID : YARN_KNOT_NEUTRAL_ID})`;

        return (
          <g
            key={edge.edgeId}
            data-edge-id={edge.edgeId}
            className="corkboard-string pointer-events-auto cursor-pointer"
            onClick={event => {
              event.stopPropagation();
              onSelectEdge(edge.edgeId);
            }}
            onDoubleClick={event => {
              event.stopPropagation();
              onSeverEdge(edge.edgeId);
            }}
          >
            {/* Hit area for tapping string */}
            <path d={pathD} stroke="transparent" strokeWidth="24" fill="none" />
            {/* Soft shadow on the board */}
            <path d={pathD} stroke={YARN_SHADOW} strokeWidth={width + 1} strokeOpacity={0.4} fill="none" strokeLinecap="round" transform="translate(1.5, 3)" />
            {isSelected && <path d={pathD} stroke={YARN_FIBRE} strokeWidth={width + 4} strokeOpacity={0.45} fill="none" strokeLinecap="round" />}
            {/* Yarn body with a knot at each pin */}
            <path
              d={pathD}
              stroke={isKeyString ? YARN_KEY : YARN_NEUTRAL}
              strokeWidth={width}
              strokeOpacity={0.97}
              fill="none"
              strokeLinecap="round"
              markerStart={knot}
              markerEnd={knot}
            />
            {/* Twisted fibre highlight */}
            <path d={pathD} stroke={YARN_FIBRE} strokeWidth={1.25} strokeOpacity={0.5} strokeDasharray="2.5 4" fill="none" strokeLinecap="round" />
          </g>
        );
      })}
    </svg>
  );
}
