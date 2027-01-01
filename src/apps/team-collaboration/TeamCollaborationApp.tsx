import { Fragment, useState } from 'react';
import { useMotionState } from '../../shared/motion/useMotionState';
import { readAppData, type TeamChannel } from './data';
import { VirtualAppProps, AppDefinition } from '../../shared/contracts/app-contracts';
import { getAppBrand } from '../../shared/branding';
import { IoChevronBack, IoChevronForward, IoPeople, IoPeopleOutline } from 'react-icons/io5';
import { SlideStackView } from '../../shared/ui/SlideStackView';
import { StoryEvidenceTarget, UniversalEvidenceModal, type UniversalEvidenceItem } from '../../features/investigation';

import { DateDivider } from '../../shared/ui/DateDivider';
import { formatDisplayTime } from '../../shared/contracts/evidence';

const BRAND = getAppBrand('team-collaboration');

export const TeamCollaborationApp: React.FC<VirtualAppProps> = ({
  caseData,
  onTagSuspect,
}) => {
  const teamData = readAppData(caseData.appsData?.['team-collaboration'] || {});
  const channels = teamData.channels || [];
  const [selectedChannel, setSelectedChannel] = useState<TeamChannel | null>(null);
  const [evidenceItem, setEvidenceItem] = useMotionState<UniversalEvidenceItem | null>(null, 'sheet');

  const channelListLayer = (
    <div className="flex flex-col h-full w-full bg-[#F5F5F5] text-[#252424] min-h-0 relative overflow-hidden">
      <header className="flex items-center justify-between px-3 h-14 bg-[#464EB8] text-white shadow-md shrink-0">
        <div className="w-11" />
        <div className="flex items-center gap-2">
          <IoPeopleOutline className="w-5 h-5 text-white" />
          <h1 className="text-ios-headline font-bold tracking-tight">{BRAND.brandName}</h1>
        </div>
        <div className="w-11" />
      </header>

      <main className="flex-1 overflow-y-auto p-3 space-y-3 pb-24">
        <div className="flex items-center justify-between px-1 text-ios-caption-1 font-semibold text-[#52525B]">
          <span>KÊNH LÀM VIỆC NHÓM</span>
        </div>

        {channels.length === 0 ? (
          <div className="p-8 text-center text-ios-subheadline text-[#52525B]">
            Không có thông báo nhóm mới.
          </div>
        ) : (
          channels.map((ch) => (
            <StoryEvidenceTarget
              key={ch.id}
              item={{
                title: `Kênh: ${ch.name}`,
                subtitle: BRAND.brandName,
                snippet: ch.lastMessage,
                suspectToTag: ch.suspectName || ch.name || 'Tin nhắn nội bộ',
                source: {
                  caseId: caseData.caseId,
                  recordId: ch.id,
                  clueRefId: ch.clueRefId || undefined,
                  title: `Kênh: ${ch.name}`,
                  subtitle: BRAND.brandName,
                  snippet: ch.lastMessage,
                },
              }}
              onTriggerEvidence={setEvidenceItem}
            >
              <button
                type="button"
                onClick={() => ch.messages.length > 0 && setSelectedChannel(ch)}
                className="w-full text-left p-4 bg-white rounded-xl shadow-sm border border-slate-200 space-y-1.5 min-h-[64px] cursor-pointer hover:bg-slate-50 transition-all"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-bold text-ios-subheadline text-[#464EB8] truncate">{ch.name}</h4>
                  <span className="flex items-center gap-1 text-ios-caption-2 text-[#64748B] shrink-0">
                    <span>{ch.messages.length > 0 ? `${ch.messages.length} tin` : 'Nhấn giữ'}</span>
                    {ch.messages.length > 0 && <IoChevronForward className="w-4 h-4" aria-hidden="true" />}
                  </span>
                </div>
                <p className="text-ios-footnote text-[#252424]">{ch.lastMessage}</p>
              </button>
            </StoryEvidenceTarget>
          ))
        )}
      </main>
    </div>
  );

  return (
    <div className="relative flex flex-col h-full w-full bg-[#F5F5F5] text-[#252424] select-none font-sans overflow-hidden">
      <SlideStackView
        base={channelListLayer}
        detailKey={selectedChannel?.id ?? null}
        onDismissDetail={() => setSelectedChannel(null)}
        swipeEnabled={!evidenceItem}
        renderDetail={(requestClose) =>
          selectedChannel ? (
            <div className="flex flex-col h-full w-full bg-[#F5F5F5] overflow-hidden">
              <header className="flex items-center justify-between px-2 h-14 bg-[#464EB8] text-white shadow-md shrink-0">
                <button
                  type="button"
                  onClick={requestClose}
                  className="flex items-center gap-1 min-w-[44px] min-h-[44px] px-2 text-ios-subheadline font-semibold rounded-lg hover:bg-white/10 active:scale-95 transition-all"
                  aria-label="Quay lại danh sách kênh"
                >
                  <IoChevronBack className="w-5 h-5" />
                  <span>Kênh</span>
                </button>
                <h1 className="text-ios-headline font-bold tracking-tight truncate px-2">
                  {selectedChannel.name}
                </h1>
                <div className="w-11" />
              </header>

              <main className="flex-1 overflow-y-auto p-3 space-y-2.5 pb-24">
                {selectedChannel.messages.map((msg, index) => (
                  <Fragment key={msg.id}>
                  <DateDivider time={msg.time} previous={selectedChannel.messages[index - 1]?.time} />
                  <StoryEvidenceTarget
                    item={{
                      title: `${selectedChannel.name} - ${msg.sender}`,
                      profileName: msg.sender,
                      subtitle: msg.time || BRAND.brandName,
                      snippet: msg.text,
                      suspectToTag: msg.sender || selectedChannel.name,
                      kind: 'message',
                      eventTime: msg.time || undefined,
                      source: {
                        caseId: caseData.caseId,
                        recordId: msg.id,
                        clueRefId: msg.clueRefId || selectedChannel.clueRefId || undefined,
                        title: `${selectedChannel.name} - ${msg.sender}`,
                        subtitle: msg.time || BRAND.brandName,
                        snippet: msg.text,
                        kind: 'message',
                        eventTime: msg.time || undefined,
                      },
                    }}
                    onTriggerEvidence={setEvidenceItem}
                  >
                    <article className="p-3.5 bg-white rounded-xl shadow-xs border border-slate-200 space-y-1 cursor-pointer hover:bg-slate-50 transition-all">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-ios-footnote text-[#464EB8]">{msg.sender}</span>
                        <span className="text-ios-caption-2 text-[#64748B] tabular-nums">{formatDisplayTime(msg.time, 'timeOnly')}</span>
                      </div>
                      <p className="text-ios-body text-[#252424] leading-relaxed whitespace-pre-wrap">
                        {msg.text}
                      </p>
                    </article>
                  </StoryEvidenceTarget>
                  </Fragment>
                ))}
              </main>
            </div>
          ) : null
        }
      />

      {evidenceItem && (
        <UniversalEvidenceModal
          isOpen={Boolean(evidenceItem)}
          item={evidenceItem}
          onPinEvidence={(suspect) => onTagSuspect(suspect, 'team-collaboration', evidenceItem.source)}
          onClose={() => setEvidenceItem(null)}
        />
      )}
    </div>
  );
};

export const appDefinition: AppDefinition = {
  dataKeys: ['team-collaboration'],
  appId: 'team-collaboration',
  displayName: BRAND.brandName,
  icon: IoPeople,
  themeGradient: 'from-indigo-600 to-purple-700',
  themeColor: '#464EB8', bottomBarColor: '#F5F5F5',
  isLocked: false,
  component: TeamCollaborationApp,
};

export default TeamCollaborationApp;
