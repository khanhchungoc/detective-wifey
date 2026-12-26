import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { case01 } from '../../data/cases';
import type { CaseGraphEdge } from '../../shared/contracts/knowledge-graph';
import { LEVEL_01_KNOWLEDGE_GRAPH } from './level01Fixture';
import {
  advanceScriptedConfrontation,
  calculateConfrontationPreflight,
  createScriptedConfrontation,
  type ScriptedConfrontationState,
} from './confrontationEngine';
import { ConfrontationConfirmModal } from './components/ConfrontationConfirmModal';
import { ConfrontationModal } from './components/ConfrontationModal';
import { LeaveDialog } from './components/interrogation/LeaveDialog';
import { needsLeaveConfirm } from './components/interrogation/ScriptedRoom';

const phoneEdge: CaseGraphEdge = {
  edgeId: 'edge_order_phone',
  sourceNodeId: 'node_record_ecommerce_order',
  targetNodeId: 'node_bridge_phone',
  relationship: 'bridges_identity',
  isCanonical: true,
  isSmokingGun: true,
};

function play(choiceIds: string[], options: { strikes?: number; suspect?: string; edges?: CaseGraphEdge[] } = {}) {
  const ctx = { caseConfig: case01, knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH, activeEdges: options.edges ?? [] };
  return choiceIds.reduce<ScriptedConfrontationState>(
    (state, id) => advanceScriptedConfrontation(state, id, ctx),
    createScriptedConfrontation({ ...ctx, accusedSuspectId: options.suspect, currentStrikes: options.strikes ?? 5 })!,
  );
}

const room = (session: ScriptedConfrontationState, hasNextLevel?: boolean) => renderToStaticMarkup(
  <ConfrontationModal isOpen session={session} maxStrikes={5} hasNextLevel={hasNextLevel}
    onContinueInvestigation={vi.fn()} onClose={vi.fn()} />,
);

describe('why a run failed', () => {
  it('records the cause, with the wrong suspect taking priority', () => {
    expect(play(['choice_001', 'choice_003']).failureCause).toBe('missing_link');
    expect(play(['choice_001', 'choice_005']).failureCause).toBe('red_herring');
    expect(play(['choice_001', 'choice_005'], { suspect: 'suspect_04' }).failureCause).toBe('wrong_suspect');
  });

  it('shows the reason and the lives that remain', () => {
    const html = room(play(['choice_001', 'choice_003']));
    expect(html).toContain('chưa có dây nối làm bằng chứng');
    expect(html).toContain('Lượt còn lại: 4/5');
    expect(html).toContain('Quay lại điều tra');
  });

  it('leads to the ending when no life remains', () => {
    const html = room(play(['choice_001', 'choice_005'], { strikes: 1 }));
    expect(html).toContain('Xem kết cục');
    expect(html).not.toContain('Quay lại điều tra');
    expect(html).toContain('Lượt còn lại: 0/5');
  });
});

describe('confirm step', () => {
  const confirm = (strikesLeft: number, levelNumber = 1, needsStrings = false) => renderToStaticMarkup(
    <ConfrontationConfirmModal isOpen husbandName="Thịnh" levelNumber={levelNumber}
      suspectsOnBoard={[{ id: 'suspect_01', displayName: 'Pinned contact' }]} selectedSuspectId="suspect_01"
      preflight={{ ...calculateConfrontationPreflight({ activeEdges: [] }), strikesLeft, maxStrikes: 5, needsStrings }}
      onConfirmConfront={vi.fn()} onCancel={vi.fn()} />,
  );

  it('shows the remaining count and warns on the last life', () => {
    expect(confirm(3)).toContain('mất 1 lượt. Lượt còn lại: 3/5.');
    expect(confirm(3)).not.toContain('hết màn');
    expect(confirm(1)).toContain('hết màn, mọi manh mối đã ghim sẽ mất');
    expect(confirm(1, 0)).not.toContain('hết màn');
  });

  it('asks for strings when pinned cards have none', () => {
    expect(confirm(3, 1, true)).toContain('Chưa có dây nối nào');
    expect(confirm(3)).not.toContain('Chưa có dây nối nào');
  });
});

describe('leaving and finishing', () => {
  it('offers a free way out in every beat, so the button never hints at the answer', () => {
    const beat = play(['choice_001']);
    expect(room({ ...beat, choices: beat.choices.slice(0, 1) })).toContain('Để em tìm thêm bằng chứng');
    expect(room(beat)).toContain('Để em tìm thêm bằng chứng');
    expect(room(play([]))).not.toContain('Để em tìm thêm bằng chứng');
  });

  it('asks before dropping answers already given', () => {
    expect(['opening', 'beat', 'ending', 'failed', 'resolved'].map(
      phase => needsLeaveConfirm(phase as ScriptedConfrontationState['phase']),
    )).toEqual([false, true, true, false, false]);
    const html = renderToStaticMarkup(<LeaveDialog isOpen onStay={vi.fn()} onLeave={vi.fn()} />);
    expect(html).toContain('Dừng đối chất?');
    expect(html).toContain('Hỏi tiếp');
    expect(html).toContain('Dừng lại');
  });

  it('closes the file when no next level is released', () => {
    const won: ScriptedConfrontationState = {
      ...play(['choice_001', 'choice_003'], { edges: [phoneEdge] }),
      phase: 'resolved', canAccuse: true, choices: [], selectedEndingOutcome: 'forgive',
    };
    expect(room(won)).toContain('Qua màn');
    expect(room(won, false)).toContain('Khép hồ sơ');
    expect(room(won, false)).toContain('Vụ tiếp theo sắp ra mắt.');
    expect(room({ ...won, levelNumber: 0 }, false)).toContain('Qua màn');
  });
});
