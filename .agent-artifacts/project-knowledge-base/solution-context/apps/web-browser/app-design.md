---
type: App Design Specification
app_id: safali
app_name: Safali
real_world_parody: Apple Safari (iOS 27 Liquid Glass)
status: approved
description: "Branding, Phone OS Liquid Glass design system tokens, Safari-parody SVG icon, iOS 27 Start Page, typeahead bar, and popup menu layouts for Safali."
tags: [app-design, safali, browser, safari-parody, liquid-glass, ui-ux, design-system, branding]
timestamp: "2026-11-29T03:55:00+07:00"
---

# Safali - App Design & UI/UX Specification

---

## 1. Brand Identity & Parody Theme

| Attribute | Specification |
|---|---|
| **App Name** | **Safali** (Parody of iOS *Apple Safari*) |
| **Slogan / Tagline** | *"Lướt web không dấu vết - Trừ khi vợ kiểm tra"* |
| **Real-World Parody** | iOS 27 Liquid Glass Safari |
| **Trademark Defense** | Built directly on the Phone OS `--sys-*` / `--ios27-glass-*` design system (`#0B1329` canvas, `.glass-subtle`, `.glass-elevated`, `.glass-toast-light`, `.glass-scrim`) with iOS Ocean Blue (`#007AFF` / `#38BDF8`) and a custom compass-and-surf-wave SVG icon (`src/apps/web-browser/assets/web-browser-icon.svg`). |
| **Visual Persona** | Full-height iOS 27 atmospheric browser start screen (`start`) when no tab is open, transparent Liquid Glass floating bottom bar with live history typeahead suggestions, light frosted `...` popover menu, and crisp light-canvas local page reader. |

---

## 2. Visual Design System & Phone OS Tokens

* **Shared CSS Glass Classes & Tokens (`src/index.css` & `design-system/tokens.md`)**:
  * **Atmospheric Canvas**: `#0B1329` (`--sys-canvas`) with soft radial `#38BDF8` / `#007AFF` ambient glow for `start`, `history`, `results`, and `tabs`.
  * **Translucent Cards & Quick Tiles**: `.glass-subtle` (`--ios27-glass-blur-regular: 24px`, `oklab` gradient, top specular rim, automatic `prefers-reduced-transparency` fallback).
  * **Sticky Headers & Dark URL Pill**: `.glass-elevated` (`--ios27-glass-blur-elevated: 28px`, dark tinted `oklab` glass).
  * **Circular Chrome (`<`, `...`), Typeahead List & `...` Popover Menu**: `.glass-toast-light` (light frosted Liquid Glass with crisp specular rim and outer hairline).
  * **Menu Backdrop Scrim**: `.glass-scrim`.
  * **Dynamic Labels**: `--ios-label-dark-primary` / `--ios-label-dark-secondary` / `--ios-label-dark-tertiary` on dark glass surfaces; `--ios-label-primary` / `--ios-label-secondary` / `--ios-label-quaternary` on light glass / page reader surfaces.
* **Typography (`text-ios-*` Tokens, `font-sans` only - no `font-mono`)**:
  * Start Page Title: `text-ios-large-title`.
  * Section Headings: `text-ios-headline`.
  * Page Reader Title: `text-ios-title-3`.
  * History / Suggestion / Tab Card Title: `text-ios-subheadline` / `text-ios-footnote`.
  * Floating Pill URL / Input: `text-ios-footnote`.
* **Ergonomics & Touch Targets**:
  * Circular buttons (`<`, `...`), pill reload (`↻`), typeahead rows ($\ge 48\text{px}$), and menu commands $\ge 44 \times 44\text{px}$ (`.touch-target-min`).
* **Iconography**: Strictly Ionicons (`react-icons/io5`) and `web-browser-icon.svg`. Zero raw Unicode emojis.

---

## 3. UI Wireframes & Layout Architecture (iOS 27 Safali)

### 3.1. iOS 27 Start Page (`start` - Default Landing View)
```
+--------------------------------------------------------+
| [Safali Icon]  Safali                                  |
|                Trang bắt đầu                           |
|                                                        |
| Truy cập nhanh                                         |
| +------------------------+ +------------------------+  |
| | (Book)                 | | (Tabs)                 |  |
| | Lịch sử                | | Thẻ đang mở            |  |
| | 26 trang đã xem        | | 2 thẻ                  |  |
| +------------------------+ +------------------------+  |
|                                                        |
| Thẻ đang mở                                            |
| +------------------------+ +------------------------+  |
| | [Globe] CSS grid...    | | [Globe] Bình nóng lạnh |  |
| +------------------------+ +------------------------+  |
|                                                        |
| Báo cáo quyền riêng tư                                 |
| +----------------------------------------------------+ |
| | (Shield) Chặn theo dõi tự động - Lưu cục bộ        | |
| +----------------------------------------------------+ |
|                                                        |
|   ( < )   [ [=]  Tìm kiếm hoặc nhập địa chỉ (↻) ] (...) |
+--------------------------------------------------------+
```

### 3.2. Live History Typeahead & Floating `...` Menu
* Typing in the bottom `.glass-elevated` URL pill opens a `.glass-toast-light` **`GỢI Ý TỪ LỊCH SỬ`** listbox above the bar matching `history` entries; tapping a suggestion opens that page immediately.
* Tapping `...` opens the `.glass-toast-light` popover menu (`Chia sẻ`, `Thêm dấu trang`, `Tiến tới`, `Thẻ mới`, `Thẻ ẩn danh`, plus 3-column footer: **`Trang đầu`**, **`Lịch sử`**, **`Thẻ (N)`**).

### 3.3. Zero-Spoiler Forensic Pinning (`380ms`)
* History rows, tab cards, search result cards, and the opened page body use `StoryEvidenceTarget` (`380ms` hold or `Enter`/`Space`) passing `source: { caseId, recordId, clueRefId }`. No `"Nhấn giữ"` hint text is displayed.
