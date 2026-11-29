import React, { useEffect, useId, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  IoAdd,
  IoBookOutline,
  IoBookmarkOutline,
  IoChevronBack,
  IoChevronForward,
  IoCopyOutline,
  IoDocumentTextOutline,
  IoEllipsisHorizontal,
  IoHandLeftOutline,
  IoRefresh,
  IoShareOutline,
} from 'react-icons/io5';

interface BrowserToolbarProps {
  addressDraft: string;
  onAddressDraftChange: (value: string) => void;
  onSubmitSearch: () => void;
  onReload: () => void;
  canGoBack: boolean;
  canGoForward: boolean;
  onGoBack: () => void;
  onGoForward: () => void;
  onOpenHistory: () => void;
  onOpenTabs: () => void;
  tabCount: number;
  menuOpen: boolean;
  onToggleMenu: () => void;
  onCloseMenu: () => void;
}

export const BrowserToolbar: React.FC<BrowserToolbarProps> = ({
  addressDraft,
  onAddressDraftChange,
  onSubmitSearch,
  onReload,
  canGoBack,
  canGoForward,
  onGoBack,
  onGoForward,
  onOpenHistory,
  onOpenTabs,
  tabCount,
  menuOpen,
  onToggleMenu,
  onCloseMenu,
}) => {
  const inputId = useId();
  const menuId = useId();
  const moreBtnRef = useRef<HTMLButtonElement>(null);
  const firstMenuItemRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (menuOpen) {
      wasOpenRef.current = true;
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          onCloseMenu();
        }
      };
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }
    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      moreBtnRef.current?.focus();
    }
    return undefined;
  }, [menuOpen, onCloseMenu]);

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (event.nativeEvent.isComposing || event.keyCode === 229) {
        return;
      }
      onSubmitSearch();
    }
  };

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmitSearch();
  };

  return (
    <>
      {menuOpen && (
        <div
          aria-hidden="true"
          className="absolute inset-0 z-20 bg-black/10"
          onClick={onCloseMenu}
        />
      )}

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id={menuId}
            key="netsurf-more-menu"
            role="menu"
            aria-label="Menu trình duyệt NetSurf"
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.14, ease: 'easeOut' }}
            className="absolute bottom-[74px] right-3 z-40 w-[256px] rounded-[24px] bg-white/92 backdrop-blur-2xl shadow-2xl border border-white/80 p-2 text-[#111827]"
          >
            <div className="space-y-0.5">
              <button
                ref={firstMenuItemRef}
                type="button"
                role="menuitem"
                disabled
                className="w-full min-h-[44px] px-3 flex items-center gap-3 rounded-xl text-ios-subheadline text-[#64748B] opacity-55 cursor-not-allowed text-left"
              >
                <IoShareOutline aria-hidden="true" className="w-[18px] h-[18px] shrink-0" />
                <span>Chia sẻ</span>
              </button>
              <button
                type="button"
                role="menuitem"
                disabled
                className="w-full min-h-[44px] px-3 flex items-center gap-3 rounded-xl text-ios-subheadline text-[#64748B] opacity-55 cursor-not-allowed text-left"
              >
                <IoBookmarkOutline aria-hidden="true" className="w-[18px] h-[18px] shrink-0" />
                <span>Thêm dấu trang</span>
              </button>
              <button
                type="button"
                role="menuitem"
                disabled={!canGoForward}
                onClick={() => {
                  onGoForward();
                  onCloseMenu();
                }}
                className={`w-full min-h-[44px] px-3 flex items-center gap-3 rounded-xl text-ios-subheadline text-left transition-colors ${
                  canGoForward
                    ? 'text-[#111827] hover:bg-slate-200/60 active:bg-slate-200'
                    : 'text-[#64748B] opacity-45 cursor-not-allowed'
                }`}
              >
                <IoChevronForward aria-hidden="true" className="w-[18px] h-[18px] shrink-0" />
                <span>Tiến tới</span>
              </button>
            </div>

            <hr className="my-1.5 border-slate-200/80" />

            <div className="space-y-0.5">
              <button
                type="button"
                role="menuitem"
                disabled
                className="w-full min-h-[44px] px-3 flex items-center gap-3 rounded-xl text-ios-subheadline text-[#64748B] opacity-55 cursor-not-allowed text-left"
              >
                <IoAdd aria-hidden="true" className="w-[18px] h-[18px] shrink-0" />
                <span>Thẻ mới</span>
              </button>
              <button
                type="button"
                role="menuitem"
                disabled
                className="w-full min-h-[44px] px-3 flex items-center gap-3 rounded-xl text-ios-subheadline text-[#64748B] opacity-55 cursor-not-allowed text-left"
              >
                <IoHandLeftOutline aria-hidden="true" className="w-[18px] h-[18px] shrink-0" />
                <span>Thẻ ẩn danh</span>
              </button>
            </div>

            <hr className="my-1.5 border-slate-200/80" />

            <div className="grid grid-cols-2 gap-1.5 pt-0.5">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onOpenHistory();
                  onCloseMenu();
                }}
                className="min-h-[52px] px-2 py-2 rounded-2xl flex flex-col items-center justify-center gap-1 hover:bg-slate-200/65 active:scale-[0.98] transition-all text-[#111827]"
              >
                <IoBookOutline aria-hidden="true" className="w-[18px] h-[18px]" />
                <span className="text-ios-caption-1 font-semibold">Lịch sử</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onOpenTabs();
                  onCloseMenu();
                }}
                className="min-h-[52px] px-2 py-2 rounded-2xl flex flex-col items-center justify-center gap-1 hover:bg-slate-200/65 active:scale-[0.98] transition-all text-[#111827]"
              >
                <IoCopyOutline aria-hidden="true" className="w-[18px] h-[18px]" />
                <span className="text-ios-caption-1 font-semibold tabular-nums">
                  Tất cả thẻ ({tabCount})
                </span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Liquid Glass Bottom Safari-parody Bar */}
      <nav
        aria-label="Điều hướng trình duyệt NetSurf"
        className="absolute inset-x-0 bottom-0 z-30 px-3 pb-3 pt-2 pointer-events-none"
      >
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={onGoBack}
            disabled={!canGoBack}
            aria-label="Quay lại"
            className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-white/85 backdrop-blur-xl shadow-lg border border-white/75 flex items-center justify-center transition-all shrink-0 ${
              canGoBack
                ? 'text-[#111827] hover:bg-white active:scale-95'
                : 'text-[#64748B] opacity-45 cursor-not-allowed'
            }`}
          >
            <IoChevronBack aria-hidden="true" className="w-5 h-5" />
          </button>

          <form
            onSubmit={handleFormSubmit}
            className="flex-1 min-w-0 min-h-[44px] h-11 rounded-full bg-slate-900/80 backdrop-blur-xl shadow-lg border border-white/15 px-3 flex items-center gap-2 text-white"
          >
            <IoDocumentTextOutline aria-hidden="true" className="w-4 h-4 text-white/80 shrink-0" />
            <label htmlFor={inputId} className="sr-only">
              Tìm kiếm hoặc nhập địa chỉ web
            </label>
            <input
              id={inputId}
              type="search"
              value={addressDraft}
              onChange={(event) => onAddressDraftChange(event.target.value)}
              onKeyDown={handleInputKeyDown}
              onFocus={(event) => event.currentTarget.select()}
              placeholder="Tìm kiếm hoặc nhập địa chỉ web"
              enterKeyHint="search"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              className="flex-1 min-w-0 bg-transparent text-ios-footnote text-white placeholder:text-white/60 font-sans focus:outline-none text-center focus:text-left"
            />
            <button
              type="button"
              onClick={onReload}
              aria-label="Tải lại trang"
              className="w-11 h-11 min-w-[44px] min-h-[44px] -mr-2.5 flex items-center justify-center rounded-full text-white/90 hover:bg-white/15 active:scale-95 transition-all shrink-0"
            >
              <IoRefresh aria-hidden="true" className="w-4 h-4" />
            </button>
          </form>

          <button
            ref={moreBtnRef}
            type="button"
            onClick={onToggleMenu}
            aria-label="Tùy chọn trình duyệt"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-controls={menuOpen ? menuId : undefined}
            className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-full backdrop-blur-xl shadow-lg border flex items-center justify-center transition-all shrink-0 active:scale-95 ${
              menuOpen
                ? 'bg-[#0284C7] text-white border-[#38BDF8]'
                : 'bg-white/85 text-[#111827] border-white/75 hover:bg-white'
            }`}
          >
            <IoEllipsisHorizontal aria-hidden="true" className="w-5 h-5" />
          </button>
        </div>
      </nav>
    </>
  );
};
