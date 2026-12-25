import React from 'react';
import { IoBulbOutline } from 'react-icons/io5';

export interface TutorialHintButtonProps {
  visible: boolean;
  notebookOpen: boolean;
  onPress: () => void;
}

// Phone view: lower left, above dock and message input. Notebook view: top left, opposite the stats pill.
const PHONE_POSITION: React.CSSProperties = { bottom: 'calc(env(safe-area-inset-bottom, 0px) + 136px)' };
const NOTEBOOK_POSITION: React.CSSProperties = { top: 'calc(max(6px, var(--phone-system-top, 59px)) + 2px)' };

/** Keeps the shell swipe gestures from taking the tap. */
const stopPropagation = (event: React.SyntheticEvent) => event.stopPropagation();

export const TutorialHintButton: React.FC<TutorialHintButtonProps> = ({ visible, notebookOpen, onPress }) =>
  visible ? (
    <button
      type="button"
      data-tutorial-hint
      onClick={onPress}
      onPointerDown={stopPropagation}
      onTouchStart={stopPropagation}
      style={notebookOpen ? NOTEBOOK_POSITION : PHONE_POSITION}
      className="absolute left-3 z-[55] inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-full border border-white/10 bg-game-dossier px-3.5 font-sans text-ios-footnote font-semibold text-game-text shadow-2xl active:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-game-crimson/70"
    >
      <IoBulbOutline aria-hidden="true" className="h-4 w-4 shrink-0 text-game-amber" />
      <span>Xem lại gợi ý</span>
    </button>
  ) : null;
