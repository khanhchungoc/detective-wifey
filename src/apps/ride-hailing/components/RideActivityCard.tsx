import React from 'react';
import { StoryEvidenceTarget, type UniversalEvidenceItem } from '../../../features/investigation';
import { buildTripEvidenceItem } from '../data';
import type { RideTrip } from '../types';
import { VehicleBadgeArtwork } from './RideIllustrations';

interface RideActivityCardProps {
  trip: RideTrip;
  caseId: string;
  onOpenTrip: (trip: RideTrip) => void;
  onRebook: (trip: RideTrip) => void;
  onTriggerEvidence: (item: UniversalEvidenceItem) => void;
}

export const RideActivityCard: React.FC<RideActivityCardProps> = ({
  trip,
  caseId,
  onOpenTrip,
  onRebook,
  onTriggerEvidence,
}) => {
  const isCancelled = trip.status === 'cancelled';

  return (
    <StoryEvidenceTarget
      item={buildTripEvidenceItem(trip, caseId)}
      onTriggerEvidence={onTriggerEvidence}
    >
      <div
        role="button"
        tabIndex={0}
        onClick={() => onOpenTrip(trip)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onOpenTrip(trip);
          }
        }}
        className="w-full rounded-[18px] bg-white p-3.5 border border-slate-200/70 shadow-xs hover:bg-slate-50/70 active:scale-[0.985] transition-transform cursor-pointer space-y-2.5 text-left"
      >
        {/* Top Row: Service & Time + Status Pill */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-ios-footnote text-[#52525B] grap-tabular truncate">
            {trip.serviceLabel} - {trip.displayTime}
          </span>
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-ios-caption-2 font-semibold ${
              isCancelled
                ? 'bg-slate-100 text-[#52525B]'
                : 'bg-[#E6F7EE] text-[#007A37]'
            }`}
          >
            {isCancelled ? 'Đã hủy' : 'Hoàn thành'}
          </span>
        </div>

        {/* Middle Row: Origin / Destination Pins + Vehicle Thumbnail */}
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className="mt-1.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border-2 border-[#10B981] bg-white"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
              </span>
              <span className="text-ios-subheadline font-medium text-[#111827] leading-snug line-clamp-2">
                {trip.pickup}
              </span>
            </div>

            <div className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className="mt-1.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[4px] border-2 border-[#EF4444] bg-white"
              >
                <span className="h-1.5 w-1.5 rounded-[1px] bg-[#EF4444]" />
              </span>
              <span className="text-ios-subheadline font-medium text-[#111827] leading-snug line-clamp-2">
                {trip.dropoff}
              </span>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E6F7EE]"
          >
            <VehicleBadgeArtwork kind={trip.serviceKind} />
          </div>
        </div>

        {/* Bottom Row: Fare + Outlined Rebook Button */}
        <div className="flex items-center justify-between pt-1">
          <span className="text-ios-callout font-bold text-[#111827] grap-tabular">
            {trip.cost}
          </span>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onRebook(trip);
            }}
            onPointerDown={(event) => event.stopPropagation()}
            className="min-h-[44px] min-w-[44px] px-4 rounded-xl border border-slate-200 bg-white text-ios-footnote font-semibold text-[#1F2937] hover:bg-slate-50 active:scale-[0.97] transition-all"
          >
            Đặt lại
          </button>
        </div>
      </div>
    </StoryEvidenceTarget>
  );
};
