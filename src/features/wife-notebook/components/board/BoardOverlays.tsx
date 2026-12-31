import { IoBookOutline } from 'react-icons/io5';

/** Empty board hint, written on a sticky note. */
export function EmptyBoardNote() {
  return (
    <div className="pointer-events-none absolute inset-x-4 bottom-24 z-20 flex justify-center">
      <div className="board-note flex max-w-[300px] items-start gap-2.5 px-5 py-4 text-left">
        <IoBookOutline aria-hidden="true" className="mt-0.5 shrink-0 text-ios-title-3 text-game-ink" />
        <div className="min-w-0 font-sans text-game-ink">
          <h3 className="text-ios-subheadline font-bold">Chưa có manh mối nào</h3>
          <p className="mt-0.5 text-ios-footnote">
            <strong>Nhấn giữ</strong> nội dung đáng ngờ để ghim lên bảng.
          </p>
        </div>
      </div>
    </div>
  );
}

/** The wife's own nudge, on a sticky note under the board tools. */
export function WifeHintNote({ text }: { text: string }) {
  return (
    <div
      className="pointer-events-none absolute inset-x-4 z-20 flex justify-center"
      // 52px clears the top-right tool bar (same top offset, 40px high) with an 8px gap.
      style={{ top: 'calc(max(6px, var(--phone-system-top, 59px)) + 52px)' }}
    >
      <p role="status" className="board-note max-w-[300px] px-5 py-3 font-sans text-ios-subheadline text-game-ink">{text}</p>
    </div>
  );
}
