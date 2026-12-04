import React from 'react';
import { IoChevronForward, IoNotificationsOutline } from 'react-icons/io5';
import { StoryEvidenceTarget, type UniversalEvidenceItem } from '../../../features/investigation';
import type { RideNotification, RideTrip } from '../types';
import { VehicleBadgeArtwork } from './RideIllustrations';

interface RideNotificationsViewProps {
  caseId: string;
  notifications: readonly RideNotification[];
  trips: readonly RideTrip[];
  onOpenTrip: (trip: RideTrip) => void;
  onTriggerEvidence: (item: UniversalEvidenceItem) => void;
}

export const RideNotificationsView: React.FC<RideNotificationsViewProps> = ({
  caseId,
  notifications,
  trips,
  onOpenTrip,
  onTriggerEvidence,
}) => (
  <div className="flex flex-col min-h-full bg-[#F3F4F6]">
    <header className="sticky top-0 z-20 bg-[#F3F4F6]/95 backdrop-blur-md px-4 pt-2 pb-3">
      <h1 className="text-ios-title-1 font-bold tracking-tight text-[#111827]">
        Thông báo
      </h1>
    </header>

    <div className="flex-1 px-4 pb-28 space-y-2.5">
      {notifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[20px] bg-white px-6 py-12 text-center border border-slate-200/70 space-y-2.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E6F7EE] text-[#007A37]">
            <IoNotificationsOutline aria-hidden="true" className="h-6 w-6" />
          </div>
          <p className="text-ios-subheadline font-medium text-[#52525B]">
            Chưa có thông báo mới.
          </p>
        </div>
      ) : (
        notifications.map((item) => {
          const linkedTrip = item.tripId ? trips.find((t) => t.id === item.tripId) : undefined;
          const rowContent = (
            <button
              type="button"
              onClick={() => {
                if (linkedTrip) onOpenTrip(linkedTrip);
              }}
              className="w-full min-h-[72px] rounded-[18px] bg-white p-3.5 border border-slate-200/70 shadow-xs flex items-start gap-3 text-left hover:bg-slate-50 active:scale-[0.985] transition-all"
            >
              <div
                aria-hidden="true"
                className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#E6F7EE] text-[#007A37]"
              >
                {linkedTrip ? (
                  <VehicleBadgeArtwork kind={linkedTrip.serviceKind} />
                ) : (
                  <IoNotificationsOutline className="h-5 w-5" />
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-ios-subheadline font-semibold text-[#111827] leading-snug">
                    {item.title}
                  </p>
                  {linkedTrip && (
                    <IoChevronForward aria-hidden="true" className="h-4 w-4 text-[#52525B] shrink-0 mt-0.5" />
                  )}
                </div>
                <p className="text-ios-footnote text-[#52525B] line-clamp-2">
                  {item.body}
                </p>
                {item.time && (
                  <p className="text-ios-caption-1 text-[#52525B] grap-tabular">
                    {item.time}
                  </p>
                )}
              </div>
            </button>
          );

          if (item.clueRefId || item.suspectName) {
            return (
              <StoryEvidenceTarget
                key={item.id}
                item={{
                  title: item.title,
                  subtitle: item.time,
                  snippet: item.body,
                  suspectToTag: item.suspectName || item.title,
                  kind: 'notification',
                  rawTimestamp: item.time,
                  source: {
                    caseId,
                    recordId: item.id,
                    clueRefId: item.clueRefId,
                    title: item.title,
                    subtitle: item.time,
                    snippet: item.body,
                    kind: 'notification',
                    rawTimestamp: item.time,
                  },
                }}
                onTriggerEvidence={onTriggerEvidence}
              >
                {rowContent}
              </StoryEvidenceTarget>
            );
          }

          return <div key={item.id}>{rowContent}</div>;
        })
      )}
    </div>
  </div>
);
