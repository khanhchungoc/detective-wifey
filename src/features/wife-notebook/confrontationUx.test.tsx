import gatherMore from '../../shared/content/gatherMore.json';
import { describe, expect, it, vi } from 'vitest';
import { loadCase } from '../case-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { case01 } from '../../data/cases';
import type { BoardString } from '../../shared/contracts/knowledge-graph';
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

const LEVEL_01_KNOWLEDGE_GRAPH = case01.knowledgeGraph!;

const phoneEdge: BoardString = {
  edgeId: 'edge_order_phone',
  sourceNodeId: 'node_record_ecommerce_order',
  targetNodeId: 'node_bridge_phone',
  relationship: 'bridges_identity',
};

function play(choiceIds: string[], options: { strikes?: number; suspect?: string; edges?: BoardString[] } = {}) {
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
    expect(play(['choice_001', 'choice_003']).failureCause).toBe('no_proof');
    expect(play(['choice_001', 'choice_004']).failureCause).toBe('red_herring');
    expect(play(['choice_001', 'choice_004'], { suspect: 'suspect_04' }).failureCause).toBe('wrong_suspect');
  });

  it('shows the reason and the lives that remain', () => {
    const html = room(play(['choice_001', 'choice_003']));
    expect(html).toContain('Chưa đủ bằng chứng. Đi tìm thêm rồi hỏi lại.');
    expect(html).toContain('Lượt còn lại: 4/5');
    expect(html).toContain('Quay lại điều tra');
  });

  it('names the missing proof in a beat that is not graded', () => {
    const caseConfig = loadCase('case_03');
    const ctx = { caseConfig, knowledgeGraph: caseConfig.knowledgeGraph!, activeEdges: [] };
    const opened = createScriptedConfrontation({ ...ctx, currentStrikes: 4 })!;
    const beat = advanceScriptedConfrontation(opened, opened.choices[0].choiceId, ctx);
    const failed = advanceScriptedConfrontation(beat, 'l3_choice_003', ctx);
    expect(failed.failureCause).toBe('missing_link');
    const { missingProof } = caseConfig.confrontationScript!.beats[0];
    expect(room(failed)).toContain(`còn thiếu bằng chứng: ${missingProof}. Quay lại bảng`);
  });

  it('leads to the ending when no life remains', () => {
    const html = room(play(['choice_001', 'choice_004'], { strikes: 1 }));
    expect(html).toContain('Xem kết cục');
    expect(html).not.toContain('Quay lại điều tra');
    expect(html).toContain('Lượt còn lại: 0/5');
  });
});

describe('confirm step', () => {
  const confirm = (strikesLeft: number, levelNumber = 1, needsStrings = false) => renderToStaticMarkup(
    <ConfrontationConfirmModal isOpen levelNumber={levelNumber}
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
    const button = 'data-testid="confrontation-gather-more"';
    expect(room({ ...beat, choices: beat.choices.slice(0, 1) })).toContain(button);
    expect(room(beat)).toContain(gatherMore.buttonLabel);
    expect(room(play([]))).not.toContain(button);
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
