---
type: Wireframe
status: as-built
revision: 4
description: "Giác quan thứ 6: nút dưới tab sổ tay, cắt cảnh, lớp mờ có chữ gợi ý, ngăn kéo gợi ý cũ."
tags: [wireframe, hint, sixth-sense, us-022]
---

# Giác quan thứ 6

## Bố cục

Nút nằm dưới tab sổ tay ở mép phải, cách 16px để không bấm nhầm. Hai phần kéo dọc thành một khối.

    +----------------------------------+
    |                          [Sổ tay]|
    |                                  |
    |                          [Mắt   ]|
    |                          [ 3/3  ]|
    |   [Ứng dụng có vòng + mắt nhỏ]   |
    +----------------------------------+

    Bấm -> cắt cảnh mắt vợ (ảnh động 2 giây) + tiếng trống -> lớp mờ: mắt cận cảnh vẫn chuyển động, chữ lớn bên dưới, chạm để đóng

    Đã có gợi ý: bấm mắt -> ngăn kéo trượt từ bên phải

    +----------------------------------+
    |                          [Sổ tay]|  (dưới lớp mờ)
    |      [Mắt]| Giác quan thứ 6  [x] |
    |      [3/3]| [Câu gợi ý 1 đã ghim]|
    |           | [Câu gợi ý 2]        |
    |           | Còn 2 lượt |
    |           | [     Hỏi thêm     ] |
    |                                  |
    +----------------------------------+

Ngăn kéo rộng 80%, cao theo nội dung (tối đa 60% màn hình, danh sách cuộn), ngang tầm con mắt và không ra khỏi màn hình. Thẻ mắt dính mép trái ngăn kéo. Đóng: chạm ra ngoài, vuốt sang phải, nút x, chạm thẻ mắt, nút Back, Escape. Giảm chuyển động: không trượt.

## Biểu tượng và chuyển động

- Biểu tượng: mắt phát tia sáng (`src/shared/ui/SixthSenseIcon.tsx`), dùng cho nút, dấu trên icon ứng dụng và thẻ hướng dẫn.
- Trong 30 giây chờ, mắt mờ và sáng dần từ dưới lên. Sáng hết là sẵn sàng. Trên mắt không có số đếm ngược.
- Ngăn kéo nền tối như popup của game, hiện nhiều nhất một dòng chữ và một nút. `Còn n lượt` chỉ hiện khi còn hỏi được.
- Số lượt còn lại luôn hiện.
- Icon ứng dụng của gợi ý mới nhất nhịp tối đa 2 lần rồi giữ dấu tĩnh.
- Giảm chuyển động: không trượt, không nhịp; mắt sáng theo nấc.

## Trạng thái

| Trạng thái | Nội dung | Hành vi |
|---|---|---|
| Chưa hỏi lần nào | Mắt sáng, `3/3` | Bấm nhận gợi ý đầu, trừ 1 lượt |
| Đã có gợi ý | Danh sách gợi ý cũ | Chạm một câu để đọc lại miễn phí: mắt đứng yên, không âm thanh |
| Hỏi thêm được | Nút `Hỏi thêm` | Gợi ý mới (cả khi câu trước chưa ghim), trừ 1 lượt |
| Đang chờ | Mắt sáng dần; nút `Hồi sau mm:ss` | Nút khoá, đếm ngược từng giây |
| Hết lượt | Mắt mờ, `0/3`; nút `Hết lượt hỏi` | Chỉ đọc lại |
| Không có gợi ý mới | nút `Hết gợi ý mới` | Nút khoá |
| Đã đủ manh mối | nút `Đủ manh mối rồi` | Nút khoá |
| Đủ manh mối | `Đủ manh mối rồi. Chỉ cần kết nối được với nhau nữa thôi.` | Miễn phí |
| Không có dữ liệu | `Chưa có gợi ý.` | Miễn phí |
| Đã đối chất xong | Nút mờ, khoá | Không nhận bấm |

Lớp gợi ý và ngăn kéo không tự đóng. Chạm bất kỳ đâu (hoặc Escape) để đóng. Lúc mắt đang động, chạm để tới chữ. Không có nút về màn hình chính. Câu gợi ý (đã gồm tên ứng dụng) nằm trong `meta.json` của từng màn.

## Truy vết

[US-022](../us-022-giac-quan-thu-6-sixth-sense-app-badging-hint-engine.md). Người dùng duyệt bản xem trước trong game.
