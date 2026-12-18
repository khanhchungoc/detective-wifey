import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  IoAttachOutline,
  IoBrushOutline,
  IoCheckboxOutline,
  IoChevronBack,
  IoCloseCircle,
  IoCloudOutline,
  IoCreateOutline,
  IoDocumentText,
  IoEllipsisHorizontal,
  IoMicOutline,
  IoPin,
  IoSearchOutline,
  IoShareOutline,
} from 'react-icons/io5';
import { StoryEvidenceTarget, UniversalEvidenceModal, UniversalEvidenceItem } from '../../features/investigation';
import type { AppDefinition, VirtualAppProps } from '../../shared/contracts/app-contracts';
import { useMotionState } from '../../shared/motion/useMotionState';
import { SlideStackView } from '../../shared/ui/SlideStackView';
import { extractNoteMeta, filterNotes, groupNotes, readAppData, type NoteMeta, type PersonalNote } from './data';
import './personalNotes.css';

const READ_ONLY_TOAST = 'Ghi chú chỉ hỗ trợ xem trên thiết bị này';

export const PersonalNotesApp: React.FC<VirtualAppProps> = ({
  caseData,
  onTagSuspect,
  onReturnHome,
  onViewChange,
}) => {
  const notesData = useMemo(
    () => readAppData(caseData.appsData?.['personal-notes'] || caseData.appsData?.husband_notes || {}),
    [caseData.appsData],
  );
  const notes = notesData.notes;

  const [query, setQuery] = useState('');
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [evidenceItem, setEvidenceItem] = useMotionState<UniversalEvidenceItem | null>(null, 'sheet');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const visibleNotes = useMemo(() => filterNotes(notes, query), [notes, query]);
  const groupedNotes = useMemo(() => groupNotes(visibleNotes), [visibleNotes]);

  const selectedNote = useMemo(
    () => (selectedNoteId ? notes.find((n) => n.id === selectedNoteId) ?? null : null),
    [notes, selectedNoteId],
  );
  const selectedMeta = useMemo(
    () => (selectedNote ? extractNoteMeta(selectedNote) : null),
    [selectedNote],
  );

  useEffect(() => {
    onViewChange?.({
      tab: selectedNote ? 'detail' : 'list',
      detailId: selectedNote?.id ?? null,
    });
  }, [onViewChange, selectedNote]);

  useEffect(() => {
    if (!toastMessage) return undefined;
    const timer = setTimeout(() => setToastMessage(null), 2000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  const buildEvidenceItem = useCallback(
    (note: PersonalNote, meta: NoteMeta): UniversalEvidenceItem => ({
      title: note.title,
      profileName: caseData.husband.shortName,
      subtitle: meta.displayDate ? `Ghi chú · ${meta.displayDate}` : 'Ghi chú',
      snippet: note.content,
      suspectToTag: note.suspectName || note.title || 'Ghi chú',
      kind: 'note',
      eventDate: meta.eventDate,
      eventTime: meta.eventTime,
      source: {
        caseId: caseData.caseId,
        recordId: note.id,
        clueRefId: note.clueRefId || undefined,
        title: note.title,
        snippet: note.content,
        kind: 'note',
        eventDate: meta.eventDate,
        eventTime: meta.eventTime,
      },
    }),
    [caseData.caseId, caseData.husband.shortName],
  );

  const listView = (
    <div className="relative flex h-full min-h-0 w-full flex-col bg-[var(--notes-canvas)] text-white">
      <header className="flex items-center justify-between px-4 pt-2 pb-1 shrink-0 z-30">
        <button
          type="button"
          onClick={onReturnHome}
          aria-label="Quay lại màn hình chính"
          className="notes-glass-button touch-target-min inline-flex items-center justify-center rounded-full text-white"
        >
          <IoChevronBack className="w-6 h-6" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => showToast('Đang hiển thị tất cả ghi chú')}
          aria-label="Tùy chọn"
          className="notes-glass-button touch-target-min inline-flex items-center justify-center rounded-full text-white"
        >
          <IoEllipsisHorizontal className="w-5 h-5" aria-hidden="true" />
        </button>
      </header>

      <main className="notes-scroll flex-1 overflow-y-auto px-4 pt-2 pb-28">
        <div className="mb-6">
          <h1 className="text-ios-large-title text-white">Ghi chú</h1>
          <div className="mt-1 flex items-center gap-1.5 text-ios-footnote text-[var(--notes-text-secondary)]">
            <IoCloudOutline className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">{notes.length} ghi chú · iCloud</span>
          </div>
        </div>

        {groupedNotes.length === 0 ? (
          <div className="py-12 text-center text-ios-subheadline text-[var(--notes-text-secondary)]">
            {query.trim() ? 'Không tìm thấy ghi chú phù hợp.' : 'Không có ghi chú nào.'}
          </div>
        ) : (
          <div className="space-y-6">
            {groupedNotes.map((group) => (
              <section key={group.key} aria-label={group.label}>
                <h2 className="text-ios-title-3 text-white px-1 mb-2.5 flex items-center gap-1.5">
                  {group.key === 'pinned' && (
                    <IoPin className="w-4 h-4 text-[#FFD60A]" aria-hidden="true" />
                  )}
                  <span>{group.label}</span>
                </h2>
                <div className="rounded-[24px] bg-[var(--notes-group-surface)] overflow-hidden">
                  {group.items.map(({ note, meta }, idx) => (
                    <React.Fragment key={note.id}>
                      <StoryEvidenceTarget
                        item={buildEvidenceItem(note, meta)}
                        onTriggerEvidence={setEvidenceItem}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedNoteId(note.id)}
                          className="notes-row w-full text-left px-4 py-3 min-h-[64px] flex flex-col justify-center gap-0.5"
                        >
                          <span className="text-ios-headline text-white truncate">
                            {note.title}
                          </span>
                          <span className="flex items-center gap-2 text-ios-subheadline text-[var(--notes-text-secondary)] min-w-0">
                            {meta.displayDate && (
                              <span className="tabular-nums shrink-0">{meta.displayDate}</span>
                            )}
                            <span className="truncate">
                              {meta.previewSnippet || 'Không có nội dung bổ sung'}
                            </span>
                          </span>
                        </button>
                      </StoryEvidenceTarget>
                      {idx < group.items.length - 1 && (
                        <div className="h-px ml-4 bg-[var(--notes-divider)]" aria-hidden="true" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 px-4 pb-4 pt-6 bg-gradient-to-t from-black via-black/80 to-transparent">
        <div className="pointer-events-auto flex items-center gap-3">
          <div className="notes-glass-pill flex-1 flex items-center gap-2 px-3.5 min-h-[44px] rounded-full">
            <IoSearchOutline
              className="w-5 h-5 text-[var(--notes-text-secondary)] shrink-0"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Tìm kiếm ghi chú"
              placeholder="Tìm kiếm"
              className="notes-search-input w-full bg-transparent text-ios-callout text-white placeholder:text-[var(--notes-text-secondary)] outline-none"
            />
            {query ? (
              <button
                type="button"
                aria-label="Xóa tìm kiếm"
                onClick={() => setQuery('')}
                className="touch-target-min -mr-2 inline-flex items-center justify-center rounded-full text-[var(--notes-text-secondary)]"
              >
                <IoCloseCircle className="w-5 h-5" aria-hidden="true" />
              </button>
            ) : (
              <IoMicOutline
                className="w-5 h-5 text-[var(--notes-text-secondary)] shrink-0"
                aria-hidden="true"
              />
            )}
          </div>
          <button
            type="button"
            onClick={() => showToast(READ_ONLY_TOAST)}
            aria-label="Tạo ghi chú mới"
            className="notes-glass-button touch-target-min inline-flex items-center justify-center rounded-full text-white shrink-0"
          >
            <IoCreateOutline className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="personal-notes-app relative flex h-full min-h-0 w-full flex-col select-none font-sans">
      <SlideStackView
        base={listView}
        detailKey={selectedNote ? selectedNote.id : null}
        onDismissDetail={() => setSelectedNoteId(null)}
        swipeEnabled={!evidenceItem}
        baseInert={Boolean(evidenceItem)}
        renderDetail={(requestClose) =>
          selectedNote && selectedMeta ? (
            <div className="relative flex h-full min-h-0 w-full flex-col bg-[var(--notes-canvas)] text-white">
              <header className="flex items-center justify-between px-4 pt-2 pb-1 shrink-0 z-30">
                <button
                  type="button"
                  onClick={requestClose}
                  aria-label="Quay lại danh sách ghi chú"
                  className="notes-glass-button touch-target-min inline-flex items-center justify-center rounded-full text-white"
                >
                  <IoChevronBack className="w-6 h-6" aria-hidden="true" />
                </button>
                <div className="notes-glass-pill rounded-full flex items-center px-1 gap-1">
                  <button
                    type="button"
                    onClick={() => showToast(READ_ONLY_TOAST)}
                    aria-label="Chia sẻ ghi chú"
                    className="touch-target-min inline-flex items-center justify-center rounded-full text-white"
                  >
                    <IoShareOutline className="w-5 h-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => showToast(READ_ONLY_TOAST)}
                    aria-label="Tùy chọn ghi chú"
                    className="touch-target-min inline-flex items-center justify-center rounded-full text-white"
                  >
                    <IoEllipsisHorizontal className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>
              </header>

              <main className="notes-scroll flex-1 overflow-y-auto px-5 pt-4 pb-28">
                <h1 className="text-ios-title-1 text-white">{selectedNote.title}</h1>
                {selectedMeta.displayDate && (
                  <p className="mt-1.5 text-ios-footnote tabular-nums text-[var(--notes-text-tertiary)]">
                    {selectedMeta.displayDate}
                  </p>
                )}
                <StoryEvidenceTarget
                  item={buildEvidenceItem(selectedNote, selectedMeta)}
                  onTriggerEvidence={setEvidenceItem}
                >
                  <div className="mt-5 text-ios-body text-[var(--notes-body-ink)] whitespace-pre-wrap leading-[1.6]">
                    {selectedMeta.readerBody}
                  </div>
                </StoryEvidenceTarget>
              </main>

              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 px-4 pb-4 pt-6 bg-gradient-to-t from-black via-black/80 to-transparent">
                <div className="pointer-events-auto flex items-center justify-between gap-3">
                  <div className="notes-glass-pill rounded-full flex items-center px-1.5 gap-1">
                    <button
                      type="button"
                      onClick={() => showToast(READ_ONLY_TOAST)}
                      aria-label="Danh sách kiểm tra"
                      className="touch-target-min inline-flex items-center justify-center rounded-full text-white"
                    >
                      <IoCheckboxOutline className="w-5 h-5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => showToast(READ_ONLY_TOAST)}
                      aria-label="Đính kèm"
                      className="touch-target-min inline-flex items-center justify-center rounded-full text-white"
                    >
                      <IoAttachOutline className="w-5 h-5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => showToast(READ_ONLY_TOAST)}
                      aria-label="Vẽ tay"
                      className="touch-target-min inline-flex items-center justify-center rounded-full text-white"
                    >
                      <IoBrushOutline className="w-5 h-5" aria-hidden="true" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => showToast(READ_ONLY_TOAST)}
                    aria-label="Tạo ghi chú mới"
                    className="notes-glass-button touch-target-min inline-flex items-center justify-center rounded-full text-white shrink-0"
                  >
                    <IoCreateOutline className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          ) : null
        }
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="notes-glass-pill pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full text-ios-footnote text-white whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}

      {evidenceItem && (
        <UniversalEvidenceModal
          isOpen={Boolean(evidenceItem)}
          item={evidenceItem}
          onPinEvidence={(suspect) => onTagSuspect(suspect, 'personal-notes', evidenceItem.source)}
          onClose={() => setEvidenceItem(null)}
        />
      )}
    </div>
  );
};

export const appDefinition: AppDefinition = {
  dataKeys: ['personal-notes', 'husband_notes'],
  appId: 'personal-notes',
  displayName: 'Ghi chú',
  icon: IoDocumentText,
  themeGradient: 'from-amber-500 to-yellow-600',
  themeColor: '#000000',
  bottomBarColor: '#000000',
  isLocked: false,
  component: PersonalNotesApp,
};

export const HusbandNotesApp = PersonalNotesApp;
export default PersonalNotesApp;
