---
type: Wireframe
epic: "Epic 04: Level 0 Tutorial & Husband Thịnh Level 1 Case Content (Release 1)"
status: signed-off
description: "Phase 1 ASCII wireframe for Level 0 Tutorial 9-step popup guide including opening game goal, confrontation win/star rules, and completion modal."
tags: [wireframe, tutorial, level-0, popup-guide, us-034]
timestamp: "2026-11-28"
---

> **Superseded (2027-01-02):** strikes, tries counters and the caught game over are removed. PIN entry is unlimited. A wrong confrontation answer only lowers the stars of the win (0 mistakes = 3, 1 = 2, 2 or more = 1). There is no game over. Ignore text below that says otherwise.

# Wireframe - Màn 0 (Hướng dẫn): Popup Hướng dẫn Từng bước

> **Liên kết User Story**: [US-034 - Level 0 Tutorial: Bữa cà phê tăng ca](../us-034-level-0-tutorial.md)
> **Trạng thái**: Signed-off ngày 28/11/2026; cập nhật luồng 9 bước ngày 26/12/2026 (chưa duyệt lại).
> **Tiêu chuẩn thiết kế**: Bám sát `design.md` và `phone-os/app-design.md` (khung mobile 390x844, Dynamic Island, Ionicons SVG - Zero-Emoji Policy trong UI điều khiển, touch target >= 44x44px).

---

## 1. Vị trí thẻ

```text
  Giữa (goal,               Trên (mặc định)           Dưới (connect_alias,
  confrontation_rules,                                 find_contradiction)
  complete)
+--------------------+    +--------------------+    +--------------------+
| Status bar         |    | Status bar         |    | Status bar         |
|                    |    | +----------------+ |    |                    |
| +----------------+ |    | | [icon] Bước n/9| |    |   Bảng Sổ tay      |
| | Thẻ hướng dẫn  | |    | | Tiêu đề, mô tả | |    |                    |
| +----------------+ |    | | Bỏ qua Đã hiểu | |    | +----------------+ |
|                    |    | +----------------+ |    | | Thẻ hướng dẫn  | |
|                    |    |        Dock        |    | +----------------+ |
+--------------------+    +--------------------+    +--------------------+
```

Thẻ trượt vào và ra theo phía đặt. Chế độ giảm chuyển động chỉ đổi độ mờ.

## 2. Các bước

| Mã bước | Nhãn | Tiêu đề | Nội dung chính |
|---|---|---|---|
| `goal` | Bước 1 / 9 | Chào mừng thám tử | Chồng bạn đang giấu gì đó. 4 việc: Tìm, Ghim, Nối, Đối chất; nút `Bắt đầu thôi` |
| `open_control_center` | Mẹo | Vuốt xuống | Mở menu game. (Hiện 1 lần, sau Bước 1) |
| `open_messages` | Bước 2 / 9 | Mở Tin nhắn | Đọc tin của "Tùng Sửa Xe". |
| `pin_message` | Bước 3 / 9 | Ghim manh mối đầu tiên | Nhấn giữ tin đáng nghi, chọn Ghim. |
| `find_contact` | Bước 4 / 9 | Tra danh bạ | Mở Điện thoại, tìm "Tùng Sửa Xe" trong Danh bạ. |
| `pin_contact_note` | Bước 5 / 9 | Ghim ghi chú bí mật | Nhấn giữ Ghi chú, chọn Ghim. |
| `open_notebook` | Bước 6 / 9 | Mở Sổ tay điều tra | Chạm cuốn sổ ở mép phải. |
| `connect_alias` | Bước 7 / 9 | Nối dây vạch mặt | Phóng to bảng, chạm 2 thẻ "Tùng Sửa Xe". |
| `find_contradiction` | Bước 8 / 9 | Tự tìm lời nói dối | So tin nhắn cho "Vợ" với Ảnh tối đó. Ghim và nối. |
| `start_confrontation` | Bước 9 / 9 | Bắt đầu Đối chất | Đủ bằng chứng rồi. Chạm Đối chất. |
| `wrong_clue` | Gợi ý | Chưa khớp lắm | Xem lại "Tùng Sửa Xe" nhé. (Hiện 1 lần) |
| `confrontation_rules` | Luật đối chất | Chuẩn bị Đối chất | Chọn câu có bằng chứng. Màn 0 không tính thua. |

## 3. Nút `Xem lại gợi ý`

- Dạng viên nhỏ, cao >= 44px, mở lại gợi ý hiện tại (kể cả sau khi bỏ qua).
- Màn hình điện thoại: góc dưới trái, phía trên dock và ô nhập tin.
- Trong Sổ tay: góc trên trái.

## 4. Popup Hoàn thành Màn 0

```text
+------------------------------------+
|        [Icon Checkmark Circle]     |
|        Xuất sắc, xong Màn 0        |
| Tìm, Ghim, Nối, Đối chất.          |
| Từ Màn 1: Nhập sai PIN hay đối     |
| chất hụt đều mất 1 lượt.           |
| [       Vào Màn 1 ngay          ]  |
| [        Chơi lại Màn 0         ]  |
+------------------------------------+
```

## 5. Bảng Thành phần & Tương tác (Component & Touch Target Inventory)

| Thành phần | Icon (Ionicons SVG) | Kích thước chạm tối thiểu | Hành vi |
|---|---|---|---|
| Card Popup Hướng dẫn | `IoCompassOutline` / `IoSearchOutline` / `IoPinOutline` / `IoGitNetworkOutline` / `IoTrophyOutline` | Rộng tối đa `342px`, giữa / trên / dưới | Hiển thị phía trên lớp nội dung, không tự động thực hiện thao tác thay người chơi |
| Biểu tượng sao (luật đối chất) | `IoStar` | `16x16px` inline trong danh sách quy tắc | Minh họa thang điểm 1-3 sao bằng SVG (Zero-Emoji Policy) |
| Nút chính `"Bắt đầu thôi"` / `"Đã hiểu"` | Không | >= 44px cao, >= 110px rộng | Đóng popup hiện tại để người chơi thao tác thật |
| Nút phụ `"Bỏ qua"` | Không | >= 44px cao, >= 130px rộng | Tắt các popup hướng dẫn còn lại trong lượt chơi Màn 0 hiện tại (không bỏ qua màn chơi) |
| Nút `"Vào Màn 1"` (hoàn thành) | `IoArrowForwardOutline` | >= 48px cao, full-width | Đánh dấu Màn 0 hoàn thành và chuyển sang Màn 1 |
| Nút `"Chơi lại Màn 0"` (hoàn thành) | `IoRefreshOutline` | >= 44px cao, full-width | Khởi tạo lại Màn 0 từ đầu, giữ nguyên tiến độ Màn 1 |
| Nút `"Xem lại gợi ý"` | `IoBulbOutline` | >= 44px cao | Mở lại gợi ý của bước hiện tại |
