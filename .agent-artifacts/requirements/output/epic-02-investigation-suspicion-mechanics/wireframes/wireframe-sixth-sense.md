---
type: Wireframe
status: as-built
revision: 3
description: "Giác quan thứ 6: nút dưới tab sổ tay, cắt cảnh, lớp mờ có chữ gợi ý."
tags: [wireframe, hint, sixth-sense, us-022]
---

# Giác quan thứ 6

## Bố cục

Nút nằm ngay dưới tab sổ tay ở mép phải. Hai phần kéo dọc thành một khối.

    +----------------------------------+
    |                          [Sổ tay]|
    |  (chữ gợi ý trên lớp mờ) [Mắt   ]|
    |                          [ 3/3  ]|
    |   [Ứng dụng có vòng + mắt nhỏ]   |
    +----------------------------------+

    Bấm -> cắt cảnh mắt vợ (ảnh động 2 giây) + tiếng trống -> lớp mờ: mắt đứng yên, chữ lớn bên dưới, chạm để đóng

## Biểu tượng và chuyển động

- Biểu tượng: mắt phát tia sáng (`src/shared/ui/SixthSenseIcon.tsx`), dùng cho nút, dấu trên icon ứng dụng và thẻ hướng dẫn.
- Vòng tròn quanh mắt đầy dần trong 30 giây chờ. Đầy vòng là sẵn sàng. Không có số đếm ngược.
- Số lượt còn lại luôn hiện.
- Icon ứng dụng đích nhịp tối đa 2 lần rồi giữ dấu tĩnh.
- Giảm chuyển động: không trượt, không nhịp; vòng đổi theo nấc.

## Trạng thái

| Trạng thái | Nội dung | Hành vi |
|---|---|---|
| Sẵn sàng | Vòng đầy, `n/3` | Bấm nhận gợi ý mới, trừ 1 lượt |
| Gợi ý đang mở | Cùng câu cũ | Đọc lại miễn phí: cùng lớp mờ, mắt đứng yên, không âm thanh |
| Đang chờ | Vòng đang đầy dần | Không có gợi ý mới |
| Hết lượt | Mắt mờ, `0/3` | Chỉ đọc lại gợi ý đang mở |
| Đủ manh mối | `Đủ manh mối rồi. Chỉ cần kết nối được với nhau nữa thôi.` | Miễn phí |
| Không có dữ liệu | `Chưa có gợi ý.` | Miễn phí |
| Đã đối chất xong | Nút mờ, khoá | Không nhận bấm |

Lớp gợi ý không tự đóng. Chạm bất kỳ đâu (hoặc Escape) để đóng. Lúc mắt đang động, chạm để tới chữ. Không có nút về màn hình chính. Câu gợi ý (đã gồm tên ứng dụng) nằm trong `meta.json` của từng màn.

## Truy vết

[US-022](../us-022-giac-quan-thu-6-sixth-sense-app-badging-hint-engine.md). Người dùng duyệt bản xem trước trong game.
