---
type: ASCII Wireframe
epic: "Epic 01: Virtual Phone Shell & MVP Parody App Suite (Release 1)"
status: signed-off
description: "Khung màn hình Safali (Parody iOS 27 Liquid Glass Safari) cho US-007, dùng token và kính mờ của Phone OS."
tags: [requirement, wireframe, safali, web-browser, safari-parody]
timestamp: "2026-11-29T03:55:00+07:00"
---

# Safali - Đặc tả khung màn hình (Parody iOS 27 Liquid Glass)

## 1. Người dùng, mục tiêu và nền tảng

- **Người dùng:** Người chơi trong vai người vợ điều tra.
- **Mục tiêu:** Khởi đầu ở màn hình chính Safali (`start`) chuẩn iOS 27 (không mở sẵn lịch sử), gõ thanh địa chỉ để xem gợi ý tự động từ lịch sử (`typeahead`), đọc nội dung trang cục bộ, chuyển thẻ đang mở, và ghim bằng chứng qua thao tác nhấn giữ 380ms.
- **Bối cảnh:** Dữ liệu 100% cục bộ theo màn chơi (`history`, `tabs`); không tải trang web thật, không xóa lịch sử, không mở/đóng thẻ thật, không hiển thị nhãn gợi ý `"Nhấn giữ"`.
- **Hệ thống thiết kế:** Dùng trực tiếp Phone OS tokens & Liquid Glass (`--sys-canvas` `#0B1329`, `.glass-subtle`, `.glass-elevated`, `.glass-toast-light`, `.glass-scrim`, `--ios-label-*`, `text-ios-*`).

## 2. Danh sách màn hình và luồng

| Mã | Màn hình / Trạng thái | Điểm vào | Điểm ra |
|---|---|---|---|
| S01 | Trang bắt đầu Safali (`start`) | Mặc định khi mở Safali | Chạm `Lịch sử` -> S02; chạm thẻ đang mở -> S03; gõ ô URL -> gợi ý typeahead (S04); chạm `...` -> S05 |
| S02 | Lịch sử duyệt web (`history`) | Chạm `Lịch sử` ở S01 hoặc menu `...` | Chạm dòng lịch sử -> S03; chạm `<` -> quay lại stack |
| S03 | Trình đọc trang web (`page`) | Chạm gợi ý, dòng lịch sử, kết quả, hoặc thẻ | Chạm `<` / vuốt phải -> quay lại stack |
| S04 | Gợi ý nhập liệu & Kết quả (`typeahead` / `results`) | Gõ từ khóa ở ô địa chỉ dưới đáy | Chạm gợi ý từ lịch sử -> S03; Enter -> S03 (1 trang) hoặc danh sách kết quả |
| S05 | Menu thao tác nổi (`more_menu`) & Thẻ (`tabs`) | Chạm `...` -> menu kính mờ | Chạm `Trang đầu` -> S01; `Lịch sử` -> S02; `Thẻ (N)` -> danh sách thẻ |

## 3. Bố cục chính

### S01 - Trang bắt đầu Safali (`start`, nền kính mờ Phone OS)

```text
+--------------------------------------------------------+
| [Safali Icon]  Safali                                  |
|                Trang bắt đầu                           |
|                                                        |
| Truy cập nhanh                                         |
| +------------------------+ +------------------------+  |
| | [Book] Lịch sử         | | [Tabs] Thẻ đang mở     |  |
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
| | [Shield] Chặn theo dõi tự động - Lưu cục bộ        | |
| +----------------------------------------------------+ |
|                                                        |
|  ( < )  [ [Doc] Tìm kiếm hoặc nhập địa chỉ (↻) ] (...) |
+--------------------------------------------------------+
```

### S04 - Gợi ý Typeahead từ lịch sử khi nhập URL

```text
+--------------------------------------------------------+
| [Nội dung màn hình hiện tại phía sau]                  |
|                                                        |
| +----------------------------------------------------+ |
| | [Clock] GỢI Ý TỪ LỊCH SỬ                           | |
| | [Globe] Váy lụa dáng suông - bảng size             | |
| |         shopoo.local/vay-lua-dang-suong/bang-size  | |
| +----------------------------------------------------+ |
|  ( < )  [ [Doc] vay lua                    (↻) ] (...) |
+--------------------------------------------------------+
```

### S05 - Menu nổi `...` (`.glass-toast-light`)

```text
+--------------------------------------------------------+
|                         +----------------------------+ |
|                         | [Share] Chia sẻ        (x) | |
|                         | [Bkmk]  Thêm dấu trang (x) | |
|                         | [Next]  Tiến tới           | |
|                         |----------------------------| |
|                         | [Add]   Thẻ mới        (x) | |
|                         | [Hand]  Thẻ ẩn danh    (x) | |
|                         |----------------------------| |
|                         | [Home]  | [Book] | [Tabs]  | |
|                         | Trangđầu| Lịch sử| Thẻ (2) | |
|                         +----------------------------+ |
|  ( < )  [ [Doc] ...                        (↻) ] (...) |
+--------------------------------------------------------+
```
