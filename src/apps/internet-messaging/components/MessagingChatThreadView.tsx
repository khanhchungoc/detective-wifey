import { useMotionState } from '../../../shared/motion/useMotionState';
import React from 'react';
import { IoCallOutline, IoCheckmark, IoCheckmarkDone, IoChevronBack, IoCloseOutline, IoEllipsisHorizontal, IoEllipsisVertical, IoHappyOutline, IoImageOutline, IoLocation, IoMicOutline, IoPlay, IoPushOutline, IoTimeOutline, IoVideocamOutline } from 'react-icons/io5';
import { MessagingThread, PHOTO_CARD_NAME, type MessagingContact, type MessagingMessage } from '../types';
import { groupSenderAvatarIndex, groupSenderLabel } from '../groupChat';
import { chatImage, chatVideo, chatVideoThumb } from '../../../shared/content/chatMedia';
import { MessagingImageViewer } from './MessagingImageViewer';
import { MessagingLocationModal } from './MessagingLocationModal';
import { MessagingEvidenceSheet } from './MessagingEvidenceSheet';
import { useSwipeBack } from '../../../shared/gestures/useSwipeBack';
import { StoryEvidenceTarget } from '../../../features/investigation';
import { UniversalEvidenceItem } from '../../../features/investigation';
import { type EvidenceSource, formatDisplayTime } from '../../../shared/contracts/evidence';
import { ContactAvatarButton, type AvatarPreviewTarget } from '../../../shared/ui/ContactAvatar';
import { DateDivider } from '../../../shared/ui/DateDivider';

interface MessagingChatThreadViewProps {
  thread: MessagingThread;
  onBack: () => void;
  onTagSuspect: (suspectName: string, source?: EvidenceSource) => void;
  caseId?: string;
  contacts?: MessagingContact[];
  /** Phone owner's full name, used to label the husband's own messages when tagged as evidence. */
  husbandFullName?: string;
  onSwipeProgress?: (progress: number, displacement: number) => void;
  onSwipeEnd?: (committed: boolean) => void;
  onPreviewAvatar?: (target: AvatarPreviewTarget) => void;
  isAvatarPreviewOpen?: boolean;
}

export const MessagingChatThreadView: React.FC<MessagingChatThreadViewProps> = ({
  thread,
  onBack,
  onTagSuspect,
  caseId,
  contacts = [],
  husbandFullName,
  onSwipeProgress,
  onSwipeEnd,
  onPreviewAvatar,
  isAvatarPreviewOpen = false,
}) => {
  const [selectedLocation, setSelectedLocation] = useMotionState<{
    venueName: string;
    address: string;
    time?: string;
  } | null>(null, 'sheet');

  const [evidenceSheetItem, setEvidenceSheetItem] = useMotionState<UniversalEvidenceItem | null>(null, 'sheet');
  const [selectedImage, setSelectedImage] = React.useState<MessagingMessage | null>(null);
  const [selectedVideo, setSelectedVideo] = React.useState<MessagingMessage | null>(null);
  const messagesContainerRef = React.useRef<HTMLElement | null>(null);

  const [highlightedId, setHighlightedId] = React.useState<string | null>(null);
  const isGroup = Boolean(thread.isGroup);
  const labelOf = (msg: MessagingMessage) => (msg.sender === 'me' ? '' : groupSenderLabel(msg, contacts));
  /** Group chats only: the name a pinned message carries on the evidence board. */
  const senderNameOf = (msg: MessagingMessage) => {
    if (!isGroup) return undefined;
    if (msg.sender === 'me') return husbandFullName ? `Chồng (${husbandFullName})` : 'Chồng';
    return labelOf(msg) || undefined;
  };
  const pinnedMessage = isGroup && thread.pinnedMessageId
    ? thread.messages.find(msg => msg.id === thread.pinnedMessageId)
    : undefined;

  const jumpToMessage = React.useCallback((id: string) => {
    const target = Array.from(messagesContainerRef.current?.querySelectorAll<HTMLElement>('[data-message-id]') ?? [])
      .find(el => el.dataset.messageId === id);
    target?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
    setHighlightedId(id);
    window.setTimeout(() => setHighlightedId(null), 1800);
  }, []);

  const scrollToBottom = React.useCallback(() => {
    const el = messagesContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, []);

  React.useLayoutEffect(() => {
    scrollToBottom();
    const frameId = requestAnimationFrame(scrollToBottom);
    return () => cancelAnimationFrame(frameId);
  }, [thread.threadId, thread.messages.length, scrollToBottom]);

  const handleImageLoad = React.useCallback(() => {
    const el = messagesContainerRef.current;
    if (!el) return;
    const isNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 160;
    if (isNearBottom) {
      el.scrollTop = el.scrollHeight;
    }
  }, []);

  // Swipe back to inbox
  const swipeHandlers = useSwipeBack({
    onBack: () => {
      onBack();
    },
    enabled: !selectedImage && !selectedVideo && !evidenceSheetItem && !selectedLocation && !isAvatarPreviewOpen,
    onSwipeProgress,
    onSwipeEnd,
  });

  const evidenceSheet = evidenceSheetItem && <MessagingEvidenceSheet
    isOpen={true} title={evidenceSheetItem.title} evidenceSnippet={evidenceSheetItem.snippet}
    subtitle={evidenceSheetItem.subtitle} profileName={evidenceSheetItem.visibleAlias || thread.contactName}
    suspectToTag={evidenceSheetItem.suspectToTag} source={evidenceSheetItem.source}
    onPinEvidence={name => onTagSuspect(name, evidenceSheetItem.source)} onClose={() => setEvidenceSheetItem(null)} />;

  return (
    <div
      {...swipeHandlers}
      data-detail-layer
      style={{ touchAction: 'pan-y', backfaceVisibility: 'hidden' }}
      className="absolute inset-0 z-20 flex flex-col h-full w-full bg-[#E5EBF0] text-[#0F172A] select-none font-sans overflow-hidden shadow-2xl transform-gpu will-change-transform"
    >
      {/* Header */}
      <header className="flex items-center justify-between px-2 h-14 bg-[#0088FF] text-white shrink-0 shadow-sm z-20">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg hover:bg-white/10 active:scale-95 transition-all text-white"
            aria-label="Quay lại danh sách chat"
          >
            <IoChevronBack className="w-6 h-6" />
          </button>

          <div className="flex items-center gap-2 min-w-0 flex-1 ml-1">
            {/* Contact Avatar */}
            <ContactAvatarButton
              name={thread.contactName}
              avatarIndex={thread.avatarIndex}
              isGroup={thread.isGroup}
              size={36}
              className="shadow-sm"
              buttonClassName="-m-1 focus-visible:ring-white/80"
              onPreview={onPreviewAvatar}
            />

            <div className="min-w-0 flex-1">
              <h2 className="text-ios-headline font-bold truncate text-white leading-tight">
                {thread.contactName}
              </h2>
              <p className="text-ios-caption-1 text-white/85 truncate">
                {isGroup && thread.memberCount ? `${thread.memberCount} thành viên` : 'Bấm để xem thông tin'}
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            className="w-11 h-11 flex items-center justify-center rounded-lg hover:bg-white/10 active:scale-95 transition-all text-white"
            aria-label="Gọi thoại"
          >
            <IoCallOutline className="w-5 h-5" />
          </button>
          <button
            type="button"
            className="w-11 h-11 flex items-center justify-center rounded-lg hover:bg-white/10 active:scale-95 transition-all text-white"
            aria-label="Gọi video"
          >
            <IoVideocamOutline className="w-5 h-5" />
          </button>
          <button
            type="button"
            className="w-11 h-11 flex items-center justify-center rounded-lg hover:bg-white/10 active:scale-95 transition-all text-white"
            aria-label="Tuỳ chọn cuộc trò chuyện"
          >
            <IoEllipsisVertical className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* System banner (story data: thread.systemBanner) */}
      {thread.systemBanner && (
        <StoryEvidenceTarget
          item={{
            title: 'Thông báo hệ thống',
            snippet: thread.systemBanner,
            suspectToTag: thread.contactName,
            subtitle: `Cuộc trò chuyện với ${thread.contactName}`,
            source: caseId ? {
              caseId,
              recordId: `${thread.threadId}_banner`,
              title: 'Thông báo hệ thống',
              snippet: thread.systemBanner,
            } : undefined,
          }}
          onTriggerEvidence={setEvidenceSheetItem}
        >
          <div className="px-3 py-1.5 bg-amber-50 border-b border-amber-200 text-amber-900 text-ios-footnote flex items-center justify-center gap-1.5 shadow-xs shrink-0">
            <IoTimeOutline className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span className="font-medium text-center">{thread.systemBanner}</span>
          </div>
        </StoryEvidenceTarget>
      )}

      {/* Pinned message bar (group threads) */}
      {pinnedMessage && (
        <button
          type="button"
          data-testid="pinned-message-bar"
          data-pinned-message-id={pinnedMessage.id}
          onClick={() => jumpToMessage(pinnedMessage.id)}
          aria-label={`Tin nhắn đã ghim của ${labelOf(pinnedMessage) || 'bạn'}. Chạm để xem`}
          className="flex items-center gap-2 px-3 min-h-11 bg-white border-b border-slate-200 text-left shrink-0 active:bg-slate-50"
        >
          <IoPushOutline className="w-4 h-4 text-[#0088FF] shrink-0" aria-hidden="true" />
          <span className="min-w-0 flex-1 text-ios-footnote text-[#0F172A] truncate">
            {labelOf(pinnedMessage) && <span className="font-semibold">{labelOf(pinnedMessage)}: </span>}
            {pinnedMessage.text}
          </span>
        </button>
      )}

      {/* Messages Canvas */}
      <main
        ref={messagesContainerRef}
        data-testid="chat-messages-container"
        className="flex-1 overflow-y-auto overflow-x-hidden p-3 space-y-3 pb-24"
      >
        {/* Floating Date Badge */}
        <div className="flex justify-center my-1">
          <span className="px-3 py-0.5 rounded-full bg-slate-900/75 text-white text-ios-caption-1 font-medium shadow-xs">
            Lịch sử trò chuyện
          </span>
        </div>

        {thread.messages.map((msg, index) => {
          const isMe = msg.sender === 'me';
          const image = msg.type === 'image' ? chatImage(msg.imageAsset) : undefined;
          const videoSrc = msg.type === 'video' ? chatVideo(msg.videoAsset) : undefined;
          const videoPoster = msg.type === 'video' ? chatVideoThumb(msg.videoThumb) : undefined;
          const isVideo = msg.type === 'video' || Boolean(videoSrc);
          const videoDuration = isVideo ? (msg.videoDuration || '0:12') : undefined;

          const before = thread.messages[index - 1];
          const divider = <DateDivider time={msg.timestamp || msg.time} previous={before?.timestamp || before?.time} />;

          // Interactive Location Pin Card (CLUE-ZOLA-04)
          if (msg.type === 'location' && msg.locationData) {
            return (
              <React.Fragment key={msg.id}>
              {divider}
              <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                <StoryEvidenceTarget
                  item={{
                    title: thread.contactName,
                    snippet: `${msg.locationData.venueName}\nĐịa chỉ: ${msg.locationData.address}`,
                    suspectToTag: thread.contactName,
                    subtitle: `Vị trí chia sẻ bởi ${thread.contactName} • ${msg.time}`,
                    kind: 'message',
                    conversationId: thread.threadId,
                    visibleAlias: thread.contactName,
                    eventTime: msg.time,
                    source: caseId ? {
                      caseId,
                      recordId: msg.id,
                      clueRefId: msg.clueRefId || undefined,
                      kind: 'message',
                      conversationId: thread.threadId,
                      visibleAlias: thread.contactName,
                      eventTime: msg.time,
                      title: thread.contactName,
                      snippet: `${msg.locationData.venueName} - ${msg.locationData.address}`,
                      senderName: senderNameOf(msg),
                    } : undefined,
                  }}
                  onTriggerEvidence={setEvidenceSheetItem}
                  className="max-w-[85%]"
                >
                  <div
                    onClick={() => {
                      setSelectedLocation({
                        venueName: msg.locationData!.venueName,
                        address: msg.locationData!.address,
                        time: msg.time,
                      });
                    }}
                    className="w-full bg-white rounded-2xl rounded-bl-xs border border-slate-200 shadow-sm p-3 cursor-pointer hover:border-[#0088FF] transition-all"
                  >
                    <div className="flex items-center gap-1.5 text-rose-600 font-bold text-ios-subheadline mb-1.5">
                      <IoLocation className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>{msg.text || 'Vị trí hiện tại'}</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 space-y-0.5">
                      <h4 className="text-ios-subheadline font-bold text-[#0F172A]">
                        {msg.locationData.venueName}
                      </h4>
                      <p className="text-ios-footnote text-[#64748B] leading-tight">
                        {msg.locationData.address}
                      </p>
                    </div>
                    <div className="flex justify-between items-center mt-2 pt-1.5 border-t border-slate-100">
                      <span className="text-ios-caption-1 text-[#0088FF] font-semibold">
                        [Chạm để xem chi tiết bản đồ]
                      </span>
                      <span className="text-ios-caption-1 text-[#52525B]">{msg.time}</span>
                    </div>
                  </div>
                </StoryEvidenceTarget>
              </div>
              </React.Fragment>
            );
          }

          const msgTime = msg.timestamp || msg.time || '';
          const senderLabel = isGroup ? labelOf(msg) : '';
          const prev = thread.messages[index - 1];
          const showSender = Boolean(senderLabel) && (!prev || prev.sender === 'me' || groupSenderLabel(prev, contacts) !== senderLabel);
          const quoted = isGroup && msg.replyToId ? thread.messages.find(m => m.id === msg.replyToId) : undefined;
          const evidenceName = senderLabel || thread.contactName;
          const displayTime = formatDisplayTime(msgTime, 'timeOnly');

          // A `photoId` picture is its own card, so the board can link it to a message of the same chat.
          const cardName = msg.photoId ? PHOTO_CARD_NAME : undefined;
          const recordId = msg.photoId || msg.id;
          const conversationId = msg.photoId ? undefined : thread.threadId;
          const imageAspect = msg.photoId ? '3:4' as const : undefined;

          // Standard Message Bubble
          return (
            <React.Fragment key={msg.id}>
            {divider}
            <div
              data-message-id={msg.id}
              className={`flex ${isMe ? 'justify-end' : 'justify-start'} gap-1.5 rounded-xl transition-shadow ${highlightedId === msg.id ? 'ring-2 ring-[#0088FF]/60' : ''}`}
            >
              {isGroup && !isMe && (
                <div className="w-7 shrink-0 self-end" aria-hidden={!showSender || undefined}>
                  {showSender && (
                    <ContactAvatarButton
                      name={senderLabel}
                      avatarIndex={groupSenderAvatarIndex(msg, contacts)}
                      size={28}
                      buttonClassName="-mx-2 -my-2"
                      onPreview={onPreviewAvatar}
                    />
                  )}
                </div>
              )}
              <div className={`flex flex-col min-w-0 max-w-[80%] ${isMe ? 'items-end' : 'items-start'}`}>
              {showSender && (
                <span data-testid="group-sender-label" className="px-1 mb-0.5 text-ios-caption-1 font-semibold text-[#52525B] truncate max-w-full">
                  {senderLabel}
                </span>
              )}
              <StoryEvidenceTarget
                item={{
                  title: cardName || evidenceName,
                  snippet: msg.text,
                  suspectToTag: cardName || senderLabel || (thread.contactName !== 'Vợ' ? thread.contactName : (isMe ? (husbandFullName ? `Chồng (${husbandFullName})` : 'Chồng') : 'Vợ')),
                  subtitle: msgTime,
                  kind: image || videoSrc ? 'photo' : 'message',
                  conversationId,
                  imageAspect,
                  visibleAlias: cardName || evidenceName,
                  eventTime: msgTime,
                  direction: isMe ? 'outgoing' : 'incoming',
                  sender: isMe ? 'me' : 'them',
                  imageSrc: image || videoPoster,
                  isVideo: isVideo || undefined,
                  videoDuration,
                  videoUrl: videoSrc,
                  source: caseId ? {
                    caseId,
                    recordId,
                    clueRefId: msg.clueRefId || undefined,
                    kind: image || videoSrc ? 'photo' : 'message',
                    conversationId,
                  imageAspect,
                    visibleAlias: cardName || thread.contactName,
                    eventTime: msgTime,
                    title: cardName || thread.contactName,
                    senderName: senderNameOf(msg),
                    snippet: msg.text,
                    direction: isMe ? 'outgoing' : 'incoming',
                    sender: isMe ? 'me' : 'them',
                    imageSrc: image || videoPoster,
                    isVideo: isVideo || undefined,
                    videoDuration,
                    videoUrl: videoSrc,
                  } : undefined,
                }}
                onTriggerEvidence={setEvidenceSheetItem}
                className="w-full"
              >
                <div
                  title="Nhấn giữ để ghim vào Sổ tay"
                  className={`w-full px-3.5 py-2.5 text-ios-body shadow-[0_1px_2px_rgba(0,0,0,0.06)] relative transition-all active:scale-[0.98] ${
                    isMe
                      ? 'bg-[#D2F4FF] text-[#0F172A] rounded-[14px] rounded-tr-[4px] border border-sky-100'
                      : 'bg-[#FFFFFF] text-[#0F172A] rounded-[14px] rounded-tl-[4px] border border-slate-100'
                  }`}
                >
                  {image && <button type="button" aria-label={`Mở ảnh: ${msg.imageAlt || msg.text}`} onClick={() => setSelectedImage(msg)} className="mb-2 block min-h-11 min-w-11 rounded-lg">
                    <img src={image} alt={msg.imageAlt || msg.text} draggable={false} loading="lazy" onLoad={handleImageLoad}
                      className="max-h-72 w-full max-w-[280px] rounded-lg object-contain" />
                  </button>}
                  {videoSrc && (
                    <button
                      type="button"
                      data-testid="zola-video-bubble"
                      aria-label={`Phát video: ${msg.text || 'Video đính kèm'}`}
                      onClick={() => setSelectedVideo(msg)}
                      className="relative mb-2 block w-full max-w-[240px] min-h-11 overflow-hidden rounded-xl bg-slate-900 text-left shadow-sm"
                    >
                      {videoPoster && (
                        <img
                          src={videoPoster}
                          alt={msg.imageAlt || 'Video đính kèm'}
                          draggable={false}
                          onLoad={handleImageLoad}
                          className="h-44 w-full object-cover opacity-90"
                        />
                      )}
                      <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-black/65 text-white ring-2 ring-white/80 shadow-lg">
                          <IoPlay className="ml-0.5 h-6 w-6" aria-hidden="true" />
                        </span>
                      </span>
                      <span className="absolute bottom-2 right-2 rounded-md bg-black/75 px-2 py-0.5 text-ios-caption-2 font-semibold text-white tabular-nums">
                        {msg.videoDuration || '0:12'}
                      </span>
                      <span className="absolute top-2 left-2 rounded-md bg-black/65 px-2 py-0.5 text-ios-caption-2 font-semibold text-white">
                        Video • {displayTime}
                      </span>
                    </button>
                  )}
                  {quoted && (
                    <div data-testid="reply-quote" className="mb-1.5 border-l-2 border-[#0088FF] bg-slate-100 rounded-sm px-2 py-1 text-ios-caption-1 text-[#52525B]">
                      {labelOf(quoted) && <div className="font-semibold truncate">{labelOf(quoted)}</div>}
                      <div className="truncate">{quoted.text}</div>
                    </div>
                  )}
                  <div className="select-none">{msg.text || (msg.type === 'image' && !image ? 'Không thể hiển thị ảnh.' : '')}</div>

                  {/* Bubble Footer: Time & Read status */}
                  <div
                    className={`flex items-center gap-1 text-ios-caption-1 text-[#52525B] mt-1 ${
                      isMe ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    <span>{displayTime}</span>
                    {isMe && (
                      <span className="flex items-center text-[#0088FF]">
                        <IoCheckmarkDone className="w-3 h-3 text-[#0088FF]" />
                        <span className="ml-0.5">Đã xem</span>
                      </span>
                    )}
                    {!isMe && (
                      <span className="flex items-center text-[#64748B]">
                        <IoCheckmark className="w-3 h-3" />
                        <span className="ml-0.5">Đã nhận</span>
                      </span>
                    )}
                  </div>
                </div>
              </StoryEvidenceTarget>
              </div>
            </div>
            </React.Fragment>
          );
        })}
        <div aria-hidden="true" className="h-0 w-full" />
      </main>

      {/* Input Bar */}
      <footer className="h-[52px] bg-white border-t border-[#E2E8F0] px-1 flex items-center gap-0.5 shrink-0">
        <button
          type="button"
          className="w-11 h-11 flex items-center justify-center text-slate-500 hover:text-slate-800 active:scale-95 transition-all"
          aria-label="Nhãn dán"
        >
          <IoHappyOutline className="w-6 h-6" />
        </button>

        <div className="flex-1 min-w-0 px-1 text-ios-subheadline text-slate-400">
          <span>Tin nhắn</span>
        </div>

        <button
          type="button"
          className="w-11 h-11 flex items-center justify-center text-slate-500 hover:text-slate-800 active:scale-95 transition-all"
          aria-label="Thêm tuỳ chọn"
        >
          <IoEllipsisHorizontal className="w-6 h-6" />
        </button>

        <button
          type="button"
          className="w-11 h-11 flex items-center justify-center text-slate-500 hover:text-slate-800 active:scale-95 transition-all"
          aria-label="Ghi âm"
        >
          <IoMicOutline className="w-6 h-6" />
        </button>

        <button
          type="button"
          className="w-11 h-11 flex items-center justify-center text-slate-500 hover:text-slate-800 active:scale-95 transition-all"
          aria-label="Gửi hình ảnh"
        >
          <IoImageOutline className="w-6 h-6" />
        </button>
      </footer>

      {/* Modals */}
      {selectedImage && <MessagingImageViewer message={selectedImage} contactName={thread.contactName} conversationId={thread.threadId} caseId={caseId} senderName={senderNameOf(selectedImage)}
        onClose={() => setSelectedImage(null)} onEvidence={setEvidenceSheetItem} suspended={Boolean(evidenceSheetItem)} />}
      {selectedVideo && chatVideo(selectedVideo.videoAsset) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Trình phát video Zola"
          className="absolute inset-0 z-50 flex flex-col bg-black/95 text-white"
        >
          <header className="flex h-14 shrink-0 items-center justify-between px-3">
            <div className="min-w-0">
              <p className="truncate text-ios-subheadline font-semibold">Video gửi lúc {formatDisplayTime(selectedVideo.timestamp || selectedVideo.time || '', 'timeOnly')}</p>
              <p className="truncate text-ios-caption-1 text-white/70">{thread.contactName}</p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedVideo(null)}
              aria-label="Đóng video"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
            >
              <IoCloseOutline className="h-6 w-6" />
            </button>
          </header>
          <div className="flex min-h-0 flex-1 items-center justify-center p-3">
            <video
              src={chatVideo(selectedVideo.videoAsset)}
              poster={chatVideoThumb(selectedVideo.videoThumb)}
              controls
              playsInline
              autoPlay
              className="max-h-full max-w-full rounded-xl bg-black shadow-2xl"
            />
          </div>
          {selectedVideo.text && (
            <p className="shrink-0 px-4 pb-6 pt-2 text-center text-ios-footnote text-white/85">
              {selectedVideo.text}
            </p>
          )}
        </div>
      )}
      {selectedLocation && (
        <MessagingLocationModal
          isOpen={Boolean(selectedLocation)}
          venueName={selectedLocation.venueName}
          address={selectedLocation.address}
          time={selectedLocation.time}
          onClose={() => setSelectedLocation(null)}
        />
      )}

      {evidenceSheet && <div className="absolute inset-0 z-[60]">{evidenceSheet}</div>}
    </div>
  );
};

export const ZolaChatThreadView = MessagingChatThreadView;
export default MessagingChatThreadView;

