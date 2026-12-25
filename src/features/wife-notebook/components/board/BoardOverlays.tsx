import { IoBookOutline, IoCloseOutline, IoCutOutline } from 'react-icons/io5';

/** Empty board hint, written on a sticky note. */
export function EmptyBoardNote() {
  return (
    <div className="pointer-events-none absolute inset-x-4 bottom-24 z-20 flex justify-center">
      <div className="board-note flex max-w-[300px] items-start gap-2.5 px-4 py-3 text-left -rotate-[1.5deg]">
        <IoBookOutline aria-hidden="true" className="mt-0.5 shrink-0 text-ios-title-3 text-game-ink" />
        <div className="min-w-0 font-handwriting text-game-ink">
          <h3 className="text-ios-subheadline font-bold">Chưa có manh mối nào</h3>
          <p className="mt-0.5 text-ios-footnote">
            <strong>Nhấn giữ</strong> nội dung đáng ngờ để ghim lên bảng.
          </p>
        </div>
      </div>
    </div>
  );
}

/** Sits under the stats pill and lets taps fall through to the cards; only cancel takes pointer events. */
export function PairingNote({ onCancel }: { onCancel: () => void }) {
  return (
    <div
      data-pairing-banner
      style={{ top: 'calc(max(6px, var(--phone-system-top, 59px)) + 50px)' }}
      className="board-note pointer-events-none absolute left-4 right-4 z-40 flex items-center justify-between gap-2 py-1 pl-4 pr-1 -rotate-[0.75deg]"
    >
      <span role="status" className="font-handwriting text-ios-subheadline font-medium text-game-ink">
        Chạm thẻ thứ hai để nối dây
      </span>
      <button
        type="button"
        onClick={onCancel}
        className="pointer-events-auto flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1 px-2 font-handwriting text-ios-subheadline font-bold text-game-ink underline underline-offset-4 active:scale-95 cursor-pointer"
      >
        <IoCloseOutline aria-hidden="true" className="text-ios-body" /> Huỷ
      </button>
    </div>
  );
}

/** Paper evidence tag for the selected string. */
export function StringTag({ onCut, onClear }: { onCut: () => void; onClear: () => void }) {
  return (
    <div className="corkboard-control-dock board-tag absolute bottom-24 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 py-1.5 pl-7 pr-1.5">
      <span className="whitespace-nowrap font-handwriting text-ios-footnote font-medium text-game-ink">Đã chọn sợi dây</span>
      <button
        type="button"
        onClick={onCut}
        className="flex min-h-[44px] items-center gap-1 whitespace-nowrap rounded-[3px] bg-game-crimson-deep px-3 font-sans text-ios-footnote font-bold uppercase text-game-text shadow active:scale-95 cursor-pointer"
      >
        <IoCutOutline aria-hidden="true" className="text-ios-body" /> Cắt dây
      </button>
      <button
        type="button"
        aria-label="Bỏ chọn sợi dây"
        onClick={onClear}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] text-game-ink active:scale-95 cursor-pointer"
      >
        <IoCloseOutline className="text-ios-title-3" />
      </button>
    </div>
  );
}
