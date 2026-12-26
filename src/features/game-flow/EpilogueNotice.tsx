import React, { useEffect } from 'react';
import type { EpilogueNotification } from '../../shared/contracts/case-schema';
import { NotificationBanner } from '../../shared/ui/NotificationBanner';

export const EPILOGUE_NOTICE_MS = 7000;

/** The phone message that hints at the next level. It waits until the player leaves the confrontation. */
export const EpilogueNotice: React.FC<{
  notification: EpilogueNotification | null;
  onDone: () => void;
}> = ({ notification, onDone }) => {
  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(onDone, EPILOGUE_NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notification, onDone]);

  if (!notification) return null;
  // Under the screen header, so back and mute stay free. The zero-height box blocks no taps.
  return (
    <div className="fixed inset-x-0 top-0 z-[60] mx-auto h-0 max-w-[480px] font-sans">
      <NotificationBanner
        top="calc(env(safe-area-inset-top, 0px) + 68px)"
        toast={{ toastId: 'epilogue', ...notification }}
        onClose={onDone}
        onClick={onDone}
      />
    </div>
  );
};
