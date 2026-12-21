---
type: App Design Specification
app_id: grap
app_name: Grap
real_world_parody: Grab / Be / GreenSM
status: approved
description: "Branding, UI/UX visual design system, color tokens, typography, and layout architecture for the Grap ride-hailing app."
tags: [app-design, grap, transportation, ui-ux, design-system, branding]
timestamp: "2026-12-02T16:10:00+07:00"
---

# Grap - App Design & UI/UX Specification

---

## 1. Brand Identity & Parody Theme

| Attribute | Specification |
|---|---|
| **App Name** | **Grap** (Parody of *Grab* and *Be*) |
| **Slogan / Tagline** | *"Đưa đón tận tình - Lộ trình giấu kín"* |
| **Real-World Parody** | Grab / Be / GreenSM (Mobility-only streamlined interface) |
| **Trademark Defense** | Uses a distinct forest mint green (`#179B46` / `#00B14F`) and accessible deep green (`#007A37`) combined with deep charcoal slate (`#1F2937`). Features a custom white double-line `Grap` ribbon wordmark icon (`ride-hailing-icon.svg`). |
| **Visual Persona** | Streamlined real-time mobility & express delivery interface. Omits food delivery (`Đặt đồ ăn`), promo banners, destination suggestions, and reward trophy clutter. |

---

## 2. Visual Design System & Color Tokens

```
┌────────────────────────────────────────────────────────┐
│                    GRAP COLOR PALETTE                  │
├────────────────────────────────────────────────────────┤
│ Primary Brand:        Forest Mint Green #00B14F        │
│ Accessible Brand Text:Deep Forest Green #007A37 (≥4.5:1)│
│ Mint Soft Surface:    Soft Mint Wash    #E6F7EE        │
│ Dark Accent:          Slate Charcoal    #1F2937        │
│ Card Surface:         Pure White        #FFFFFF        │
│ Background Canvas:    Light Platinum    #F3F4F6        │
│ Route Origin Pin:     Leaf Green        #10B981        │
│ Route Dest Pin:       Crimson Red       #EF4444        │
│ Text Primary:         Slate Charcoal    #111827        │
│ Text Secondary:       Accessible Slate  #52525B (≥4.5:1)│
└────────────────────────────────────────────────────────┘
```

* **Typography (Universal `text-ios-*` Tokens)**:
  * Screen Large Title (`Hoạt động`, `Thông báo`, `Tài khoản`): `text-ios-title-1` (`28px` Bold, `#111827`).
  * Hero & Section Headings: `text-ios-title-3` / `text-ios-headline` (`20px`/`17px` Bold, `#111827`).
  * Address & Route: `text-ios-subheadline` (`15px` Medium, `#111827`).
  * Timestamps & Metadata: `text-ios-footnote` (`13px` Regular, `tabular-nums`, `#52525B`).
  * Fares: `text-ios-callout` (`16px` Bold, `tabular-nums`, `#111827` on cards / `#007A37` in detail sheet).
* **Ergonomics & Touch Targets**:
  * All navigation pills, filter chips, `Đặt lại` buttons, search controls, and service grid tiles meet `>= 44x44px`.
  * Scrollable views include `pb-28` bottom clearance for the floating bottom navigation capsule and persistent OS HUDs.

---

## 3. UI Layout Architecture (4-Tab Floating Navigation)

### 3.1. Home Screen (`RideHomeView` - `Trang chủ`)
* **Top Map & Search Pill**: Subtle stylized vector city street backdrop fading into `#F3F4F6`, paired with floating pill search entry (`Bạn muốn đi đâu?`) that routes into `Hoạt động` search.
* **Primary Hero Card (`Đặt xe`)**: Full-width white-to-mint card (`GrapCar · GrapBike đưa đón tận nơi`) with custom `GrapCarIllustration` SVG. Tapping triggers an unavailable-feature toast (`"Đặt xe: Tính năng chưa có sẵn."`).
* **Other Services Grid (`Dịch vụ khác` + `Xem tất cả`)**: 4-column x 2-row grid (`Xe máy`, `Liên tỉnh`, `Giao hàng`, `Đưa đón sân bay`, `Hội viên`, `Thẻ quà tặng`, `Thuê xe tự lái`, `Xe theo giờ`). Tapping any service tile or `Xem tất cả` triggers an in-app animated toast: `"<Tên dịch vụ>: Tính năng chưa có sẵn."`.
* **Recent Trips Preview (`Chuyến đi gần đây`)**: Displays up to 2 recent trip cards with `Xem lịch sử` shortcut to `Hoạt động`.

### 3.2. Activity Feed Screen (`RideActivityView` - `Hoạt động`)
* **Header & Search**: `Hoạt động` title + search toggle icon opening an accent-insensitive filter input.
* **Category Filter Pills**: `Tất cả`, `Di chuyển`, `Giao hàng`, `Đã hủy` (no `Đồ ăn`).
* **Date-Grouped Activity Cards (`RideActivityCard`)**:
  * Service & time label (`GrapBike - 08:20`, `GrapExpress - 11:45`) + `Hoàn thành` / `Đã hủy` status pill.
  * Origin green ring + Destination red square pin + right-side circular mint vehicle badge.
  * Bottom row: tabular fare + outlined `Đặt lại` button (triggers unavailable toast).
  * Entire card wrapped in `StoryEvidenceTarget` (`380ms` hold or `Enter`/`Space` on keyboard focus) without static pin buttons or hint text.

### 3.3. Interactive Cau Giay Route Map & Trip Detail (`RideTripDetailView` + `RideCauGiayMap`)
* Pushed via `SlideStackView` (`src/shared/ui/SlideStackView.tsx`) when tapping any trip card in `Trang chủ`, `Hoạt động`, or `Thông báo`, supporting edge swipe-back (`<= 28px`) and a `44x44px` circular Back button.
* **Simulated Hanoi - Cau Giay Map (`RideCauGiayMap`)**:
  * Stylized Google Maps / Grab light vector cartography (`#ECEFE9` landmass, `#CDE9D2` parks such as Công viên Cầu Giấy & Nghĩa Đô, `#B5DCF6` Sông Tô Lịch, `#F5E7CE` ring highways Phạm Hùng / Hoàng Quốc Việt / Trần Duy Hưng / Đường Láng, and `#FFFFFF` inner avenues Duy Tân, Trần Thái Tông, Trung Kính, Vũ Phạm Hàm, Dương Đình Nghệ, Nguyễn Khang, Xuân Thủy).
  * Graph pathfinding (`solveTripRoute` via Dijkstra on `CAU_GIAY_NODES`/`CAU_GIAY_EDGES`) draws `#1A73E8` primary route polylines (and `#7BB3FA` driver-approach legs when `approachNodeId` is present, or dashed slate for cancelled trips) with floating `X phút · Y.Y km` callout pills and numbered pins (`1` green pickup `#00B14F`, `2` amber waypoint or crimson dropoff `#EF4444`) with constant-scale white callouts.
  * Smooth GPU-composited pan, wheel/pinch zoom, double-tap zoom, and `+` / `-` / recenter (`44x44px`) controls.
  * Route ETA pill and stop callout pins wrap `StoryEvidenceTarget` (`380ms` long-press) for Level 2 route forensic clues.
* **Docked Trip Receipt Panel (`RideTripDetailView` / `RideDetailSheet`)**:
  * Rounded white lower sheet (`rounded-t-[24px]`) with compact/expanded height toggle (`46%` / `72%`), summary banner, street-trail route stops, receipt metadata `<dl>`, optional driver/route notes wrapped in `StoryEvidenceTarget`, and `Đặt lại chuyến này` action button.

### 3.4. Notifications, Account & Floating Bottom Navigation
* **Floating Frosted Pill Bar (`RideBottomNav`)**: 4 centered tabs (`Trang chủ`, `Hoạt động`, `Thông báo`, `Tài khoản`) with `.grap-floating-nav` translucent backdrop and active mint halo. No corner reward/trophy button.
* **Notifications (`RideNotificationsView`)**: Case-supplied or trip-derived updates linking to trip receipts.
* **Account (`RideAccountView`)**: Dynamic `caseData.husband` identity card and account utility rows triggering unavailable-feature toasts.
* **Empty State**: Centered `IoCarOutline` vector illustration with `"Chưa có hoạt động nào trong danh mục này"`.
