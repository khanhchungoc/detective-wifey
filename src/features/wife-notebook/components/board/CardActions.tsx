import type { ReactNode } from 'react';
import { IoExpandOutline, IoNavigateOutline, IoTrashOutline } from 'react-icons/io5';

interface CardActionsProps {
  visible: boolean;
  onInspect?: () => void;
  onNavigate?: () => void;
  onDelete: () => void;
  deleteTitle: string;
  navigateTitle: string;
}

function Tab({ label, title, onPress, children }: { label: string; title: string; onPress: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={title}
      onClick={e => {
        e.stopPropagation();
        onPress();
      }}
      className="group flex h-11 w-11 items-start justify-center cursor-pointer"
    >
      <span className="board-tab flex h-9 w-9 items-center justify-center text-ios-body text-game-ink transition-transform group-active:scale-90 group-hover:text-game-crimson-deep">
        {children}
      </span>
    </button>
  );
}

/** Paper tabs hanging under the selected card: 44px targets side by side, never covering the title. */
export function CardActions({ visible, onInspect, onNavigate, onDelete, deleteTitle, navigateTitle }: CardActionsProps) {
  return (
    <div
      // display: none, so the notebook's Tab order never stops on tabs that cannot take focus.
      className={`absolute right-0 top-full z-20 ${visible ? 'flex' : 'hidden'}`}
      inert={!visible}
    >
      {onInspect && (
        <Tab label="Phóng to" title="Xem đầy đủ" onPress={onInspect}><IoExpandOutline /></Tab>
      )}
      {onNavigate && (
        <Tab label="Đến chat" title={navigateTitle} onPress={onNavigate}><IoNavigateOutline /></Tab>
      )}
      <Tab label="Xóa" title={deleteTitle} onPress={onDelete}><IoTrashOutline /></Tab>
    </div>
  );
}
