import React, { useEffect, useId, useRef, useState } from 'react';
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
  IoGlobeOutline,
  IoHandLeftOutline,
  IoHomeOutline,
  IoRefresh,
  IoShareOutline,
  IoTimeOutline,
} from 'react-icons/io5';
import type { WebPage } from '../data';

interface BrowserToolbarProps {
  addressDraft: string;
  isEditingAddress: boolean;
  onAddressFocus: () => void;
  onAddressBlur: () => void;
  onAddressDraftChange: (value: string) => void;
  suggestions: readonly WebPage[];
  onSelectSuggestion: (page: WebPage) => void;
  onSubmitSearch: () => void;
  onReload: () => void;
  canGoBack: boolean;
  canGoForward: boolean;
  onGoBack: () => void;
  onGoForward: () => void;
  onOpenStart: () => void;
  onOpenHistory: () => void;
  onOpenTabs: () => void;
  tabCount: number;
  menuOpen: boolean;
  onToggleMenu: () => void;
  onCloseMenu: () => void;
}

export const BrowserToolbar: React.FC<BrowserToolbarProps> = ({
  addressDraft,
  isEditingAddress,
  onAddressFocus,
  onAddressBlur,
  onAddressDraftChange,
  suggestions,
  onSelectSuggestion,
  onSubmitSearch,
  onReload,
  canGoBack,
  canGoForward,
  onGoBack,
  onGoForward,
  onOpenStart,
  onOpenHistory,
  onOpenTabs,
  tabCount,
  menuOpen,
  onToggleMenu,
  onCloseMenu,
}) => {
  const inputId = useId();
  const menuId = useId();
  const listboxId = useId();
  const moreBtnRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);
  const [suggestionsDismissed, setSuggestionsDismissed] = useState(false);

  const showSuggestions = isEditingAddress && !menuOpen && !suggestionsDismissed && suggestions.length > 0;

  useEffect(() => {
    setHighlightedIdx(-1);
    setSuggestionsDismissed(false);
  }, [addressDraft]);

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
    if (event.key === 'Escape' && showSuggestions) {
      event.preventDefault();
      setSuggestionsDismissed(true);
      setHighlightedIdx(-1);
      return;
    }

    if (showSuggestions && event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlightedIdx(prev => (prev + 1) % suggestions.length);
      return;
    }

    if (showSuggestions && event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlightedIdx(prev => (prev <= 0 ? suggestions.length - 1 : prev - 1));
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      if (event.nativeEvent.isComposing || event.keyCode === 229) {
        return;
      }
      if (showSuggestions && highlightedIdx >= 0 && suggestions[highlightedIdx]) {
        onSelectSuggestion(suggestions[highlightedIdx]);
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
          className="glass-scrim absolute inset-0 z-20"
          onClick={onCloseMenu}
        />
      )}

      {/* Live History Typeahead Suggestions Popover */}
      <AnimatePresence>
        {showSuggestions && (
          <motion.div
            key="safali-typeahead"
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.12, ease: 'easeOut' }}
            className="glass-toast-light absolute bottom-[72px] inset-x-3 z-40 rounded-[22px] p-2 text-[var(--ios-label-primary)] max-h-[264px] overflow-y-auto"
          >
            <div className="px-2.5 py-1 flex items-center gap-1.5 text-ios-caption-2 text-[var(--ios-label-secondary)] tracking-wide">
              <IoTimeOutline aria-hidden="true" className="w-3.5 h-3.5" />
              <span>GỢI Ý TỪ LỊCH SỬ</span>
            </div>
            <ul id={listboxId} role="listbox" aria-label="Gợi ý lịch sử duyệt web" className="space-y-0.5">
              {suggestions.map((page, idx) => {
                const isActive = idx === highlightedIdx;
                return (
                  <li key={page.id} role="presentation">
                    <button
                      id={`${listboxId}-opt-${idx}`}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => onSelectSuggestion(page)}
                      className={`w-full min-h-[48px] px-2.5 py-2 rounded-2xl flex items-center gap-2.5 text-left transition-colors ${
                        isActive ? 'bg-sky-500/15' : 'hover:bg-slate-900/5 active:bg-slate-900/10'
                      }`}
                    >
                      <IoGlobeOutline aria-hidden="true" className="w-4 h-4 text-[#0284C7] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-ios-subheadline font-semibold text-[var(--ios-label-primary)] truncate">
                          {page.title}
                        </p>
                        <p className="text-ios-caption-1 text-[var(--ios-label-secondary)] font-sans truncate">
                          {page.url}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Liquid Glass More Action Menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id={menuId}
            key="safali-more-menu"
            role="menu"
            aria-label="Menu trình duyệt Safali"
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.14, ease: 'easeOut' }}
            className="glass-toast-light absolute bottom-[72px] right-3 z-40 w-[264px] rounded-[24px] p-2 text-[var(--ios-label-primary)]"
          >
            <div className="space-y-0.5">
              <button
                type="button"
                role="menuitem"
                disabled
                className="w-full min-h-[44px] px-3 flex items-center gap-3 rounded-xl text-ios-subheadline text-[var(--ios-label-tertiary)] opacity-55 cursor-not-allowed text-left"
              >
                <IoShareOutline aria-hidden="true" className="w-[18px] h-[18px] shrink-0" />
                <span>Chia sẻ</span>
              </button>
              <button
                type="button"
                role="menuitem"
                disabled
                className="w-full min-h-[44px] px-3 flex items-center gap-3 rounded-xl text-ios-subheadline text-[var(--ios-label-tertiary)] opacity-55 cursor-not-allowed text-left"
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
                    ? 'text-[var(--ios-label-primary)] hover:bg-slate-900/5 active:bg-slate-900/10'
                    : 'text-[var(--ios-label-tertiary)] opacity-45 cursor-not-allowed'
                }`}
              >
                <IoChevronForward aria-hidden="true" className="w-[18px] h-[18px] shrink-0" />
                <span>Tiến tới</span>
              </button>
            </div>

            <hr className="my-1.5 border-[var(--ios-label-quaternary)]" />

            <div className="space-y-0.5">
              <button
                type="button"
                role="menuitem"
                disabled
                className="w-full min-h-[44px] px-3 flex items-center gap-3 rounded-xl text-ios-subheadline text-[var(--ios-label-tertiary)] opacity-55 cursor-not-allowed text-left"
              >
                <IoAdd aria-hidden="true" className="w-[18px] h-[18px] shrink-0" />
                <span>Thẻ mới</span>
              </button>
              <button
                type="button"
                role="menuitem"
                disabled
                className="w-full min-h-[44px] px-3 flex items-center gap-3 rounded-xl text-ios-subheadline text-[var(--ios-label-tertiary)] opacity-55 cursor-not-allowed text-left"
              >
                <IoHandLeftOutline aria-hidden="true" className="w-[18px] h-[18px] shrink-0" />
                <span>Thẻ ẩn danh</span>
              </button>
            </div>

            <hr className="my-1.5 border-[var(--ios-label-quaternary)]" />

            <div className="grid grid-cols-3 gap-1 pt-0.5">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onOpenStart();
                  onCloseMenu();
                }}
                className="min-h-[52px] px-1.5 py-2 rounded-2xl flex flex-col items-center justify-center gap-1 hover:bg-slate-900/5 active:scale-[0.98] transition-all text-[var(--ios-label-primary)]"
              >
                <IoHomeOutline aria-hidden="true" className="w-[18px] h-[18px]" />
                <span className="text-ios-caption-1 font-semibold">Trang đầu</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onOpenHistory();
                  onCloseMenu();
                }}
                className="min-h-[52px] px-1.5 py-2 rounded-2xl flex flex-col items-center justify-center gap-1 hover:bg-slate-900/5 active:scale-[0.98] transition-all text-[var(--ios-label-primary)]"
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
                className="min-h-[52px] px-1.5 py-2 rounded-2xl flex flex-col items-center justify-center gap-1 hover:bg-slate-900/5 active:scale-[0.98] transition-all text-[var(--ios-label-primary)]"
              >
                <IoCopyOutline aria-hidden="true" className="w-[18px] h-[18px]" />
                <span className="text-ios-caption-1 font-semibold tabular-nums">
                  Thẻ ({tabCount})
                </span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Phone OS Liquid Glass Bottom Navigation Bar */}
      <nav
        aria-label="Điều hướng trình duyệt Safali"
        className="absolute inset-x-0 bottom-0 z-30 px-3 pb-3 pt-2 pointer-events-none"
      >
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={onGoBack}
            disabled={!canGoBack}
            aria-label="Quay lại"
            className={`glass-toast-light touch-target-min w-11 h-11 rounded-full flex items-center justify-center transition-all shrink-0 ${
              canGoBack
                ? 'text-[var(--ios-label-primary)] hover:brightness-105 active:scale-95'
                : 'text-[var(--ios-label-tertiary)] opacity-45 cursor-not-allowed'
            }`}
          >
            <IoChevronBack aria-hidden="true" className="w-5 h-5" />
          </button>

          <form
            onSubmit={handleFormSubmit}
            className="glass-elevated flex-1 min-w-0 min-h-[44px] h-11 rounded-full px-3 flex items-center gap-2 text-[var(--ios-label-dark-primary)]"
          >
            <IoDocumentTextOutline aria-hidden="true" className="w-4 h-4 text-[var(--ios-label-dark-secondary)] shrink-0" />
            <label htmlFor={inputId} className="sr-only">
              Tìm kiếm hoặc nhập địa chỉ web
            </label>
            <input
              id={inputId}
              type="search"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={showSuggestions}
              aria-controls={showSuggestions ? listboxId : undefined}
              aria-activedescendant={
                showSuggestions && highlightedIdx >= 0 ? `${listboxId}-opt-${highlightedIdx}` : undefined
              }
              value={addressDraft}
              onFocus={(event) => {
                onAddressFocus();
                event.currentTarget.select();
              }}
              onBlur={onAddressBlur}
              onChange={(event) => onAddressDraftChange(event.target.value)}
              onKeyDown={handleInputKeyDown}
              placeholder="Tìm kiếm hoặc nhập địa chỉ web"
              enterKeyHint="search"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              className="flex-1 min-w-0 bg-transparent text-ios-footnote text-[var(--ios-label-dark-primary)] placeholder:text-[var(--ios-label-dark-tertiary)] font-sans focus:outline-none text-center focus:text-left"
            />
            <button
              type="button"
              onClick={onReload}
              aria-label="Tải lại trang"
              className="touch-target-min w-11 h-11 -mr-2.5 flex items-center justify-center rounded-full text-[var(--ios-label-dark-secondary)] hover:bg-white/15 active:scale-95 transition-all shrink-0"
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
            className={`touch-target-min w-11 h-11 rounded-full flex items-center justify-center transition-all shrink-0 active:scale-95 ${
              menuOpen
                ? 'bg-[#007AFF] text-white shadow-lg border border-white/40'
                : 'glass-toast-light text-[var(--ios-label-primary)] hover:brightness-105'
            }`}
          >
            <IoEllipsisHorizontal aria-hidden="true" className="w-5 h-5" />
          </button>
        </div>
      </nav>
    </>
  );
};
