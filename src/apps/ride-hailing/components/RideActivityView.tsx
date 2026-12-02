import React, { useEffect, useMemo, useRef } from 'react';
import { IoCarOutline, IoClose, IoSearchOutline } from 'react-icons/io5';
import type { UniversalEvidenceItem } from '../../../features/investigation';
import { filterTrips, groupTripsByDate } from '../data';
import type { ActivityFilter, RideTrip } from '../types';
import { RideActivityCard } from './RideActivityCard';

const ACTIVITY_FILTERS: ReadonlyArray<{ id: ActivityFilter; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'ride', label: 'Di chuyển' },
  { id: 'express', label: 'Giao hàng' },
  { id: 'cancelled', label: 'Đã hủy' },
];

interface RideActivityViewProps {
  caseId: string;
  trips: readonly RideTrip[];
  filter: ActivityFilter;
  searchOpen: boolean;
  searchQuery: string;
  onFilterChange: (filter: ActivityFilter) => void;
  onToggleSearch: () => void;
  onSearchQueryChange: (query: string) => void;
  onOpenTrip: (trip: RideTrip) => void;
  onTriggerEvidence: (item: UniversalEvidenceItem) => void;
  onUnavailableFeature: (featureName: string) => void;
}

export const RideActivityView: React.FC<RideActivityViewProps> = ({
  caseId,
  trips,
  filter,
  searchOpen,
  searchQuery,
  onFilterChange,
  onToggleSearch,
  onSearchQueryChange,
  onOpenTrip,
  onTriggerEvidence,
  onUnavailableFeature,
}) => {
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus({ preventScroll: true });
    }
  }, [searchOpen]);

  const visibleTrips = useMemo(
    () => filterTrips(trips, filter, searchQuery),
    [trips, filter, searchQuery],
  );

  const groupedTrips = useMemo(
    () => groupTripsByDate(visibleTrips),
    [visibleTrips],
  );

  return (
    <div className="flex flex-col min-h-full bg-[#F3F4F6]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-20 bg-[#F3F4F6]/95 backdrop-blur-md px-4 pt-2 pb-2 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-ios-title-1 font-bold tracking-tight text-[#111827]">
            Hoạt động
          </h1>
          <button
            type="button"
            onClick={onToggleSearch}
            aria-label={searchOpen ? 'Đóng tìm kiếm hoạt động' : 'Tìm kiếm hoạt động'}
            aria-expanded={searchOpen}
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-full text-[#111827] hover:bg-black/5 active:scale-95 transition-all"
          >
            {searchOpen ? (
              <IoClose aria-hidden="true" className="h-6 w-6" />
            ) : (
              <IoSearchOutline aria-hidden="true" className="h-6 w-6" />
            )}
          </button>
        </div>

        {/* Collapsible Search Input */}
        {searchOpen && (
          <div className="flex items-center gap-2 rounded-2xl bg-white px-3.5 min-h-[46px] border border-slate-200 shadow-xs">
            <IoSearchOutline aria-hidden="true" className="h-5 w-5 text-[#52525B] shrink-0" />
            <label htmlFor="grap-activity-search" className="sr-only">
              Tìm kiếm chuyến đi hoặc địa điểm
            </label>
            <input
              ref={searchInputRef}
              id="grap-activity-search"
              type="search"
              value={searchQuery}
              onChange={(event) => onSearchQueryChange(event.target.value)}
              placeholder="Tìm địa điểm, món giao hoặc giờ đi..."
              className="flex-1 min-w-0 bg-transparent text-ios-callout text-[#111827] placeholder:text-[#52525B] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchQueryChange('')}
                aria-label="Xóa từ khóa"
                className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-full text-[#52525B] hover:text-[#111827]"
              >
                <IoClose aria-hidden="true" className="h-4 w-4" />
              </button>
            )}
          </div>
        )}

        {/* Category Filter Pills (Food removed) */}
        <div
          role="group"
          aria-label="Lọc loại hoạt động"
          className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none"
        >
          {ACTIVITY_FILTERS.map((item) => {
            const isActive = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => onFilterChange(item.id)}
                className={`min-h-[44px] shrink-0 rounded-full px-4 text-ios-footnote font-semibold whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-[#1F2937] text-white shadow-xs'
                    : 'bg-white text-[#1F2937] border border-slate-200/80 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Chronological Grouped Activity Cards */}
      <div className="flex-1 px-4 pt-1 pb-28 space-y-4">
        {groupedTrips.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[20px] bg-white px-6 py-12 text-center border border-slate-200/70 space-y-2.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E6F7EE] text-[#007A37]">
              <IoCarOutline aria-hidden="true" className="h-6 w-6" />
            </div>
            <p className="text-ios-subheadline font-medium text-[#52525B]">
              {searchQuery.trim()
                ? 'Không tìm thấy chuyến đi phù hợp.'
                : 'Chưa có hoạt động nào trong danh mục này'}
            </p>
          </div>
        ) : (
          groupedTrips.map((group) => (
            <section key={group.key} className="space-y-2.5">
              <h2 className="px-0.5 text-ios-footnote font-medium text-[#52525B]">
                {group.label}
              </h2>
              <div className="space-y-3">
                {group.trips.map((trip) => (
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
            </section>
          ))
        )}
      </div>
    </div>
  );
};
