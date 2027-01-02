import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import gatherMore from '../../../../shared/content/gatherMore.json';
import { useSwipeBack } from '../../../../shared/gestures/useSwipeBack';
import { NARRATIVE_IN, NARRATIVE_OUT, REDUCED_FADE, SNAP } from '../../confrontationMotion';
import { useConfrontationDialogueTurn } from '../../useConfrontationDialogueTurn';
import { STAR_AFTER_WIN_MS } from '../../useConfrontationFlow';
import { playSfx } from '../../../../shared/audio/gameAudio';
import type { ActiveConfrontationChoice, ScriptedConfrontationState } from '../../confrontationEngine';
import { HusbandCharacterImage } from '../HusbandCharacterImage';
import { WifePointCutIn } from '../WifePointCutIn';
import { FailedPanel } from './FailedPanel';
import { LeaveDialog } from './LeaveDialog';
import { QuestionCard } from './QuestionCards';
import { RoomHeader } from './RoomHeader';
import { RoomLamp } from './RoomLamp';
import { ScrollBox } from './ScrollBox';
import { Transcript } from './Transcript';
import { useFinale } from './useFinale';
import { useRoomKeyboard } from './useRoomKeyboard';
import { useShuffledChoices } from './useShuffledChoices';
import { useStampLanded } from './useStampLanded';
import { VerdictPanel } from './VerdictPanel';

export interface ScriptedRoomProps {
  session: ScriptedConfrontationState;
  maxStrikes: number;
  isMuted: boolean;
  onToggleMute?: () => void;
  onSelectChoice?: (choiceId: string) => void;
  onForgiveAndAdvance?: () => void;
  onShareRoastCard?: () => void;
  hasNextLevel?: boolean;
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
    strikesLeft: number;
    stampLanded?: boolean;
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
          >
            <ScrollBox
              className={`flex max-h-[38dvh] flex-col gap-2 py-2 ${
                displayPhase === 'ending' ? 'short:max-h-[32dvh]' : 'short:max-h-[34dvh]'
              }`}
            >
              {props.choices.map((choice, index) => (
                <QuestionCard
                  key={choice.choiceId}
                  label={choice.cardLabel ?? choice.wifeLine}
                  choiceId={choice.choiceId}
                  slot={choice.slot}
                  index={index}
                  outcome={choice.outcome}
                  isDeckReady={isDeckReady}
                  prefersReducedMotion={prefersReducedMotion}
                  onSelect={() => props.onSelect(choice)}
                />
              ))}
            </ScrollBox>
            {/* Always offered, so its presence never hints whether a card on screen can win. */}
            {displayPhase === 'beat' && (
              <button
                type="button"
                data-testid="confrontation-gather-more"
                disabled={!isDeckReady}
                onClick={(event) => {
                  event.stopPropagation();
                  turn.handleGatherMore(props.onBack);
                }}
                className="confrontation-choice mx-auto flex min-h-[44px] cursor-pointer items-center rounded-md px-4 font-sans text-ios-footnote text-game-text-secondary underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-game-amber"
              >
                {gatherMore.buttonLabel}
              </button>
            )}
          </motion.div>
        )}

        {/* FALSE BRANCH: accusation stays locked, only the way back */}
        {displayPhase === 'failed' && !session.canAccuse && isDeckReady && (
          <PanelMotion key="failed-actions" prefersReducedMotion={prefersReducedMotion}>
            <FailedPanel
              isSafePractice={Boolean(session.isSafePractice)}
              cause={session.failureCause}
              missingProof={session.missingProof}
              strikesLeft={props.strikesLeft}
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
              hasNextLevel={props.hasNextLevel}
              showConfession={props.stampLanded}
              onForgiveAndAdvance={props.onForgiveAndAdvance}
              onShareRoastCard={props.onShareRoastCard}
            />
          </PanelMotion>
        )}
      </AnimatePresence>
    </div>
  );
};

export function needsLeaveConfirm(phase: ScriptedConfrontationState['phase']): boolean {
  return phase === 'beat' || phase === 'ending';
}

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
  const { session, maxStrikes } = props;
  const prefersReducedMotion = Boolean(useReducedMotion());
  const turn = useConfrontationDialogueTurn({
    isOpen: true,
    session,
    prefersReducedMotion,
    isMuted: props.isMuted,
    onSelectChoice: props.onSelectChoice,
  });
  const choices = useShuffledChoices(session);
  const [isLeaveAsked, setIsLeaveAsked] = useState(false);
  // Answers already given are lost on leaving, so ask first. A failed or solved run has nothing to lose.
  const requestBack = () => {
    // She already said goodbye, so there is nothing to confirm.
    if (!turn.isLeaving && needsLeaveConfirm(session.phase)) setIsLeaveAsked(true);
    else props.onBack();
  };

  const finale = useFinale(turn, isLeaveAsked);
  const { dialogRef } = useRoomKeyboard({
    turn: finale.turn,
    choices,
    beatIndex: session.beatIndex,
    isEnabled: Boolean(props.onSelectChoice) && !isLeaveAsked && !finale.isCutIn,
    onSelect: finale.turn.handleChoiceSelect,
    onGatherMore: () => turn.handleGatherMore(props.onBack),
    onBack: requestBack,
  });
  const swipeHandlers = useSwipeBack({ onBack: requestBack, enabled: true, maxStartDistance: 44 });
  useEffect(() => {
    if (!isLeaveAsked) dialogRef.current?.focus({ preventScroll: true });
  }, [dialogRef, isLeaveAsked]);
  const stampLanded = useStampLanded(turn.displayPhase === 'resolved' && turn.isDeckReady, prefersReducedMotion);

  const failed = turn.displayPhase === 'failed';
  const outOfLives = failed && !session.isSafePractice && session.newStrikesRemaining <= 0;
  useEffect(() => {
    if (failed) playSfx('wrong');
  }, [failed]);
  // Waits for the husband to finish. The game-over sound keeps playing after the room closes.
  useEffect(() => {
    if (outOfLives && turn.isDeckReady) playSfx('lose');
  }, [outOfLives, turn.isDeckReady]);
  const won = turn.displayPhase === 'resolved' && turn.isDeckReady;
  useEffect(() => {
    if (!won) return undefined;
    const stops = [playSfx('win'), playSfx('star', STAR_AFTER_WIN_MS)];
    return () => stops.forEach(stop => stop());
  }, [won]);

  // The new count shows only once the husband's deflection is on screen.
  const strikesLeft = turn.displayPhase === 'failed' ? session.newStrikesRemaining : session.currentStrikes;
  const topicLabel = getTopicLabel(turn);
  const areCardsShown = finale.turn.isDeckReady && ['beat', 'ending'].includes(finale.turn.displayPhase);
  const isBusy = !turn.isDeckReady;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confrontation-title"
      data-ui-click="off"
      className="wife-notebook soft-type absolute inset-0 z-[80] flex select-none flex-col items-center overflow-hidden bg-game-backdrop font-sans text-game-text"
      {...swipeHandlers}
    >
      <div
        ref={dialogRef}
        data-room-frame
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
        <section className="relative isolate flex min-h-0 flex-1 flex-col overflow-hidden">
          <RoomLamp mood={turn.displayMood} />
          <RoomHeader
            husbandName={session.husbandName}
            strikesLeft={strikesLeft}
            maxStrikes={maxStrikes}
            isSafePractice={Boolean(session.isSafePractice)}
            isMuted={props.isMuted}
            onToggleMute={props.onToggleMute}
            onBack={requestBack}
          />
          <div className="relative flex min-h-[96px] flex-1 items-end justify-center short:min-h-[64px]">
            <div className="absolute inset-0 flex items-end justify-center overflow-hidden">
              <HusbandCharacterImage
                variant="stage"
                mood={turn.displayMood}
                husbandName={session.husbandName}
                hitTrigger={turn.displayHitSeq}
                className="max-h-[520px] max-w-[460px]"
              />
            </div>
          </div>
          {/* Short screens: once stamped, the confession moves into the verdict's scroll area. */}
          <div className={stampLanded ? 'contents short:hidden' : 'contents'}>
            <Transcript
              turnKey={getTurnKey(session, turn)}
              turnStage={turn.turnStage}
              husbandName={session.husbandName}
              isTyping={turn.isTyping}
              activeWifeLine={turn.activeWifeLine}
              visibleWifeLine={turn.visibleWifeLine}
              activeHusbandLine={turn.activeHusbandLine}
              visibleHusbandLine={turn.visibleHusbandLine}
              lastWifeLine={
                turn.isLeaving ? turn.activeWifeLine
                  // Her previous line gives its room to the question cards.
                  : turn.displayPhase === 'resolved' || areCardsShown ? null : session.lastWifeLine
              }
              prefersReducedMotion={prefersReducedMotion}
            />
          </div>
        </section>

        <footer className="relative z-20 shrink-0 px-4">
          {topicLabel && (
            <p className="truncate pt-3 font-sans text-ios-footnote font-semibold text-game-text-secondary">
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
              turn={finale.turn}
              choices={choices}
              strikesLeft={strikesLeft}
              stampLanded={stampLanded}
              prefersReducedMotion={prefersReducedMotion}
              onSelect={finale.turn.handleChoiceSelect}
            />
          </div>
        </footer>
      </div>
      {finale.isCutIn && <WifePointCutIn name="finale" onDone={finale.finishCutIn} />}
      <LeaveDialog
        isOpen={isLeaveAsked}
        onStay={() => setIsLeaveAsked(false)}
        onLeave={() => {
          setIsLeaveAsked(false);
          props.onBack();
        }}
      />
    </div>
  );
};
