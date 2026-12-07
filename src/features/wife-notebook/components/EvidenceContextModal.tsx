import React, { useEffect, useRef } from 'react';
import { IoCloseOutline, IoLocationOutline, IoNavigateOutline, IoTimeOutline } from 'react-icons/io5';
import type { AppDefinition } from '../../../shared/contracts/app-contracts';
import { ContactAvatar } from '../../../shared/ui/ContactAvatar';
import { useDialogFocus } from '../../../shared/ui/useDialogFocus';
import type { PlacedNode } from '../types';
import { ClueTimelineRail, parseNodeToTimelineEntries } from './ClueTimelineRail';
import { EvidenceMediaFrame, extractPhotoMeta } from './EvidenceMediaFrame';

export interface EvidenceContextModalProps {
  node: PlacedNode;
  highlightedEntryId?: string | null;
  isUnmasked?: boolean;
  getSourceApp?: (
    id: string,
  ) => Pick<AppDefinition, 'displayName' | 'icon' | 'iconAsset' | 'themeGradient'> | undefined;
  onClose: () => void;
  onNavigateToSource?: (sourceAppId?: string, recordRefId?: string) => void;
}

function getProfileName(node: PlacedNode): string | undefined {
  if (
    node.type === 'suspect' ||
    node.type === 'alias' ||
    node.conversationId ||
    (node.visibleAlias && ['phone', 'messages', 'internet-messaging'].includes(node.sourceAppId || ''))
  ) {
    return node.visibleAlias || node.label;
  }
  return undefined;
}

export const EvidenceContextModal: React.FC<EvidenceContextModalProps> = ({
  node,
  highlightedEntryId = null,
  isUnmasked = false,
  getSourceApp,
  onClose,
  onNavigateToSource,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const handleKeyDown = useDialogFocus(true, dialogRef, onClose);

  const sourceApp = node.sourceAppId ? getSourceApp?.(node.sourceAppId) : undefined;
  const avatarName = getProfileName(node);
  const hasMessages = Boolean(node.messages && node.messages.length > 0);
  const timelineEntries = node.imageSrc && !hasMessages
    ? []
    : parseNodeToTimelineEntries(node);
  const showTopMedia = Boolean(node.imageSrc) && (!node.conversationId || timelineEntries.length === 0);
  const photoMeta = showTopMedia ? extractPhotoMeta(node) : null;
  const rawSubtitle = (node.subtitle || '').trim();
  const displayTitle = node.type === 'alias' && isUnmasked ? `[BÓC TRẦN] ${node.label}` : node.label;

  useEffect(() => {
    if (!highlightedEntryId || !bodyRef.current) return;
    const escaped = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(highlightedEntryId) : highlightedEntryId;
    const target = bodyRef.current.querySelector<HTMLElement>(`[data-timeline-entry-id="${escaped}"]`);
    target?.scrollIntoView({ block: 'nearest' });
  }, [highlightedEntryId]);

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#06080C]/75 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={`Chi tiết manh mối: ${displayTitle}`}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === 'Escape' || e.key === 'Tab') e.stopPropagation();
          handleKeyDown(e);
        }}
        className="corkboard-paper-card relative flex max-h-[82vh] w-full max-w-md flex-col rounded-[4px] border border-[#9a9080] text-slate-900 shadow-[0_24px_56px_rgba(0,0,0,0.82),0_6px_18px_rgba(0,0,0,0.55)] outline-none"
      >
        {/* Top Crimson Marker Pin Accent */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-2.5 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center"
        >
          <div className="absolute top-1.5 h-2.5 w-12 -rotate-2 rounded-[1px] bg-[#b39c52]/75 shadow-[0_1px_2px_rgba(0,0,0,0.35)]" />
          <div className="relative flex h-5 w-5 items-center justify-center rounded-full border border-[#d48b95]/55 bg-gradient-to-br from-[#c94b5b] via-[#9f1d32] to-[#590d1c] shadow-[0_3px_6px_rgba(0,0,0,0.6)]">
            <div className="absolute left-1 top-0.5 h-1.5 w-1.5 rounded-full bg-white/50" />
            <div className="h-1 w-1 rounded-full bg-[#090C10]/80 shadow-inner" />
          </div>
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-2.5 border-b border-[#c2b7a3]/80 px-4 pb-3 pt-5">
          <div className="flex min-w-0 flex-1 items-start gap-2.5">
            {(avatarName || sourceApp) && (() => {
              const appIcon = sourceApp && (
                <span
                  className={`flex shrink-0 items-center justify-center overflow-hidden text-white ring-1 ring-black/10 ${
                    avatarName
                      ? 'absolute -right-1.5 -top-1.5 z-10 h-4 w-4 rounded-[4px] shadow-[0_1px_3px_rgba(0,0,0,0.45)]'
                      : 'h-7 w-7 rounded-[6px] shadow-xs'
                  } ${sourceApp.iconAsset ? '' : `bg-gradient-to-br ${sourceApp.themeGradient}`}`}
                  title={sourceApp.displayName}
                  role="img"
                  aria-label={sourceApp.displayName}
                >
                  {sourceApp.iconAsset ? (
                    <img src={sourceApp.iconAsset} alt="" aria-hidden="true" draggable={false} className="h-full w-full" />
                  ) : (
                    <sourceApp.icon className={avatarName ? 'h-2.5 w-2.5' : 'h-4 w-4'} />
                  )}
                </span>
              );

              return avatarName ? (
                <span className="corkboard-film-frame relative z-10 inline-flex shrink-0 flex-col items-center p-[2px] pb-[4px] rotate-1">
                  <ContactAvatar name={avatarName} size={32} shape="square" />
                  {appIcon}
                </span>
              ) : (
                appIcon
              );
            })()}

            <div className="min-w-0 flex-1">
              <div className="corkboard-sticky-note inline-block max-w-full px-2.5 py-1 -rotate-[0.75deg]">
                <h3 className="font-handwriting text-sm font-medium leading-snug text-slate-900 break-words">
                  {displayTitle}
                </h3>
              </div>
              {sourceApp && (
                <p className="mt-1 text-[11px] font-medium text-slate-600">
                  Nguồn: {sourceApp.displayName}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="-mr-1.5 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] text-slate-600 hover:bg-black/10 hover:text-slate-900 active:scale-95 transition-colors cursor-pointer"
          >
            <IoCloseOutline className="text-xl" />
          </button>
        </div>

        {/* Scrollable Full Context Body */}
        <div
          ref={bodyRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3.5 select-text"
        >
          {showTopMedia && (
            <div data-modal-media={node.nodeId} className={timelineEntries.length > 0 ? 'mb-3 space-y-2.5' : 'space-y-3'}>
              <div className="overflow-hidden rounded-[4px] border border-[#c2b7a3] bg-[#0B1017] p-1.5">
                <EvidenceMediaFrame
                  imageSrc={node.imageSrc}
                  imagePosition={node.imagePosition}
                  imageAspect={node.imageAspect}
                  isVideo={node.isVideo}
                  videoDuration={node.videoDuration}
                  videoUrl={node.videoUrl}
                  label={displayTitle}
                  clipIdPrefix={`modal-${node.nodeId}`}
                  fit="contain"
                  interactiveVideo
                  className="rounded-[2px]"
                />
              </div>
              {photoMeta && (
                <div className="space-y-1 font-handwriting text-[13px] text-slate-700 leading-snug">
                  {photoMeta.dateTimeText && (
                    <div className="flex items-start gap-1.5">
                      <IoTimeOutline className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
                      <span className="min-w-0 break-words">{photoMeta.dateTimeText}</span>
                    </div>
                  )}
                  {photoMeta.locationText && (
                    <div className="flex items-start gap-1.5">
                      <IoLocationOutline className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#DC2626]" aria-hidden="true" />
                      <span className="min-w-0 break-words">{photoMeta.locationText}</span>
                    </div>
                  )}
                </div>
              )}
              {rawSubtitle && !photoMeta?.locationText && rawSubtitle !== photoMeta?.dateTimeText && (
                <p className="font-handwriting text-[13px] leading-relaxed text-slate-800 whitespace-pre-line break-words">
                  {rawSubtitle}
                </p>
              )}
            </div>
          )}

          {timelineEntries.length > 0 ? (
            <ClueTimelineRail
              entries={timelineEntries}
              highlightedEntryId={highlightedEntryId}
              relaxed
              hideEntryMedia={showTopMedia}
              className="font-handwriting"
            />
          ) : !showTopMedia ? (
            <p className="font-handwriting text-sm text-slate-600">
              Không có nội dung chi tiết bổ sung.
            </p>
          ) : null}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2 border-t border-[#c2b7a3]/80 bg-black/[0.03] px-4 py-2.5">
          {node.sourceAppId && onNavigateToSource && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigateToSource(node.sourceAppId, node.conversationId || node.recordRefId);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-[#b6aa94] bg-[#e5decb] px-3 text-xs font-semibold text-slate-800 hover:bg-[#dad1ba] active:scale-95 transition-colors cursor-pointer"
            >
              <IoNavigateOutline className="text-sm" />
              <span>Đi tới nguồn</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center justify-center rounded-[4px] bg-[#1e293b] px-3.5 text-xs font-semibold text-white hover:bg-[#0f172a] active:scale-95 transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
