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
