import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { PaperSurface } from '../../../../shared/ui/DossierFolderParts';
import { PAPER_TEXT, PAPER_TEXT_SOFT } from '../../paperText';
import { NARRATIVE_IN, NARRATIVE_OUT, REDUCED_FADE } from '../../confrontationMotion';
import type { ConfrontationTurnStage } from '../../useConfrontationDialogueTurn';
import { ScrollBox } from './ScrollBox';

export interface TranscriptProps {
  turnKey: string;
  turnStage: ConfrontationTurnStage;
  husbandName: string;
  isTyping: boolean;
  activeWifeLine: string;
  visibleWifeLine: string;
  activeHusbandLine: string;
  visibleHusbandLine: string;
  lastWifeLine: string | null;
  /** Short screens only: her previous line gives its room to the question cards. */
  hideLastWifeOnShort?: boolean;
  prefersReducedMotion: boolean;
}

/** One spoken line inside its own bounded scroll box, following the typewriter cursor. */
const Line: React.FC<{
  speaker: string;
  full: string;
  visible: string;
  isTyping: boolean;
  testId: string;
  boxClassName: string;
  textClassName: string;
  speakerClassName: string;
}> = ({ speaker, full, visible, isTyping, testId, boxClassName, textClassName, speakerClassName }) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    const cursor = cursorRef.current;
    if (!box || !cursor) return;
    box.scrollTop = Math.max(0, cursor.offsetTop + cursor.offsetHeight - box.clientHeight);
  }, [visible]);

  return (
    <ScrollBox ref={boxRef} className={boxClassName}>
      <div className="grid [&>*]:col-start-1 [&>*]:row-start-1">
        {/* Reserves the final height so the strip does not jump while typing. */}
        <p aria-hidden="true" className={`invisible select-none ${textClassName}`}>
          <span>{speaker} : </span>
          &ldquo;{full}&rdquo;
        </p>
        <p
          aria-label={`${speaker}: ${full}`}
          data-testid={testId}
          data-typing={isTyping ? 'true' : 'false'}
          className={`select-text ${textClassName}`}
        >
          <span className={speakerClassName}>{speaker} : </span>
          &ldquo;{visible}
          {isTyping ? (
            <span
              ref={cursorRef}
              aria-hidden="true"
              className="ml-0.5 inline-block h-[0.95em] w-[2px] animate-pulse bg-game-ink align-[-0.12em] motion-reduce:animate-none"
            />
          ) : (
            <>&rdquo;</>
          )}
        </p>
      </div>
    </ScrollBox>
  );
};

const TranscriptLines: React.FC<TranscriptProps> = (props) => {
  const wifeText = `${PAPER_TEXT_SOFT} text-ios-callout`;
  if (props.turnStage === 'wife' && props.activeWifeLine) {
    return (
      <Line
        speaker="Vợ"
        full={props.activeWifeLine}
        visible={props.visibleWifeLine}
        isTyping={props.isTyping}
        testId="confrontation-wife-line"
        boxClassName="max-h-[10rem] short:max-h-[8.75rem]"
        textClassName={`${PAPER_TEXT} text-ios-body`}
        speakerClassName="text-game-ink-secondary"
      />
    );
  }
  if (!props.activeHusbandLine) {
    return (
      <p className={`${wifeText} text-center`}>
        Chọn câu mở đầu bên dưới để bắt đầu chất vấn {props.husbandName}.
      </p>
    );
  }
  return (
    <>
      {props.lastWifeLine && (
        <div className={`border-b border-game-ink/15 pb-2 ${props.hideLastWifeOnShort ? 'short:hidden' : ''}`}>
          <ScrollBox className="max-h-[7.5rem] short:max-h-[4rem]">
            <p className={`${wifeText} select-text`}>
              <span>Vợ : </span>
              &ldquo;{props.lastWifeLine}&rdquo;
            </p>
          </ScrollBox>
        </div>
      )}
      <Line
        speaker={props.husbandName}
        full={props.activeHusbandLine}
        visible={props.visibleHusbandLine}
        isTyping={props.isTyping}
        testId="confrontation-husband-line"
        boxClassName="max-h-[9.625rem] short:max-h-[6.875rem]"
        textClassName={`${PAPER_TEXT} text-ios-body`}
        speakerClassName="text-game-crimson-deep"
      />
    </>
  );
};

/** Typed statement on a torn strip of paper. */
export const Transcript: React.FC<TranscriptProps> = (props) => (
  <AnimatePresence mode="wait" initial={false}>
    <motion.div
      key={props.turnKey}
      initial={{ opacity: 0, y: props.prefersReducedMotion ? 0 : 6 }}
      animate={{ opacity: 1, y: 0, transition: props.prefersReducedMotion ? REDUCED_FADE : NARRATIVE_IN }}
      exit={{
        opacity: 0,
        y: props.prefersReducedMotion ? 0 : -4,
        transition: props.prefersReducedMotion ? REDUCED_FADE : NARRATIVE_OUT,
      }}
      className="relative z-20 w-full shrink-0 px-4 pt-1"
    >
      <div className="relative px-5 py-3">
        <span className="interrogation-torn absolute inset-0 bg-game-paper">
          <PaperSurface worn={false} />
        </span>
        <div className="relative space-y-2">
          <TranscriptLines {...props} />
        </div>
      </div>
    </motion.div>
  </AnimatePresence>
);
