import React from 'react';
import { IoCloseOutline, IoVolumeHighOutline, IoVolumeMuteOutline } from 'react-icons/io5';

/** The close and sound buttons share one height and one surface. */
const PLATE = 'min-h-[44px] border border-game-paper/25 bg-game-backdrop/80 text-game-paper';
const ICON_BUTTON =
  `min-w-[44px] ${PLATE} w-11 h-11 flex items-center justify-center rounded-xl cursor-pointer active:scale-[0.97] active:opacity-75 transition-[transform,opacity] duration-[85ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-game-amber`;

export const RoomHeader: React.FC<{
  husbandName: string;
  isMuted: boolean;
  onToggleMute?: () => void;
  onBack: () => void;
}> = (props) => (
  <header className="relative z-20 grid w-full shrink-0 grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-2 px-4">
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        props.onBack();
      }}
      aria-label="Đóng đối chất"
      className={ICON_BUTTON}
    >
      <IoCloseOutline className="h-5 w-5" aria-hidden="true" />
    </button>

    <h2 id="confrontation-title" className="sr-only">
      Đối chất · {props.husbandName}
    </h2>

    {props.onToggleMute && (
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          props.onToggleMute?.();
        }}
        aria-label={props.isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
        aria-pressed={props.isMuted}
        className={`col-start-3 ${ICON_BUTTON}`}
      >
        {props.isMuted ? (
          <IoVolumeMuteOutline className="h-5 w-5" aria-hidden="true" />
        ) : (
          <IoVolumeHighOutline className="h-5 w-5" aria-hidden="true" />
        )}
      </button>
    )}
  </header>
);
