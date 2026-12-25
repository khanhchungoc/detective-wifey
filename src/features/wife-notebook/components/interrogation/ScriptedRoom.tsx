import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { EpilogueNotification } from '../../../../shared/contracts/case-schema';
import { NotificationBanner } from '../../../../shared/ui/NotificationBanner';
import { useSwipeBack } from '../../../../shared/gestures/useSwipeBack';
import { NARRATIVE_IN, NARRATIVE_OUT, REDUCED_FADE, SNAP } from '../../confrontationMotion';
import { useConfrontationDialogueTurn } from '../../useConfrontationDialogueTurn';
import type { ActiveConfrontationChoice, ScriptedConfrontationState } from '../../confrontationEngine';
import type { ProofCard, ProofCardsByEdge } from '../../confrontationProof';
import { HusbandCharacterImage } from '../HusbandCharacterImage';
import { EvidenceTable } from './EvidenceTable';
import { FailedPanel } from './FailedPanel';
import { selectTableCards } from './proofCardSelection';
import { QuestionCard } from './QuestionCards';
import { RoomHeader } from './RoomHeader';
import { RoomLamp } from './RoomLamp';
import { Transcript } from './Transcript';
import { useRoomKeyboard } from './useRoomKeyboard';
import { useShuffledChoices } from './useShuffledChoices';
import { useStampLanded } from './useStampLanded';
import { VerdictPanel } from './VerdictPanel';

export interface ScriptedRoomProps {
  session: ScriptedConfrontationState;
  epilogueNotification?: EpilogueNotification;
  maxStrikes: number;
  isMuted: boolean;
  onToggleMute?: () => void;
  onSelectChoice?: (choiceId: string) => void;
  onForgiveAndAdvance?: () => void;
  onShareRoastCard?: () => void;
  proofCards?: ProofCardsByEdge;
  onBack: () => void;
}

type Turn = ReturnType<typeof useConfrontationDialogueTurn>;

const PanelMotion: React.FC<React.PropsWithChildren<{ prefersReducedMotion: boolean }>> = ({
  prefersReducedMotion,
  children,
}) => (
  <motion.div
    initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 8 }}
    animate={{ opacity: 1, y: 0, transition: prefersReducedMotion ? REDUCED_FADE : NARRATIVE_IN }}
    exit={{ opacity: 0, transition: prefersReducedMotion ? REDUCED_FADE : NARRATIVE_OUT }}
    className="pt-2 pb-2"
  >
    {children}
  </motion.div>
);

const Deck: React.FC<
  ScriptedRoomProps & {
    turn: Turn;
    choices: readonly ActiveConfrontationChoice[];
    usedStrikes: number;
    prefersReducedMotion: boolean;
    onSelect: (choice: ActiveConfrontationChoice) => void;
  }
> = (props) => {
  const { turn, session, prefersReducedMotion } = props;
  const { displayPhase, isDeckReady } = turn;
  const isChoicesActive = displayPhase === 'opening' || displayPhase === 'beat' || displayPhase === 'ending';

  return (
    <div aria-hidden={!isDeckReady} className={isDeckReady ? undefined : 'pointer-events-none'}>
      <AnimatePresence mode="wait" initial={false}>
        {isChoicesActive && (
          <motion.div
            key={`choices-${displayPhase}-${session.beatIndex}`}
            role="group"
            aria-label="Lựa chọn chất vấn"
            initial={{ opacity: 0 }}
            animate={{ opacity: isDeckReady ? 1 : 0, transition: prefersReducedMotion ? REDUCED_FADE : SNAP }}
            exit={{ opacity: 0, transition: prefersReducedMotion ? REDUCED_FADE : NARRATIVE_OUT }}
            className={`flex max-h-[38dvh] flex-col gap-2.5 overflow-y-auto py-3 short:gap-2 ${
              displayPhase === 'ending' ? 'short:max-h-[32dvh]' : 'short:max-h-[28dvh]'
            }`}
          >
            {props.choices.map((choice, index) => (
              <QuestionCard
                key={choice.choiceId}
                choice={choice}
                index={index}
                isEnding={displayPhase === 'ending'}
                isDeckReady={isDeckReady}
                prefersReducedMotion={prefersReducedMotion}
                onSelect={props.onSelect}
              />
            ))}
          </motion.div>
        )}

        {/* FALSE BRANCH: accusation stays locked, only the way back */}
        {displayPhase === 'failed' && !session.canAccuse && isDeckReady && (
          <PanelMotion key="failed-actions" prefersReducedMotion={prefersReducedMotion}>
            <FailedPanel
              isSafePractice={Boolean(session.isSafePractice)}
              usedStrikes={props.usedStrikes}
              maxStrikes={props.maxStrikes}
              isDeckReady={isDeckReady}
              onBack={props.onBack}
            />
          </PanelMotion>
        )}

        {displayPhase === 'resolved' && session.canAccuse && isDeckReady && (
          <PanelMotion key="resolved-actions" prefersReducedMotion={prefersReducedMotion}>
            <VerdictPanel
              session={session}
              prefersReducedMotion={prefersReducedMotion}
              onForgiveAndAdvance={props.onForgiveAndAdvance}
              onShareRoastCard={props.onShareRoastCard}
            />
          </PanelMotion>
        )}
      </AnimatePresence>
    </div>
  );
};

function getTopicLabel(turn: Turn): string | null {
  if (turn.displayPhase === 'opening') return 'Mở màn thẩm vấn';
  if (turn.displayPhase === 'failed') return 'Thiếu chứng cứ kết tội';
  if (turn.displayPhase === 'ending') return 'Phán quyết của vợ';
  // The stamp carries the verdict, so no second label.
  return turn.displayPhase === 'resolved' ? null : turn.displayTopic;
}

function getTurnKey(session: ScriptedConfrontationState, turn: Turn): string {
  if (turn.turnStage === 'wife') return `wife-${turn.displayPhase}-${turn.displayStepIndex}-${turn.activeWifeLine}`;
  if (!turn.activeHusbandLine) return 'opening-prompt';
  return `husband-${session.phase}-${session.beatIndex}-${session.selectedEndingChoiceId ?? 'none'}-${turn.activeHusbandLine}`;
}

/** Scripted interrogation: lamp stage, evidence table, typed transcript and paper question cards. */
export const ScriptedRoom: React.FC<ScriptedRoomProps> = (props) => {
  const { session, maxStrikes, epilogueNotification } = props;
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [isEpilogueDismissed, setIsEpilogueDismissed] = useState(false);
  const [tableCards, setTableCards] = useState<ProofCard[]>([]);
  const turn = useConfrontationDialogueTurn({
    isOpen: true,
    session,
    prefersReducedMotion,
    isMuted: props.isMuted,
    onSelectChoice: props.onSelectChoice,
  });
  const choices = useShuffledChoices(session);

  const selectChoice = (choice: ActiveConfrontationChoice) => {
    setTableCards(selectTableCards(choice.proofEdgeIds, props.proofCards));
    turn.handleChoiceSelect(choice);
  };

  const { dialogRef } = useRoomKeyboard({
    turn,
    choices,
    beatIndex: session.beatIndex,
    isEnabled: Boolean(props.onSelectChoice),
    onSelect: selectChoice,
    onBack: props.onBack,
  });
  const swipeHandlers = useSwipeBack({ onBack: props.onBack, enabled: true });
  const stampLanded = useStampLanded(turn.displayPhase === 'resolved' && turn.isDeckReady, prefersReducedMotion);
  const epilogueToast =
    epilogueNotification && stampLanded && !isEpilogueDismissed
      ? { toastId: 'epilogue', ...epilogueNotification }
      : null;

  const usedStrikes = Math.max(0, maxStrikes - session.newStrikesRemaining);
  const topicLabel = getTopicLabel(turn);
  const isBusy = !turn.isDeckReady;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confrontation-title"
      className="wife-notebook absolute inset-0 z-[80] flex select-none flex-col items-center overflow-hidden bg-game-backdrop font-sans text-game-text"
      {...swipeHandlers}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        onClick={
          isBusy
            ? () => {
                if (!window.getSelection()?.toString()) turn.skipCurrentTurn();
              }
            : undefined
        }
        className="relative flex h-[100dvh] max-h-full w-full max-w-[480px] flex-col overflow-hidden outline-none"
        style={{
          paddingTop: 'max(8px, var(--phone-system-top, 16px))',
          paddingBottom: 'max(10px, var(--phone-system-bottom, 14px))',
        }}
      >
        <NotificationBanner
          toast={epilogueToast}
          onClose={() => setIsEpilogueDismissed(true)}
          onClick={() => setIsEpilogueDismissed(true)}
        />
        <section className="relative isolate flex min-h-0 flex-1 flex-col overflow-hidden">
          <RoomLamp mood={turn.displayMood} />
          <RoomHeader
            husbandName={session.husbandName}
            totalSteps={session.totalSteps}
            currentStep={session.currentStepIndex}
            displayStep={turn.displayStepIndex}
            phase={turn.displayPhase}
            usedStrikes={usedStrikes}
            maxStrikes={maxStrikes}
            isMuted={props.isMuted}
            onToggleMute={props.onToggleMute}
            onBack={props.onBack}
          />
          <div className="relative flex min-h-[96px] flex-1 items-end justify-center">
            <div className="absolute inset-0 flex items-end justify-center overflow-hidden">
              <HusbandCharacterImage
                variant="stage"
                mood={turn.displayMood}
                husbandName={session.husbandName}
                hitTrigger={turn.displayHitSeq}
                className="max-h-[360px] max-w-[380px]"
              />
            </div>
            <EvidenceTable cards={tableCards} prefersReducedMotion={prefersReducedMotion} />
          </div>
          <Transcript
            turnKey={getTurnKey(session, turn)}
            turnStage={turn.turnStage}
            husbandName={session.husbandName}
            isTyping={turn.isTyping}
            activeWifeLine={turn.activeWifeLine}
            visibleWifeLine={turn.visibleWifeLine}
            activeHusbandLine={turn.activeHusbandLine}
            visibleHusbandLine={turn.visibleHusbandLine}
            lastWifeLine={turn.displayPhase === 'resolved' ? null : session.lastWifeLine}
            prefersReducedMotion={prefersReducedMotion}
          />
        </section>

        <footer className="relative z-20 shrink-0 px-4">
          {topicLabel && (
            <p className="truncate pt-4 font-sans text-ios-footnote font-semibold text-game-text-secondary">
              {topicLabel}
            </p>
          )}
          <div className="relative min-h-[64px]">
            {isBusy && (
              <p
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center font-sans text-ios-caption-1 text-game-text-secondary"
              >
                {turn.isTyping ? 'Chạm để hiện nhanh...' : 'Chạm để bỏ qua...'}
              </p>
            )}
            <Deck
              {...props}
              turn={turn}
              choices={choices}
              usedStrikes={usedStrikes}
              prefersReducedMotion={prefersReducedMotion}
              onSelect={selectChoice}
            />
          </div>
        </footer>
      </div>
    </div>
  );
};
