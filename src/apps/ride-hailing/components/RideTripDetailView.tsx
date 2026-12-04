import React, { useState } from 'react';
import { IoChevronDown, IoChevronUp } from 'react-icons/io5';
import { StoryEvidenceTarget, type UniversalEvidenceItem } from '../../../features/investigation';
import { buildTripEvidenceItem } from '../data';
import type { RideTrip } from '../types';
import { RideCauGiayMap } from './RideCauGiayMap';
import { VehicleBadgeArtwork } from './RideIllustrations';

interface RideTripDetailViewProps {
  trip: RideTrip;
  caseId: string;
  onBack: () => void;
  onRebook: (trip: RideTrip) => void;
  onTriggerEvidence: (item: UniversalEvidenceItem) => void;
}

export const RideTripDetailView: React.FC<RideTripDetailViewProps> = ({
  trip,
  caseId,
  onBack,
  onRebook,
  onTriggerEvidence,
}) => {
  const [sheetExpanded, setSheetExpanded] = useState(false);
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
    <div className="relative flex h-full min-h-0 w-full flex-col overflow-hidden bg-[#ECEFE9]">
      {/* Top Interactive Cau Giay Route Map */}
      <div className="relative min-h-[210px] flex-1">
        <RideCauGiayMap
          trip={trip}
          caseId={caseId}
          onBack={onBack}
          onTriggerEvidence={onTriggerEvidence}
        />
      </div>

      {/* Bottom Docked Trip Receipt Sheet (matching Ref Image lower card) */}
      <section
        aria-label={title}
        className={`relative z-20 flex flex-col rounded-t-[24px] bg-white border-t border-slate-200/80 shadow-[0_-10px_28px_rgba(15,23,42,0.14)] transition-[max-height] duration-300 ease-out ${
          sheetExpanded ? 'max-h-[72%]' : 'max-h-[46%]'
        }`}
      >
        {/* Sheet Header Grabber & Expand Toggle */}
        <div className="shrink-0 px-4 pt-2 pb-1">
          <button
            type="button"
            onClick={() => setSheetExpanded((prev) => !prev)}
            aria-expanded={sheetExpanded}
            aria-label={sheetExpanded ? 'Thu gọn chi tiết chuyến đi' : 'Mở rộng chi tiết chuyến đi'}
            className="flex w-full min-h-[44px] flex-col items-center justify-center gap-1.5 rounded-xl hover:bg-slate-50 active:bg-slate-100 transition-colors"
          >
            <span aria-hidden="true" className="h-[5px] w-10 rounded-full bg-slate-300" />
            <div className="flex w-full items-center justify-between gap-2 px-0.5">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-ios-caption-2 font-semibold ${
                    isCancelled
                      ? 'bg-slate-200/80 text-[#52525B]'
                      : 'bg-[#E6F7EE] text-[#007A37]'
                  }`}
                >
                  {isCancelled ? 'Đã hủy' : 'Đã hoàn thành'}
                </span>
                <span className="text-ios-footnote font-semibold text-[#111827] truncate">
                  {title}
                </span>
              </div>
              <span className="flex items-center gap-1 text-ios-caption-1 font-semibold text-[#007A37] shrink-0">
                <span>{sheetExpanded ? 'Thu gọn' : 'Chi tiết'}</span>
                {sheetExpanded ? (
                  <IoChevronDown aria-hidden="true" className="h-4 w-4" />
                ) : (
                  <IoChevronUp aria-hidden="true" className="h-4 w-4" />
                )}
              </span>
            </div>
          </button>
        </div>

        {/* Scrollable Trip Route & Receipt Content */}
        <div
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 space-y-3"
          style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom, 0px))' }}
        >
          <StoryEvidenceTarget
            item={buildTripEvidenceItem(trip, caseId)}
            onTriggerEvidence={onTriggerEvidence}
          >
            <div className="space-y-3">
              {/* Summary Banner */}
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    aria-hidden="true"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#E6F7EE]"
                  >
                    <VehicleBadgeArtwork kind={trip.serviceKind} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-ios-subheadline font-semibold text-[#111827] truncate">
                      {trip.serviceLabel}
                    </p>
                    <p className="text-ios-caption-1 text-[#52525B] grap-tabular truncate">
                      {trip.route.durationText} · {trip.route.distanceText} · {trip.displayTime}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 text-ios-headline font-bold text-[#007A37] grap-tabular">
                  {trip.cost}
                </span>
              </div>

              {/* Route Stops & Street Trail */}
              <div className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-ios-caption-1 font-semibold uppercase tracking-wide text-[#52525B]">
                    Tuyến đường di chuyển
                  </h2>
                  <span className="text-ios-caption-2 font-medium text-[#52525B] grap-tabular">
                    {trip.dateLabel}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {trip.route.stops.map((stop, index) => {
                    const isLast = index === trip.route.stops.length - 1;
                    const primaryText =
                      stop.kind === 'pickup'
                        ? trip.pickup
                        : stop.kind === 'dropoff'
                          ? trip.dropoff
                          : stop.label;
                    const roleText =
                      stop.kind === 'pickup'
                        ? 'Điểm đón'
                        : stop.kind === 'waypoint'
                          ? 'Điểm dừng'
                          : 'Điểm đến';
                    return (
                      <div key={`${stop.nodeId}-${stop.order}`} className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white text-ios-caption-2 font-bold ${
                            stop.kind === 'pickup'
                              ? 'bg-[#00B14F]'
                              : stop.kind === 'waypoint'
                                ? 'bg-[#F59E0B]'
                                : 'bg-[#EF4444]'
                          }`}
                        >
                          {stop.order}
                        </span>
                        <div className={`min-w-0 flex-1 ${!isLast ? 'pb-1.5 border-b border-dashed border-slate-200' : ''}`}>
                          <p className="text-ios-caption-2 text-[#52525B]">{roleText}</p>
                          <p className="text-ios-subheadline font-medium text-[#111827] break-words">
                            {primaryText}
                          </p>
                          <p className="text-ios-caption-1 text-[#52525B] break-words">
                            {stop.address}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {trip.route.streetSummary && (
                  <div className="rounded-xl bg-[#F3F4F6] px-3 py-2">
                    <p className="text-ios-caption-2 font-semibold text-[#52525B]">
                      Lộ trình qua các tuyến phố
                    </p>
                    <p className="mt-0.5 text-ios-footnote font-medium text-[#111827] leading-snug">
                      {trip.route.streetSummary}
                    </p>
                  </div>
                )}
              </div>

              {/* Receipt Metadata */}
              <dl className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white px-3.5">
                {rows
                  .filter(([, value]) => Boolean(value))
                  .map(([label, value]) => (
                    <div key={label} className="flex items-start justify-between gap-4 py-2.5">
                      <dt className="text-ios-footnote text-[#52525B] shrink-0">{label}</dt>
                      <dd className="text-ios-footnote font-semibold text-[#111827] text-right grap-tabular break-words">
                        {value}
                      </dd>
                    </div>
                  ))}
              </dl>

              {/* Optional Driver / Route Evidence Notes */}
              {trip.driverNote && (
                <div className="rounded-2xl border border-emerald-200/80 bg-[#E6F7EE]/60 p-3 space-y-1">
                  <p className="text-ios-caption-1 font-semibold text-[#007A37]">Ghi chú cho tài xế</p>
                  <p className="text-ios-subheadline text-[#111827] leading-relaxed">
                    &ldquo;{trip.driverNote}&rdquo;
                  </p>
                </div>
              )}

              {trip.routeEvidenceNote && (
                <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-3 space-y-1">
                  <p className="text-ios-caption-1 font-semibold text-amber-800">Ghi nhận lộ trình</p>
                  <p className="text-ios-subheadline text-[#111827] leading-relaxed">
                    {trip.routeEvidenceNote}
                  </p>
                </div>
              )}
            </div>
          </StoryEvidenceTarget>

          <button
            type="button"
            onClick={() => onRebook(trip)}
            className="w-full min-h-[48px] rounded-2xl bg-[#1F2937] text-white text-ios-subheadline font-semibold hover:bg-[#111827] active:scale-[0.98] transition-all"
          >
            Đặt lại chuyến này
          </button>
        </div>
      </section>
    </div>
  );
};
