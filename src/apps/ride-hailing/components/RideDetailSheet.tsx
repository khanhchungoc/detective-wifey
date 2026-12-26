import React from 'react';
import { BottomSheet } from '../../../shared/ui/BottomSheet';
import { StoryEvidenceTarget, type UniversalEvidenceItem } from '../../../features/investigation';
import { buildTripEvidenceItem } from '../data';
import type { RideTrip } from '../types';
import { VehicleBadgeArtwork } from './RideIllustrations';

interface RideDetailSheetProps {
  trip: RideTrip;
  caseId: string;
  evidenceOpen: boolean;
  onClose: () => void;
  onRebook: (trip: RideTrip) => void;
  onTriggerEvidence: (item: UniversalEvidenceItem) => void;
}

export const RideDetailSheet: React.FC<RideDetailSheetProps> = ({
  trip,
  caseId,
  evidenceOpen,
  onClose,
  onRebook,
  onTriggerEvidence,
}) => {
  const isCancelled = trip.status === 'cancelled';
  const title = trip.serviceKind === 'express' ? 'Chi tiết đơn giao hàng' : 'Chi tiết chuyến đi';

  const rows: ReadonlyArray<[string, string | undefined]> = [
    ['Thời gian', trip.time || trip.displayTime],
    ['Dịch vụ', trip.serviceLabel],
    ['Tài xế / Chi tiết', trip.driver],
    ['Biển số xe', trip.vehiclePlate],
    ['Quãng đường & Thời gian', `${trip.route.distanceText} · ${trip.route.durationText}`],
    ['Thanh toán', trip.paymentMethod],
    ['Người nhận', trip.recipientName],
    ['Kiện hàng', trip.packageDescription],
  ];

  return (
    <BottomSheet title={title} onClose={onClose} suspended={evidenceOpen}>
      <StoryEvidenceTarget
        item={buildTripEvidenceItem(trip, caseId)}
        onTriggerEvidence={onTriggerEvidence}
      >
        <div className="space-y-4 pb-2">
          {/* Summary Banner */}
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5">
            <div className="flex items-center gap-3 min-w-0">
              <div
                aria-hidden="true"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E6F7EE]"
              >
                <VehicleBadgeArtwork kind={trip.serviceKind} />
              </div>
              <div className="min-w-0">
                <span
                  className={`inline-block rounded-full px-2.5 py-0.5 text-ios-caption-2 font-semibold ${
                    isCancelled
                      ? 'bg-slate-200/80 text-[#52525B]'
                      : 'bg-[#E6F7EE] text-[#007A37]'
                  }`}
                >
                  {isCancelled ? 'Đã hủy' : 'Đã hoàn thành'}
                </span>
                <p className="mt-1 text-ios-subheadline font-semibold text-[#111827] truncate">
                  {trip.serviceLabel}
                </p>
              </div>
            </div>
            <span className="shrink-0 text-ios-title-3 font-bold text-[#007A37] grap-tabular">
              {trip.cost}
            </span>
          </div>

          {/* Route Block */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
            <h3 className="text-ios-caption-1 font-semibold uppercase tracking-wide text-[#52525B]">
              Lộ trình
            </h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="mt-1.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 border-[#10B981] bg-white"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-ios-caption-1 text-[#52525B]">Điểm đón</p>
                  <p className="text-ios-subheadline font-medium text-[#111827] break-words">
                    {trip.pickup}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="mt-1.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border-2 border-[#EF4444] bg-white"
                >
                  <span className="h-1.5 w-1.5 rounded-[1px] bg-[#EF4444]" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-ios-caption-1 text-[#52525B]">Điểm đến</p>
                  <p className="text-ios-subheadline font-medium text-[#111827] break-words">
                    {trip.dropoff}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Receipt Metadata */}
          <dl className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white px-4">
            {rows
              .filter(([, value]) => Boolean(value))
              .map(([label, value]) => (
                <div key={label} className="flex items-start justify-between gap-4 py-3">
                  <dt className="text-ios-footnote text-[#52525B] shrink-0">{label}</dt>
                  <dd className="text-ios-footnote font-semibold text-[#111827] text-right grap-tabular break-words">
                    {value}
                  </dd>
                </div>
              ))}
          </dl>

          {/* Optional Driver Note */}
          {trip.driverNote && (
            <div className="rounded-2xl border border-emerald-200/80 bg-[#E6F7EE]/60 p-3.5 space-y-1">
              <p className="text-ios-caption-1 font-semibold text-[#007A37]">Ghi chú cho tài xế</p>
              <p className="text-ios-subheadline text-[#111827] leading-relaxed">
                &ldquo;{trip.driverNote}&rdquo;
              </p>
            </div>
          )}
        </div>
      </StoryEvidenceTarget>

      <div className="pt-2">
        <button
          type="button"
          onClick={() => onRebook(trip)}
          className="w-full min-h-[48px] rounded-2xl bg-[#1F2937] text-white text-ios-subheadline font-semibold hover:bg-[#111827] active:scale-[0.98] transition-all"
        >
          Đặt lại chuyến này
        </button>
      </div>
    </BottomSheet>
  );
};
