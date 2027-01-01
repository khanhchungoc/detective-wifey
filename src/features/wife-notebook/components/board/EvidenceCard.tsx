import { useEffect, useState, type HTMLAttributes, type MouseEvent } from 'react';
import {
  IoCallOutline,
  IoGlassesOutline,
  IoPersonOutline,
  IoReceiptOutline,
  IoTimeOutline,
} from 'react-icons/io5';
import type { AppDefinition } from '../../../../shared/contracts/app-contracts';
import type { ResolvedRideRouteCardData } from '../../../../shared/map/tripRouteResolver';
import { ContactAvatar, hasContactAvatarPhoto } from '../../../../shared/ui/ContactAvatar';
import { CARD_WIDTH, PIN_OFFSET_Y } from '../../graphEngine';
import type { PlacedNode } from '../../types';
import { EvidenceMediaFrame } from '../EvidenceMediaFrame';
import { CardActions } from './CardActions';
import { CARD_FONT, CARD_FONT_SAMPLE, isCardFontReady, planCardContent, type CardLine } from './cardContent';

type SourceApp = Pick<AppDefinition, 'displayName' | 'icon' | 'iconAsset' | 'themeGradient'>;

function getProfileName(node: PlacedNode): string | undefined {
  // A bare phone number or account is not a person, unless a chat is pinned under it.
  if (node.type === 'bridge_id' && !node.conversationId) return undefined;
  if (
    node.type === 'suspect' ||
    node.type === 'alias' ||
    node.conversationId ||
    (node.visibleAlias && ['phone', 'messages', 'internet-messaging'].includes(node.sourceAppId || ''))
  ) {
    return node.visibleAlias || node.label;
  }
  // An order named after a contact shows their face.
  return node.sourceAppId === 'ecommerce' && hasContactAvatarPhoto(node.label) ? node.label : undefined;
}

function TypeIcon({ type }: { type: string }) {
  if (type === 'alias') return <IoGlassesOutline />;
  if (type === 'suspect') return <IoPersonOutline />;
  if (type === 'bridge_id') return <IoCallOutline />;
  if (type === 'timeline_slot') return <IoTimeOutline />;
  return <IoReceiptOutline />;
}

/** The time line and the sender name of a group message. */
const META_TEXT = 'text-ios-caption-3 font-normal text-game-ink-secondary';

/** 32px picture with the source app on its bottom-right corner, or the app alone when no person is known. */
function CardAvatar({ avatarName, sourceApp, type, isGroup }: { avatarName?: string; sourceApp?: SourceApp; type: string; isGroup?: boolean }) {
  const appIcon = sourceApp && (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden text-game-text ${
        avatarName ? 'absolute -bottom-1.5 -right-1.5 h-4 w-4 rounded-[4px] ring-[1.5px] ring-game-paper' : 'h-8 w-8 rounded-lg ring-1 ring-game-ink/10'
      } ${sourceApp.iconAsset ? '' : `bg-gradient-to-br ${sourceApp.themeGradient}`}`}
      title={sourceApp.displayName}
      role="img"
      aria-label={sourceApp.displayName}
    >
      {sourceApp.iconAsset ? (
        <img src={sourceApp.iconAsset} alt="" aria-hidden="true" draggable={false} className="h-full w-full" />
      ) : <sourceApp.icon className={avatarName ? 'h-2.5 w-2.5' : 'h-4 w-4'} />}
    </span>
  );
  if (avatarName) {
    return (
      <span className="relative h-8 w-8 shrink-0">
        <ContactAvatar name={avatarName} isGroup={isGroup} size={32} shape="square" className="!rounded-lg" />
        {appIcon}
      </span>
    );
  }
  return appIcon || (
    <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-game-ink/10 text-ios-body text-game-ink-secondary">
      <TypeIcon type={type} />
    </span>
  );
}

const CLAMP = ['', 'line-clamp-1', 'line-clamp-2', 'line-clamp-3', 'line-clamp-4', 'line-clamp-5', 'line-clamp-6', 'line-clamp-[7]'];

function Line({ line }: { line: CardLine }) {
  return (
    <p className={`min-w-0 break-words ${CLAMP[line.rows]}`}>
      {line.label && <span className="sr-only">{line.label}: </span>}
      {line.text}
    </p>
  );
}

export interface EvidenceCardProps {
  node: PlacedNode;
  tiltDeg: number;
  isSelected: boolean;
  isDragging: boolean;
  /** Place among resting cards once it has been dragged. Lifted cards use their class. */
  stackZ?: number;
  isUnmasked: boolean;
  /** Another card is waiting for its string: a tap on a picture links instead of opening it. */
  isLinking?: boolean;
  sourceApp?: SourceApp;
  rideRouteLookup?: ReadonlyMap<string, ResolvedRideRouteCardData>;
  dragHandlers: HTMLAttributes<HTMLDivElement>;
  /** Keyboard and screen reader version of a tap on the card. */
  onPress?: () => void;
  onInspectNode?: (nodeId: string, entryId?: string) => void;
  onNavigateToSource: (sourceAppId?: string, recordRefId?: string) => void;
  onDelete: () => void;
}

/** Lines are measured with the card font: plan again once it has loaded. */
function useCardFont() {
  const [ready, setReady] = useState(isCardFontReady);
  useEffect(() => {
    // load() also resolves for a font that arrived between the render and this effect.
    if (ready || typeof document === 'undefined') return;
    void document.fonts?.load(CARD_FONT, CARD_FONT_SAMPLE).then(() => setReady(true), () => {});
  }, [ready]);
}

/** One pinned piece of evidence: the same paper, header and five-line body for every source app. */
export function EvidenceCard({
  node,
  tiltDeg,
  isSelected,
  isDragging,
  stackZ,
  isUnmasked,
  isLinking = false,
  sourceApp,
  rideRouteLookup,
  dragHandlers,
  onPress,
  onInspectNode,
  onNavigateToSource,
  onDelete,
}: EvidenceCardProps) {
  const isAlias = node.type === 'alias';
  useCardFont();
  const { isPhoto, sender, blocks, extraMedia, hidden, hiddenEntryId } = planCardContent(node, rideRouteLookup);
  const navigate = node.sourceAppId
    ? () => onNavigateToSource(node.sourceAppId, node.conversationId || node.recordRefId)
    : undefined;
  const inspect = onInspectNode;

  /** Pointer taps reach the drag handler through data-card-media; this click is the keyboard's. */
  const mediaButton = (entryId?: string) => ({
    'data-card-media': entryId ?? '',
    type: 'button' as const,
    onClick: (e: MouseEvent) => {
      e.stopPropagation();
      if (e.detail === 0) inspect?.(node.nodeId, entryId);
    },
  });

  const frame = isDragging
    ? 'z-[32] border-game-crimson-deep board-card--lifted ring-2 ring-game-crimson/75'
    : isSelected
    ? 'z-[31] border-game-crimson-deep board-card--lifted ring-2 ring-game-crimson/85'
    : isUnmasked && isAlias
    ? 'z-20 border-game-crimson-deep ring-1 ring-game-crimson-deep'
    : 'z-20 border-game-paper-border';

  return (
    <div
      data-node-id={node.nodeId}
      data-linking={isLinking || undefined}
      {...dragHandlers}
      className={`corkboard-node-card board-card corkboard-paper-card font-handwriting absolute cursor-grab active:cursor-grabbing transition-shadow duration-150 rounded-[3px] border px-2.5 pb-2.5 pt-3.5 ${frame}`}
      style={{
        width: `${CARD_WIDTH}px`,
        left: `${node.x}px`,
        top: `${node.y}px`,
        zIndex: isDragging || isSelected ? undefined : stackZ,
        transform: isDragging ? 'scale(1.04)' : `rotate(${tiltDeg}deg)`,
        touchAction: 'none',
      }}
    >
      {/* A sibling of the card's own buttons, not their parent. Pointers pass through to the card. */}
      <button
        type="button"
        aria-label={`Thẻ manh mối: ${node.label}`}
        aria-pressed={isSelected}
        onClick={event => {
          event.stopPropagation();
          onPress?.();
        }}
        className="pointer-events-none absolute inset-0 z-[25] rounded-[3px] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-game-paper"
      />

      {/* Marker pin at top centre; strings knot around it. */}
      <div className="absolute left-1/2 -translate-x-1/2 z-20 pointer-events-none" style={{ top: PIN_OFFSET_Y - 10 }}>
        <div className={`board-pin h-5 w-5 rounded-full transition-transform duration-150 ${isDragging ? 'scale-110' : ''}`} />
      </div>

      <div className="flex min-h-8 min-w-0 items-center gap-2.5">
        <CardAvatar avatarName={getProfileName(node)} sourceApp={sourceApp} type={node.type} isGroup={node.messages?.some(message => message.senderName)} />
        <div className="min-w-0 flex-1">
          <h4 className="break-words font-handwriting text-ios-subheadline font-normal text-game-ink line-clamp-2">{node.label}</h4>
          {sender && <p data-testid="card-sender" className={`truncate ${META_TEXT}`}>{sender}</p>}
        </div>
      </div>

      <div className="mt-2 font-handwriting text-ios-footnote text-game-ink" {...(isPhoto ? { 'data-pinned-photo': node.nodeId } : {})}>
        {blocks.map(block => (
          <div
            key={block.id}
            data-timeline-entry-id={isPhoto ? undefined : block.id}
            {...(isPhoto ? { 'data-pinned-photo-meta': node.nodeId } : {})}
          >
            {(block.time || block.direction) && (
              <div className={`flex items-center gap-1 ${META_TEXT}`}>
                {block.time && <span>{block.time}</span>}
                {block.time && block.direction && (
                  <>
                    <span aria-hidden="true">{block.direction === 'incoming' ? '↙' : '↗'}</span>
                    <span className="sr-only">
                      {node.sourceAppId === 'phone'
                        ? block.direction === 'incoming' ? 'Gọi đến' : 'Gọi đi'
                        : block.direction === 'incoming' ? 'Tin đến' : 'Tin đi'}
                    </span>
                  </>
                )}
              </div>
            )}
            {block.sender && (
              <p data-testid="card-sender" className={`truncate ${META_TEXT}`}>{block.sender}</p>
            )}
            {block.media && (
              <div className="my-0.5 flex min-h-9 items-center gap-2">
                <button
                  {...mediaButton(block.id)}
                  data-inline-media={block.id}
                  aria-label={block.media.isVideo ? `Xem video: ${block.media.videoDuration || 'Video'}` : 'Xem ảnh đính kèm'}
                  className="relative h-9 w-12 shrink-0 cursor-pointer before:absolute before:-inset-1"
                >
                  <span className="block h-full w-full overflow-hidden rounded-[3px] bg-game-backdrop">
                    <EvidenceMediaFrame
                      {...block.media}
                      label={block.caption?.text || 'Tệp đính kèm'}
                      clipIdPrefix={`inline-${block.id}`}
                      fit="cover"
                      compactBadge
                    />
                  </span>
                  {extraMedia > 0 && (
                    <span className="absolute bottom-0 right-0 rounded-[3px] bg-game-backdrop px-1 text-ios-caption-1 text-game-text">
                      +{extraMedia}
                    </span>
                  )}
                </button>
                {block.caption && <Line line={block.caption} />}
              </div>
            )}
            {block.lines.map((line, i) => <Line key={i} line={line} />)}
          </div>
        ))}

        {isPhoto && (
          <button
            {...mediaButton()}
            aria-label={`Xem ảnh: ${node.label}`}
            data-media-aspect="4:3"
            className="relative mt-1.5 block aspect-[4/3] w-full cursor-pointer overflow-hidden rounded-[2px] bg-game-backdrop"
          >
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
          </button>
        )}

        {hidden > 0 && inspect && (
          <button
            type="button"
            onClick={event => {
              event.stopPropagation();
              inspect(node.nodeId, hiddenEntryId);
            }}
            className="relative mt-1 block cursor-pointer text-left text-ios-caption-1 text-game-crimson-deep before:absolute before:-inset-x-2 before:-inset-y-3.5 before:content-[''] active:opacity-60"
          >
            +{hidden} chi tiết
          </button>
        )}
      </div>

      {isAlias && isUnmasked && (
        <div
          role="img"
          aria-label="Khớp danh tính"
          title="Khớp danh tính"
          className="ml-auto mt-1 w-fit -rotate-[8deg] rounded-[2px] border-[1.5px] border-game-crimson-deep px-1.5 font-handwriting text-ios-caption-1 uppercase text-game-crimson-deep"
        >
          Khớp
        </div>
      )}

      <CardActions
        visible={isSelected}
        onInspect={inspect ? () => inspect(node.nodeId) : undefined}
        onNavigate={navigate}
        onDelete={onDelete}
        navigateTitle={isPhoto ? 'Đến nguồn ảnh' : 'Đến chat'}
        deleteTitle={isPhoto ? 'Xóa ảnh' : 'Xóa thẻ'}
      />
    </div>
  );
}
