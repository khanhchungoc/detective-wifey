---
type: ASCII Wireframe
epic: "Epic 01: Virtual Phone Shell & MVP Parody App Suite (Release 1)"
status: signed-off
description: "Khung màn hình NetSurf (Parody iOS Liquid Glass Safari) cho US-007, đã được người dùng duyệt."
tags: [requirement, wireframe, netsurf, web-browser, safari-parody]
timestamp: "2026-11-29T02:16:00+07:00"
---

# NetSurf - Đặc tả khung màn hình (Parody Safari Liquid Glass)

## 1. Người dùng, mục tiêu và nền tảng

- **Người dùng:** Người chơi trong vai người vợ điều tra.
- **Mục tiêu:** Đọc nội dung trang web đã truy cập trong lịch sử và thẻ đang mở, tìm kiếm từ khóa hoặc nhập URL cục bộ trên thanh địa chỉ nổi, chuyển thẻ đang mở, và ghim bằng chứng qua thao tác nhấn giữ 380ms.
- **Bối cảnh:** Dữ liệu 100% cục bộ theo màn chơi (`history`, `tabs`); không tải trang web thật ngoài internet, không xóa lịch sử, không mở/đóng thẻ thật, không hiển thị nhãn gợi ý `"Nhấn giữ"`.
- **Nền tảng:** Điện thoại ảo trên web (khung `393x852`), dùng chung thanh trạng thái, Dynamic Island và thanh về màn hình chính của vỏ máy.
- **Trạng thái:** Đã duyệt (`signed-off`, 2026-11-29). Tham chiếu trực tiếp từ [US-007](../us-007-netsurf-mobile-web-browser-app-module.md).
- **Tham chiếu giao diện gốc:** Giao diện Safari iOS Liquid Glass theo hai ảnh mẫu người dùng cung cấp (thanh điều hướng nổi dưới đáy gồm nút `<`, viên thuốc địa chỉ mờ tối có nút tải lại `↻`, và nút `...` mở menu nổi kính mờ).

## 2. Danh sách màn hình và luồng

| Mã | Màn hình / Trạng thái | Điểm vào | Điểm ra |
|---|---|---|---|
| N01 | Lịch sử duyệt web (`history`) | Mở NetSurf từ màn hình chính; chạm `Lịch sử` trong menu `...` | Chạm dòng lịch sử -> N02; gõ tìm kiếm + Enter -> N02/N04; chạm `...` -> N03 |
| N02 | Trình đọc trang web (`page`) | Chạm dòng lịch sử (N01), kết quả (N04), thẻ (N05), hoặc khớp URL/1 kết quả | Chạm `<` -> màn hình trước trong stack; chạm `...` -> N03; Enter thanh địa chỉ -> N02/N04 |
| N03 | Menu thao tác nổi (`more_menu`) | Chạm nút tròn `...` ở góc phải thanh đáy | Chạm `Lịch sử` -> N01; chạm `Tất cả thẻ (N)` -> N05; chạm `Tiến tới` -> tiến trong stack; chạm ngoài menu -> đóng menu |
| N04 | Kết quả tìm kiếm (`results`) | Nhấn Enter ở thanh địa chỉ khi có >= 2 kết quả hoặc 0 kết quả | Chạm kết quả -> N02; chạm `<` -> màn hình trước; chạm `...` -> N03 |
| N05 | Trình chuyển thẻ đang mở (`tabs`) | Chạm `Tất cả thẻ (N)` trong menu `...` (N03) | Chạm thẻ -> N02; chạm `<` -> màn hình trước; chạm `...` -> N03 |

Lưu ý: Tất cả khung dưới đây nằm trong vùng hiển thị của ứng dụng NetSurf (không vẽ lại thanh trạng thái hay Dynamic Island của vỏ điện thoại). Tuyệt đối không dùng emoji Unicode thô; các ký hiệu trong ngoặc vuông biểu thị biểu tượng vector Ionicons.

## 3. Bố cục từng màn hình

### N01 - Lịch sử duyệt web (`history`)

```text
+--------------------------------------------------------+
| [Icon: Compass] NetSurf        Lịch sử duyệt web (26)  |
+--------------------------------------------------------+
| +----------------------------------------------------+ |
| | [Globe] Cách bảo quản bưởi                         | |
| | noidung.local/bai/7             15/10/2026 17:10   | |
| +----------------------------------------------------+ |
| | [Globe] CSS grid căn cột                           | |
| | noidung.local/bai/6             15/10/2026 10:00   | |
| +----------------------------------------------------+ |
| | ...                                                | |
| +----------------------------------------------------+ |
| | [Globe] Váy lụa dáng suông - bảng size             | |
| | shopoo.local/vay-lua-dang-suong/bang-size          | |
| |                                 12/10/2026 08:52   | |
| +----------------------------------------------------+ |
|                                                        |
|  ( [Back <] )  [ [Doc] netsurf://history     [↻] ] (...) |
+--------------------------------------------------------+
```

- **Trạng thái rỗng (`history.length === 0`):** Hiển thị giữa màn hình `"Không có lịch sử tìm kiếm."`.
- **Thao tác:**
  - Chạm ngắn vào một dòng lịch sử mở N02 (trang chi tiết của bản ghi đó).
  - Nhấn giữ `380ms` (hoặc `Enter`/`Space` khi focus) trên dòng lịch sử mở `UniversalEvidenceModal` kèm `source: { caseId, recordId, clueRefId }`.
  - Không hiển thị chữ `"Nhấn giữ"` trên dòng lịch sử.

### N02 - Trình đọc trang web (`page`)

```text
+--------------------------------------------------------+
| [Globe] shopoo.local/vay-lua-dang-suong/bang-size      |
+--------------------------------------------------------+
| Váy lụa dáng suông - bảng size                         |
| 12/10/2026 08:52                                       |
| ------------------------------------------------------ |
|                                                        |
| Size S: eo 64cm, hợp người 1m50-1m58, 43-48kg.         |
|                                                        |
| Size M: eo 68cm, hợp người 1m55-1m63, 48-54kg.         |
|                                                        |
|                                                        |
|  ( [Back <] )  [ [Doc] shopoo.local/...      [↻] ] (...) |
+--------------------------------------------------------+
```

- **Thanh địa chỉ nổi dưới đáy (Liquid Glass Safari Bar):**
  - Trái: nút tròn kính mờ `<` (`>= 44x44px`), quay lại màn hình trước trong ngăn xếp điều hướng (`stack`). Vô hiệu hóa nhẹ khi đang ở gốc ngăn xếp.
  - Giữa: viên thuốc kính mờ tối (`>= 44px` cao) gồm `[IoDocumentTextOutline]`, ô nhập liệu địa chỉ/tìm kiếm hiển thị URL trang hiện tại (có thể chạm để sửa và nhấn `Enter` tìm kiếm), và nút `[IoRefresh]` (`↻`).
  - Phải: nút tròn kính mờ `...` (`>= 44x44px`) mở/đóng menu nổi N03.
- **Thao tác ghim:** Khối nội dung trang web đang mở (tiêu đề + các đoạn `content` phân tách theo dòng trống) được bọc bởi `StoryEvidenceTarget`, truyền cùng `source: { caseId, recordId, clueRefId }` với dòng lịch sử / thẻ tương ứng.

### N03 - Menu thao tác nổi (`more_menu` khi chạm `...`)

```text
+--------------------------------------------------------+
| [Nội dung màn hình nền hơi mờ phía sau]                |
|                                                        |
|                         +----------------------------+ |
|                         | [Share] Chia sẻ        (x) | |
|                         | [Bookmark] Thêm dấu trang(x)| |
|                         | [Forward] Tiến tới         | |
|                         |----------------------------| |
|                         | [Add]   Thẻ mới        (x) | |
|                         | [Hand]  Thẻ ẩn danh    (x) | |
|                         |----------------------------| |
|                         | [Book]       | [Layers]    | |
|                         | Lịch sử      | Tất cả thẻ  | |
|                         |              |     (2)     | |
|                         +----------------------------+ |
|  ( [Back <] )  [ [Doc] shopoo.local/...      [↻] ] (...) |
+--------------------------------------------------------+
```

- **Hành vi:**
  - `Lịch sử`: chuyển về màn N01 (`history`) và đóng menu.
  - `Tất cả thẻ (N)`: mở màn N05 (`tabs`) hiển thị số thẻ đang mở `N = tabs.length` và đóng menu.
  - `Tiến tới`: tiến một bước trong lịch sử ngăn xếp nếu người chơi vừa bấm `<` (vô hiệu hóa khi không có bước tiến).
  - Các mục mô phỏng Safari ở Release 1 (`Chia sẻ`, `Thêm dấu trang`, `Thẻ mới`, `Thẻ ẩn danh`) hiển thị trạng thái chỉ đọc / vô hiệu hóa `(x)` để giữ đúng giao diện Safari parody mà không tạo hoặc xóa dữ liệu. `Thẻ ẩn danh` dành cho Release 2 (`US-039`).

### N04 - Kết quả tìm kiếm thanh địa chỉ (`results`)

```text
+--------------------------------------------------------+
| Kết quả cho "size" (1 hoặc nhiều trang)                |
+--------------------------------------------------------+
| +----------------------------------------------------+ |
| | [Globe] Váy lụa dáng suông - bảng size             | |
| | shopoo.local/vay-lua-dang-suong/bang-size          | |
| | Size S: eo 64cm, hợp người 1m50-1m58...            | |
| +----------------------------------------------------+ |
|                                                        |
|  [Trạng thái 0 kết quả]:                               |
|  "Không tìm thấy trang"                                |
|                                                        |
|  ( [Back <] )  [ [Doc] size                  [↻] ] (...) |
+--------------------------------------------------------+
```

- **Quy tắc tìm kiếm (không phân biệt dấu tiếng Việt, gộp `history` + `tabs` lọc trùng theo URL):**
  - Khớp chính xác URL đã biết -> mở thẳng N02.
  - Khớp đúng 1 trang -> mở thẳng N02.
  - Khớp từ 2 trang trở lên -> mở danh sách N04; mỗi dòng đều là `StoryEvidenceTarget` và chạm ngắn mở N02.
  - 0 kết quả -> hiển thị N04 với thông báo `"Không tìm thấy trang"`.

### N05 - Trình chuyển thẻ đang mở (`tabs`)

```text
+--------------------------------------------------------+
| Thẻ đang mở (2)                                        |
+--------------------------------------------------------+
| +------------------------+ +------------------------+  |
| | [Globe]                | | [Globe]                |  |
| | CSS grid căn cột       | | So sánh bình nóng lạnh |  |
| |                        | |                        |  |
| | Khai báo grid-template | | So sánh dung tích 20   |  |
| | -columns để chia cột...| | lít, công suất và...   |  |
| |                        | |                        |  |
| | noidung.local/bai/6    | | noidung.local/bai/3    |  |
| +------------------------+ +------------------------+  |
|                                                        |
|  ( [Back <] )  [ [Doc] netsurf://tabs        [↻] ] (...) |
+--------------------------------------------------------+
```

- **Trạng thái rỗng (`tabs.length === 0`):** Hiển thị `"Không có thẻ đang mở."`.
- **Thao tác:**
  - Chạm ngắn một thẻ mở trang đó tại N02.
  - Nhấn giữ `380ms` trên thẻ mở `UniversalEvidenceModal` với `source: { caseId, recordId, clueRefId }`.

## 4. Ràng buộc kỹ thuật và khả năng tiếp cận

- Mọi nút tròn, nút menu và ô nhập thanh địa chỉ đạt kích thước chạm tối thiểu `44x44px`.
- Màu sắc, độ mờ kính (`backdrop-blur`) và phông chữ `font-sans` + `text-ios-*` tuân thủ chuẩn tương phản WCAG AA và quy định cấm `font-mono` tại `design.md`.
- Biểu tượng ứng dụng ngoài màn hình chính dùng tệp vector parody Safari: `src/apps/web-browser/assets/web-browser-icon.svg`.
