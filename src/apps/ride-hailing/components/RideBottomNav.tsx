import React from 'react';
import {
  IoHome,
  IoHomeOutline,
  IoNotifications,
  IoNotificationsOutline,
  IoPerson,
  IoPersonOutline,
  IoTime,
  IoTimeOutline,
} from 'react-icons/io5';
import type { RideHailingTab } from '../types';

interface RideBottomNavProps {
  activeTab: RideHailingTab;
  onSelectTab: (tab: RideHailingTab) => void;
  unreadCount: number;
}

const NAV_ITEMS: ReadonlyArray<{
  id: RideHailingTab;
  label: string;
  activeIcon: React.ComponentType<{ className?: string }>;
  inactiveIcon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: 'Trang chủ', activeIcon: IoHome, inactiveIcon: IoHomeOutline },
  { id: 'activity', label: 'Hoạt động', activeIcon: IoTime, inactiveIcon: IoTimeOutline },
  { id: 'notifications', label: 'Thông báo', activeIcon: IoNotifications, inactiveIcon: IoNotificationsOutline },
  { id: 'account', label: 'Tài khoản', activeIcon: IoPerson, inactiveIcon: IoPersonOutline },
];

export const RideBottomNav: React.FC<RideBottomNavProps> = ({
  activeTab,
  onSelectTab,
  unreadCount,
}) => (
  <div className="pointer-events-none absolute inset-x-0 bottom-3 z-30 flex justify-center px-4">
    <nav
      aria-label="Điều hướng Grap"
      className="app-bottom-nav grap-floating-nav pointer-events-auto grid w-full max-w-[336px] grid-cols-4 items-center rounded-full px-2"
    >
      {NAV_ITEMS.map((item) => {
        const isActive = activeTab === item.id;
        const Icon = isActive ? item.activeIcon : item.inactiveIcon;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectTab(item.id)}
            aria-label={item.label}
            aria-current={isActive ? 'page' : undefined}
            className={`relative flex min-h-[48px] min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-full px-1 transition-all ${
              isActive
                ? 'grap-nav-pill-active text-[#007A37]'
                : 'text-[#52525B] hover:text-[#111827]'
            }`}
          >
            <div className="relative flex items-center justify-center">
              <Icon aria-hidden="true" className="h-6 w-6" />
              {item.id === 'notifications' && unreadCount > 0 && (
                <span
                  aria-label={`${unreadCount} thông báo mới`}
                  className="absolute -right-1 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#EF4444] ring-2 ring-white"
                />
              )}
            </div>
            <span className="text-ios-caption-2 leading-none truncate max-w-full">
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  </div>
);
