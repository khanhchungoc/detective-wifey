import React from 'react';
import { IoChevronForward, IoSearchOutline } from 'react-icons/io5';
import type { UniversalEvidenceItem } from '../../../features/investigation';
import type { RideServiceShortcut, RideTrip } from '../types';
import { RideActivityCard } from './RideActivityCard';
import { GrapCarIllustration, ServiceTileArtwork, TopMapBackdrop } from './RideIllustrations';

export const OTHER_SERVICES: readonly RideServiceShortcut[] = [
  { id: 'bike', label: 'Xe máy', iconKind: 'bike' },
  { id: 'intercity', label: 'Liên tỉnh', iconKind: 'intercity' },
  { id: 'express', label: 'Giao hàng', iconKind: 'express' },
  { id: 'airport', label: 'Đưa đón sân bay', iconKind: 'airport' },
  { id: 'member', label: 'Hội viên', iconKind: 'member' },
  { id: 'gift', label: 'Thẻ quà tặng', iconKind: 'gift' },
  { id: 'selfdrive', label: 'Thuê xe tự lái', iconKind: 'selfdrive' },
  { id: 'hourly', label: 'Xe theo giờ', iconKind: 'hourly' },
];

interface RideHomeViewProps {
  caseId: string;
  recentTrips: readonly RideTrip[];
  onOpenSearch: () => void;
  onOpenActivity: () => void;
  onOpenTrip: (trip: RideTrip) => void;
  onTriggerEvidence: (item: UniversalEvidenceItem) => void;
  onUnavailableFeature: (featureName: string) => void;
}

export const RideHomeView: React.FC<RideHomeViewProps> = ({
  caseId,
  recentTrips,
  onOpenSearch,
  onOpenActivity,
  onOpenTrip,
  onTriggerEvidence,
  onUnavailableFeature,
}) => {
  const previewTrips = recentTrips.slice(0, 1);

  return (
    <div className="relative flex flex-col min-h-full bg-[#F3F4F6]">
      <TopMapBackdrop />

      <div className="relative z-10 px-4 pt-2.5 pb-28 space-y-4">
        {/* Top Search Pill */}
        <button
          type="button"
          onClick={onOpenSearch}
          className="w-full min-h-[48px] rounded-full bg-white px-4 py-2 shadow-sm border border-slate-200/70 flex items-center gap-3 text-left hover:bg-slate-50 active:scale-[0.99] transition-all"
        >
          <IoSearchOutline aria-hidden="true" className="h-5 w-5 text-[#1F2937] shrink-0" />
          <span className="text-ios-callout text-[#52525B] truncate">
            Bạn muốn đi đâu?
          </span>
        </button>

        {/* Full-Width Primary Mobility Hero Card */}
        <button
          type="button"
          onClick={() => onUnavailableFeature('Đặt xe')}
          className="w-full min-h-[96px] rounded-[20px] bg-gradient-to-br from-white via-white to-[#E6F7EE] p-3.5 border border-slate-200/70 shadow-xs flex items-center justify-between gap-3 text-left hover:brightness-[0.99] active:scale-[0.985] transition-all"
        >
          <div className="min-w-0 flex-1 space-y-1.5">
            <div>
              <h2 className="text-ios-title-3 font-bold text-[#111827] tracking-tight">
                Đặt xe
              </h2>
              <p className="mt-0.5 text-ios-footnote text-[#52525B]">
                GrapCar · GrapBike đưa đón tận nơi
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F7EE] px-3 py-1 text-ios-caption-1 font-semibold text-[#007A37]">
              Đặt chuyến ngay
              <IoChevronForward aria-hidden="true" className="h-3.5 w-3.5" />
            </span>
          </div>

          <div className="shrink-0 pr-1">
            <GrapCarIllustration className="h-16 w-16" />
          </div>
        </button>

        {/* Other Services Section */}
        <section aria-labelledby="grap-other-services" className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <h2 id="grap-other-services" className="text-ios-headline font-bold text-[#111827]">
              Dịch vụ khác
            </h2>
            <button
              type="button"
              onClick={() => onUnavailableFeature('Xem tất cả dịch vụ')}
              className="min-h-[44px] min-w-[44px] px-2 -mr-2 inline-flex items-center justify-end text-ios-footnote font-semibold text-[#52525B] hover:text-[#111827] active:opacity-70 transition-opacity"
            >
              Xem tất cả
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {OTHER_SERVICES.map((service) => (
              <button
                key={service.id}
                type="button"
                onClick={() => onUnavailableFeature(service.label)}
                className="grap-service-tile min-h-[80px] rounded-[16px] px-1.5 py-2 flex flex-col items-center justify-start gap-1 text-center"
              >
                <div className="flex h-9 w-9 items-center justify-center shrink-0">
                  <ServiceTileArtwork kind={service.iconKind} />
                </div>
                <span className="text-ios-caption-1 font-medium text-[#111827] leading-tight line-clamp-2">
                  {service.label}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Recent Trips Preview Section */}
        <section aria-labelledby="grap-recent-trips" className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <h2 id="grap-recent-trips" className="text-ios-headline font-bold text-[#111827]">
              Chuyến đi gần đây
            </h2>
            <button
              type="button"
              onClick={onOpenActivity}
              className="min-h-[44px] min-w-[44px] px-2 -mr-2 inline-flex items-center justify-end gap-0.5 text-ios-footnote font-semibold text-[#007A37] hover:opacity-80 active:opacity-65 transition-opacity"
            >
              <span>Xem lịch sử</span>
              <IoChevronForward aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>

          {previewTrips.length === 0 ? (
            <div className="rounded-[18px] bg-white p-5 border border-slate-200/70 text-center text-ios-subheadline text-[#52525B]">
              Chưa có chuyến đi gần đây.
            </div>
          ) : (
            <div className="space-y-2.5">
              {previewTrips.map((trip) => (
                <RideActivityCard
                  key={trip.id}
                  trip={trip}
                  caseId={caseId}
                  onOpenTrip={onOpenTrip}
                  onRebook={() => onUnavailableFeature('Đặt lại chuyến')}
                  onTriggerEvidence={onTriggerEvidence}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
