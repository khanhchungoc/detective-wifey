import React from 'react';
import { IoBulbOutline } from 'react-icons/io5';

export interface TutorialHintButtonProps {
  visible: boolean;
  notebookOpen: boolean;
  onPress: () => void;
}

// Phone view: bottom right corner, below dock icons and message input. Notebook view: top left, opposite the stats pill.
const PHONE_POSITION: React.CSSProperties = { right: 12, bottom: 'calc(env(safe-area-inset-bottom, 0px) + 8px)' };
const NOTEBOOK_POSITION: React.CSSProperties = { left: 12, top: 'calc(max(6px, var(--phone-system-top, 59px)) + 2px)' };

/** Keeps the shell swipe gestures from taking the tap. */
const stopPropagation = (event: React.SyntheticEvent) => event.stopPropagation();

export const TutorialHintButton: React.FC<TutorialHintButtonProps> = ({ visible, notebookOpen, onPress }) =>
  visible ? (
    <button
      type="button"
      data-tutorial-hint
      data-ui-click
      onClick={onPress}
      onPointerDown={stopPropagation}
      onTouchStart={stopPropagation}
      aria-label="Xem lại gợi ý"
      title="Xem lại gợi ý"
      style={notebookOpen ? NOTEBOOK_POSITION : PHONE_POSITION}
      className="absolute z-[55] inline-flex h-11 w-11 touch-manipulation items-center justify-center rounded-xl border border-white/10 bg-game-dossier shadow-2xl active:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-game-crimson/70"
    >
      <IoBulbOutline aria-hidden="true" className="h-5 w-5 text-game-amber" />
    </button>
  ) : null;
