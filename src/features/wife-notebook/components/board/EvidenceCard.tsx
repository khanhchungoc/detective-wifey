import type { HTMLAttributes } from 'react';
import {
  IoCallOutline,
  IoChatbubblesOutline,
  IoCubeOutline,
  IoFlashOutline,
  IoGlassesOutline,
  IoLocationOutline,
  IoPersonOutline,
  IoReceiptOutline,
  IoTimeOutline,
} from 'react-icons/io5';
import type { AppDefinition } from '../../../../shared/contracts/app-contracts';
import type { ResolvedRideRouteCardData } from '../../../../shared/map/tripRouteResolver';
import { ContactAvatar } from '../../../../shared/ui/ContactAvatar';
import { CARD_WIDTH, PIN_OFFSET_Y } from '../../graphEngine';
import type { PlacedNode } from '../../types';
import { ClueTimelineRail, parseNodeToTimelineEntries } from '../ClueTimelineRail';
import { EvidenceMediaFrame, extractPhotoMeta } from '../EvidenceMediaFrame';
import { CardActions } from './CardActions';
import { CARD_KIND_HEADING, getCardKind, type CardKind } from './cardKind';

type SourceApp = Pick<AppDefinition, 'displayName' | 'icon' | 'iconAsset' | 'themeGradient'>;

const KIND_ICON: Record<Exclude<CardKind, 'paper'>, typeof IoReceiptOutline> = {
  receipt: IoReceiptOutline,
  shipping: IoCubeOutline,
  call: IoCallOutline,
  chat: IoChatbubblesOutline,
};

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

function TypeIcon({ type, isAlias, isUnmasked }: { type: string; isAlias: boolean; isUnmasked: boolean }) {
  if (isAlias && !isUnmasked) return <IoGlassesOutline />;
  if (type === 'suspect') return <IoPersonOutline />;
  if (type === 'bridge_id') return <IoCallOutline />;
  if (type === 'timeline_slot') return <IoTimeOutline />;
  return <IoReceiptOutline />;
}

/** Source app shows as a small badge on the profile picture's top-right corner (alone when there is no picture). */
function SourceBadge({ avatarName, sourceApp }: { avatarName?: string; sourceApp?: SourceApp }) {
  if (!avatarName && !sourceApp) return null;
  const appIcon = sourceApp && (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden text-game-text ring-1 ring-game-ink/10 ${avatarName ? 'absolute -right-1.5 -top-1.5 z-10 h-4 w-4 rounded-[4px]' : 'h-5 w-5 rounded-[4px]'} ${sourceApp.iconAsset ? '' : `bg-gradient-to-br ${sourceApp.themeGradient}`}`}
      title={sourceApp.displayName}
      role="img"
      aria-label={sourceApp.displayName}
    >
      {sourceApp.iconAsset ? (
        <img src={sourceApp.iconAsset} alt="" aria-hidden="true" draggable={false} className="h-full w-full" />
      ) : <sourceApp.icon className={avatarName ? 'h-2.5 w-2.5' : 'h-3 w-3'} />}
    </span>
  );
  return avatarName ? (
    <span className="corkboard-film-frame relative z-10 inline-flex shrink-0 flex-col items-center p-[2px] pb-[4px] rotate-2">
      <ContactAvatar name={avatarName} size={26} shape="square" />
      {appIcon}
    </span>
  ) : <>{appIcon}</>;
}

export interface EvidenceCardProps {
  node: PlacedNode;
  tiltDeg: number;
  isSelected: boolean;
  isDragging: boolean;
  isUnmasked: boolean;
  hasContradiction: boolean;
  sourceApp?: SourceApp;
  rideRouteLookup?: ReadonlyMap<string, ResolvedRideRouteCardData>;
  dragHandlers: HTMLAttributes<HTMLDivElement>;
  onInspectNode?: (nodeId: string, entryId?: string) => void;
  onNavigateToSource: (sourceAppId?: string, recordRefId?: string) => void;
  onDelete: () => void;
  onDeleteMessage?: (nodeId: string, messageRecordId: string) => void;
}

/** One pinned piece of evidence: shared paper skeleton plus a printed decoration per source app. */
export function EvidenceCard({
  node,
  tiltDeg,
  isSelected,
  isDragging,
  isUnmasked,
  hasContradiction,
  sourceApp,
  rideRouteLookup,
  dragHandlers,
  onInspectNode,
  onNavigateToSource,
  onDelete,
  onDeleteMessage,
}: EvidenceCardProps) {
  const isAlias = node.type === 'alias';
  const avatarName = getProfileName(node);
  const timelineEntries = node.imageSrc && (!node.messages || node.messages.length === 0)
    ? []
    : parseNodeToTimelineEntries(node, rideRouteLookup);
  const isPureMediaCard = Boolean(node.imageSrc) && (!node.conversationId || timelineEntries.length === 0);
  const photoMeta = isPureMediaCard ? extractPhotoMeta(node) : null;
  const kind = isPureMediaCard ? 'paper' : getCardKind(node.sourceAppId);
  const KindIcon = kind === 'paper' ? null : KIND_ICON[kind];
  const title = isAlias && isUnmasked ? `[BÓC TRẦN] ${node.label}` : node.label;
  const navigate = node.sourceAppId
    ? () => onNavigateToSource(node.sourceAppId, node.conversationId || node.recordRefId)
    : undefined;

  const frame = isDragging
    ? 'z-[31] border-game-crimson-deep board-card--lifted ring-2 ring-game-crimson/75'
    : isSelected
    ? 'z-[31] border-game-crimson-deep board-card--lifted ring-2 ring-game-crimson/85'
    : isUnmasked && isAlias
    ? 'z-20 border-game-crimson-deep ring-1 ring-game-crimson-deep'
    : hasContradiction
    ? 'z-20 border-game-amber ring-1 ring-game-amber/80'
    : 'z-20 border-game-paper-border';

  return (
    <div
      data-node-id={node.nodeId}
      data-card-kind={isPureMediaCard ? 'photo' : kind}
      {...dragHandlers}
      className={`corkboard-node-card board-card absolute cursor-grab active:cursor-grabbing transition-shadow duration-150 ${
        isPureMediaCard
          ? 'board-card--photo rounded-[2px] border bg-game-film-frame p-1.5 pt-2.5 pb-1.5'
          : `corkboard-paper-card board-card--${kind} rounded-[3px] border p-2 pt-[14px]`
      } ${frame}`}
      style={{
        width: `${CARD_WIDTH}px`,
        left: `${node.x}px`,
        top: `${node.y}px`,
        transform: isDragging ? 'scale(1.04)' : `rotate(${tiltDeg}deg)`,
        touchAction: 'none',
      }}
    >
      {/* Masking tape and crimson marker pin at top centre; strings knot around this pin. */}
      <div className="absolute left-1/2 -translate-x-1/2 z-20 pointer-events-none flex flex-col items-center" style={{ top: PIN_OFFSET_Y - 10 }}>
        <div aria-hidden="true" className="absolute top-1.5 h-2.5 w-10 -rotate-2 rounded-[1px] bg-game-tape/75 shadow-sm" />
        <div className={`board-pin relative h-5 w-5 rounded-full transition-transform duration-150 ${isDragging ? 'scale-110' : ''}`} />
      </div>

      {KindIcon && kind !== 'paper' && (
        <div className="board-card__heading -mx-1 mb-2 flex items-center justify-center gap-1 px-1 text-ios-caption-1 font-bold uppercase">
          <KindIcon aria-hidden="true" className="shrink-0" />
          <span>{CARD_KIND_HEADING[kind]}</span>
        </div>
      )}

      {isPureMediaCard ? (
        /* Polaroid photo/video pin in a compact 4:3 frame; conversation-pinned media without messages includes a header */
        <div data-pinned-photo={node.nodeId} className="relative">
          {node.conversationId && (
            <div className="relative mb-1.5 -ml-2.5 flex min-w-0 items-center justify-between gap-1.5 w-[calc(100%+10px)]">
              <div className="corkboard-sticky-note relative flex min-w-0 items-center gap-1 py-0.5 pl-2 pr-2 -rotate-[1.5deg]">
                <h4 className="font-handwriting text-ios-footnote font-medium text-game-ink break-words">{title}</h4>
              </div>
              <SourceBadge avatarName={avatarName} sourceApp={sourceApp} />
            </div>
          )}

          <div data-media-aspect="4:3" className="relative aspect-[4/3] w-full overflow-hidden rounded-[1px] bg-game-backdrop">
            <EvidenceMediaFrame
              imageSrc={node.imageSrc}
              imagePosition={node.imagePosition}
              imageAspect={node.imageAspect}
              isVideo={node.isVideo}
              videoDuration={node.videoDuration}
              videoUrl={node.videoUrl}
              label={node.label}
              clipIdPrefix={`polaroid-${node.nodeId}`}
              fit="cover"
            />
          </div>

          {photoMeta && (
            <div data-pinned-photo-meta={node.nodeId} className="mt-1.5 space-y-0.5 px-0.5 font-handwriting text-ios-caption-1 text-game-ink-secondary">
              {photoMeta.dateTimeText && (
                <div className="flex items-start gap-1">
                  <IoTimeOutline className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                  <span className="min-w-0 break-words">{photoMeta.dateTimeText}</span>
                </div>
              )}
              {photoMeta.locationText && (
                <div className="flex items-start gap-1">
                  <IoLocationOutline className="mt-0.5 h-3 w-3 shrink-0 text-game-crimson-deep" aria-hidden="true" />
                  <span className={`min-w-0 break-words ${isSelected ? '' : 'line-clamp-2'}`}>{photoMeta.locationText}</span>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className={`relative flex min-h-[32px] min-w-0 items-start justify-between gap-1.5 -ml-3 -mt-1 w-[calc(100%+12px)] ${timelineEntries.length > 0 ? 'mb-1.5' : ''}`}>
          <div className="corkboard-sticky-note relative flex min-w-0 items-center gap-1 py-0.5 pl-2 pr-2 -rotate-[1.5deg]">
            {!avatarName && !sourceApp && (
              <span aria-hidden="true" className="shrink-0 text-ios-caption-1 text-game-ink-secondary">
                <TypeIcon type={node.type} isAlias={isAlias} isUnmasked={isUnmasked} />
              </span>
            )}
            <h4 className="min-w-0 font-handwriting text-ios-footnote font-medium text-game-ink break-words">{title}</h4>
          </div>
          <SourceBadge avatarName={avatarName} sourceApp={sourceApp} />
        </div>
      )}

      <CardActions
        visible={isSelected}
        onInspect={isPureMediaCard && onInspectNode ? () => onInspectNode(node.nodeId) : undefined}
        onNavigate={navigate}
        onDelete={onDelete}
        navigateTitle={isPureMediaCard ? 'Đến nguồn ảnh' : 'Đến chat'}
        deleteTitle={isPureMediaCard ? 'Xóa ảnh' : 'Xóa thẻ'}
      />

      {timelineEntries.length > 0 && (
        <div className="pt-0.5">
          <ClueTimelineRail
            entries={timelineEntries}
            isSelected={isSelected}
            truncateLongEntries
            variant={kind}
            contactName={node.visibleAlias || node.label}
            hideEntryMedia={isPureMediaCard}
            onInspectEntry={onInspectNode ? entryId => onInspectNode(node.nodeId, entryId) : undefined}
            className="font-handwriting"
            onDeleteItem={onDeleteMessage ? msgId => onDeleteMessage(node.nodeId, msgId) : undefined}
          />
        </div>
      )}

      {kind === 'shipping' && <div aria-hidden="true" className="board-barcode mt-2" />}

      {isAlias && isUnmasked && (
        <div className="mt-1.5 inline-flex items-center gap-1 rounded-[2px] border border-game-crimson-deep bg-game-film-frame px-1.5 py-0.5 font-handwriting text-ios-caption-1 uppercase text-game-ink">
          <span>Khớp danh tính</span>
        </div>
      )}
      {hasContradiction && (
        <div className="mt-1.5 inline-flex items-center gap-1 rounded-[2px] border border-game-ink/40 bg-game-sticky px-1.5 py-0.5 font-handwriting text-ios-caption-1 uppercase text-game-ink">
          <IoFlashOutline aria-hidden="true" className="shrink-0" />
          <span>Mâu thuẫn</span>
        </div>
      )}
    </div>
  );
}
