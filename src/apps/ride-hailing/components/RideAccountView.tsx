import React from 'react';
import {
  IoBookmarkOutline,
  IoChevronForward,
  IoHelpCircleOutline,
  IoSettingsOutline,
  IoShieldCheckmarkOutline,
  IoWalletOutline,
} from 'react-icons/io5';
import type { HusbandMaster } from '../../../shared/contracts/case-schema';

interface RideAccountViewProps {
  husband: HusbandMaster;
  tripCount: number;
  onUnavailableFeature: (featureName: string) => void;
}

const ACCOUNT_ITEMS: ReadonlyArray<{
  id: string;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'saved-places',
    label: 'Địa điểm đã lưu',
    subtitle: 'Nhà, Công ty & điểm thường đi',
    icon: IoBookmarkOutline,
  },
  {
    id: 'payments',
    label: 'Phương thức thanh toán',
    subtitle: 'Ví GrapPay · Số dư khả dụng',
    icon: IoWalletOutline,
  },
  {
    id: 'safety',
    label: 'Trung tâm an toàn',
    subtitle: 'Chia sẻ lộ trình & liên hệ khẩn cấp',
    icon: IoShieldCheckmarkOutline,
  },
  {
    id: 'support',
    label: 'Trợ giúp',
    subtitle: 'Câu hỏi thường gặp & hỗ trợ chuyến đi',
    icon: IoHelpCircleOutline,
  },
  {
    id: 'settings',
    label: 'Cài đặt tài khoản',
    subtitle: 'Bảo mật, thông báo và quyền riêng tư',
    icon: IoSettingsOutline,
  },
];

export const RideAccountView: React.FC<RideAccountViewProps> = ({
  husband,
  tripCount,
  onUnavailableFeature,
}) => (
  <div className="flex flex-col min-h-full bg-[#F3F4F6]">
    <header className="sticky top-0 z-20 bg-[#F3F4F6]/95 backdrop-blur-md px-4 pt-2 pb-3">
      <h1 className="text-ios-title-1 font-bold tracking-tight text-[#111827]">
        Tài khoản
      </h1>
    </header>

    <div className="flex-1 px-4 pb-28 space-y-4">
      {/* User Identity Card */}
      <section className="rounded-[20px] bg-white p-4 border border-slate-200/70 shadow-xs flex items-center gap-3.5">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#007A37] text-ios-headline font-bold text-white">
          {husband.initials}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-ios-headline font-bold text-[#111827] truncate">
            {husband.fullName}
          </h2>
          <p className="text-ios-footnote text-[#52525B] grap-tabular">
            {husband.phone || 'Thành viên Grap'}
          </p>
          <p className="mt-1 inline-flex items-center rounded-full bg-[#E6F7EE] px-2.5 py-0.5 text-ios-caption-2 font-semibold text-[#007A37] grap-tabular">
            {tripCount} chuyến đã ghi nhận
          </p>
        </div>
      </section>

      {/* Account Utility Rows */}
      <section
        aria-label="Tiện ích tài khoản"
        className="divide-y divide-slate-100 rounded-[20px] bg-white border border-slate-200/70 shadow-xs overflow-hidden"
      >
        {ACCOUNT_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onUnavailableFeature(item.label)}
              className="w-full min-h-[56px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 active:bg-slate-100 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E6F7EE] text-[#007A37]">
                  <Icon aria-hidden="true" className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-ios-subheadline font-semibold text-[#111827] truncate">
                    {item.label}
                  </p>
                  <p className="text-ios-caption-1 text-[#52525B] truncate">
                    {item.subtitle}
                  </p>
                </div>
              </div>
              <IoChevronForward aria-hidden="true" className="h-4 w-4 text-[#52525B] shrink-0" />
            </button>
          );
        })}
      </section>
    </div>
  </div>
);
