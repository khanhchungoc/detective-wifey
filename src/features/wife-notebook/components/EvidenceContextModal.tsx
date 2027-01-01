import React, { useEffect, useRef } from 'react';
import { IoCloseOutline, IoLocationOutline, IoTimeOutline } from 'react-icons/io5';
import type { AppDefinition } from '../../../shared/contracts/app-contracts';
import type { ResolvedRideRouteCardData } from '../../../shared/map/tripRouteResolver';
import { ContactAvatar } from '../../../shared/ui/ContactAvatar';
import { useDialogFocus } from '../../../shared/ui/useDialogFocus';
import type { PlacedNode } from '../types';
import { ClueTimelineRail, parseNodeToTimelineEntries } from './ClueTimelineRail';
import { EvidenceMediaFrame, extractPhotoMeta } from './EvidenceMediaFrame';

export interface EvidenceContextModalProps {
  node: PlacedNode;
  highlightedEntryId?: string | null;
  isUnmasked?: boolean;
  rideRouteLookup?: ReadonlyMap<string, ResolvedRideRouteCardData>;
  getSourceApp?: (
    id: string,
  ) => Pick<AppDefinition, 'displayName' | 'icon' | 'iconAsset' | 'themeGradient'> | undefined;
  /** Removes one pinned message: the board card has no room for a button per entry. */
  onDeleteMessage?: (messageRecordId: string) => void;
  onClose: () => void;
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
  rideRouteLookup,
  getSourceApp,
  onDeleteMessage,
  onClose,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const handleKeyDown = useDialogFocus(true, dialogRef, onClose);

  const sourceApp = node.sourceAppId ? getSourceApp?.(node.sourceAppId) : undefined;
  const avatarName = getProfileName(node);
  const hasMessages = Boolean(node.messages && node.messages.length > 0);
  const timelineEntries = node.imageSrc && !hasMessages
    ? []
    : parseNodeToTimelineEntries(node, rideRouteLookup);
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
      className="absolute inset-0 z-50 flex items-center justify-center bg-game-backdrop/75 p-2.5 sm:p-4 backdrop-blur-[2px]"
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
        className="corkboard-paper-card relative flex max-h-[86vh] sm:max-h-[82vh] w-full max-w-md flex-col rounded-[4px] border border-game-paper-border text-game-ink shadow-[0_24px_56px_rgba(0,0,0,0.82),0_6px_18px_rgba(0,0,0,0.55)] outline-none"
      >
        {/* Top Crimson Marker Pin Accent */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-2.5 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center"
        >
          <div className="absolute top-1.5 h-2.5 w-12 -rotate-2 rounded-[1px] bg-game-tape/75 shadow-[0_1px_2px_rgba(0,0,0,0.35)]" />
          <div className="relative flex h-5 w-5 items-center justify-center rounded-full border border-game-paper/40 bg-gradient-to-br from-game-crimson to-game-crimson-deep shadow-[0_3px_6px_rgba(0,0,0,0.6)]">
            <div className="absolute left-1 top-0.5 h-1.5 w-1.5 rounded-full bg-white/50" />
            <div className="h-1 w-1 rounded-full bg-game-backdrop/80 shadow-inner" />
          </div>
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-2.5 border-b border-game-paper-border px-3 pb-2.5 pt-4 sm:px-4 sm:pb-3 sm:pt-5">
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
                  <ContactAvatar name={avatarName} isGroup={node.messages?.some(message => message.senderName)} size={32} shape="square" />
                  {appIcon}
                </span>
              ) : (
                appIcon
              );
            })()}

            <div className="min-w-0 flex-1">
              <div className="corkboard-sticky-note inline-block max-w-full px-2.5 py-1 -rotate-[0.75deg]">
                <h3 className="font-sans text-ios-subheadline font-medium text-game-ink break-words">
                  {displayTitle}
                </h3>
              </div>
              {sourceApp && (
                <p className="mt-1 text-ios-caption-1 text-game-ink-secondary">
                  Nguồn: {sourceApp.displayName}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="-mr-1.5 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] text-game-ink-secondary hover:bg-game-ink/10 hover:text-game-ink active:scale-95 transition-colors cursor-pointer"
          >
            <IoCloseOutline className="text-xl" />
          </button>
        </div>

        {/* Scrollable Full Context Body */}
        <div
          ref={bodyRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-2.5 sm:px-4 sm:py-3 select-text"
        >
          {showTopMedia && (
            <div data-modal-media={node.nodeId} className={timelineEntries.length > 0 ? 'mb-3 space-y-2.5' : 'space-y-3'}>
              <div className="overflow-hidden rounded-[4px] border border-game-paper-border bg-game-backdrop p-1.5">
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
                <div className="space-y-1 font-sans text-ios-footnote text-game-ink-secondary">
                  {photoMeta.dateTimeText && (
                    <div className="flex items-start gap-1.5">
                      <IoTimeOutline className="mt-0.5 h-3.5 w-3.5 shrink-0 text-game-ink-secondary" aria-hidden="true" />
                      <span className="min-w-0 break-words">{photoMeta.dateTimeText}</span>
                    </div>
                  )}
                  {photoMeta.locationText && (
                    <div className="flex items-start gap-1.5">
                      <IoLocationOutline className="mt-0.5 h-3.5 w-3.5 shrink-0 text-game-crimson-deep" aria-hidden="true" />
                      <span className="min-w-0 break-words">{photoMeta.locationText}</span>
                    </div>
                  )}
                </div>
              )}
              {rawSubtitle && !photoMeta?.locationText && rawSubtitle !== photoMeta?.dateTimeText && (
                <p className="font-sans text-ios-footnote text-game-ink whitespace-pre-line break-words">
                  {rawSubtitle}
                </p>
              )}
            </div>
          )}

          {timelineEntries.length > 0 ? (
            <ClueTimelineRail
              entries={timelineEntries}
              relaxed
              isSelected
              onDeleteItem={hasMessages ? onDeleteMessage : undefined}
              hideEntryMedia={showTopMedia}
              className="font-sans"
            />
          ) : !showTopMedia ? (
            <p className="font-sans text-ios-subheadline text-game-ink-secondary">
              Không có nội dung chi tiết bổ sung.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
};
