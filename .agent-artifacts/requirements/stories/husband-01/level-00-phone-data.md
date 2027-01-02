---
husband: husband_01
level: 0
---

# Kịch bản Dữ liệu Điện thoại - Màn 0 (Hướng dẫn): Tăng ca tối thứ Bảy

> **Thẩm quyền Tác giả**: Được thiết kế bởi `level-designer`. Dữ liệu chi tiết cho 4 ứng dụng hoạt động ở Màn 0 (`internet-messaging`, `messages`, `phone`, `photos`) trong phạm vi D-Day +/- 2 ngày (10/09/2026 - 12/09/2026 22:15). Đảm bảo >= 75% bản ghi là sinh hoạt đời thường / giải oan và tuân thủ tuyệt đối chuẩn xưng hô tiếng Việt theo độ tuổi nhân khẩu học trong [husband-profile.md](husband-profile.md) và [level-00-storyboard.md](level-00-storyboard.md).

---

## 1. Ứng dụng `messages` (SMS) và `internet-messaging` (Zola)

Mỗi người chỉ chat ở một app. Zola: Vợ (`thread_005`), Mẹ (`thread_010`), Tuấn Chó (`thread_006`), Nam Dev (`thread_l2_nam`). SMS: các luồng còn lại.

Tổng cộng **7 hội thoại**, 3 SMS và 4 Zola (2 luồng chứa manh mối chính: `thread_l0_001`, `thread_005`; 5 luồng sinh hoạt / giải oan -> > 80% tổng số tin nhắn là sinh hoạt / giải oan).

### 1.1. `thread_l0_001` - Tùng Sửa Xe (`contact_l0_001`, SĐT `0933112244`) [MANH MỐI CHÍNH]
*Chồng (31t) nhắn với Lê Ngọc Vy (24t) - xưng hô `anh - em`. Lời thoại cố tình giữ trung tính như trao đổi lấy đồ sửa xe, không nhắc quán cà phê hay đồ uống.*

| Message ID | Thời điểm | Người gửi | Nội dung | Ghi chú pháp y |
|---|---|---|---|---|
| `msg_l0_001_01` | 12/09 19:50 | Thịnh (outgoing) | Tối nay xong sớm ko? Qua chỗ cũ lấy đồ nha. | Trung tính, dễ tưởng lấy phụ tùng xe |
| `msg_l0_001_02` | 12/09 19:52 | Tùng Sửa Xe | 8h em xong ca rồi anh. Mưa nhẹ nên cũng vắng. | Khớp cả vỏ bọc thợ phụ trẻ tuổi |
| `msg_l0_001_03` | 12/09 20:15 | Tùng Sửa Xe | Em giữ bàn trên tầng 2 rồi nhé, trên này thoáng hơn. | **`CLUE-ZOLA-01`** (Gợi điểm gặp lúc 20:15, không nêu tên quán) |
| `msg_l0_001_04` | 12/09 22:10 | Tùng Sửa Xe | Áo khoác anh để quên em cất rồi, mai rảnh em gửi lại nhé. | **`CLUE-ZOLA-01`** (`toast_001` - Mồi nhử tự nhiên, không spoil) |

### 1.2. `thread_005` - Vợ (`contact_010`, SĐT `0900112233`) [MANH MỐI NGOẠI PHẠM + SINH HOẠT]
*Chồng (31t) nhắn với vợ Trần Minh Thư (25t) - xưng hô `anh - em`.*

| Message ID | Thời điểm | Người gửi | Nội dung | Ghi chú pháp y |
|---|---|---|---|---|
| `msg_l0_002_01` | 12/09 10:20 | Vợ | Trưa nay em nấu canh bí đỏ với thịt rang cháy cạnh, anh về ăn sớm nhé. | Sinh hoạt |
| `msg_l0_002_02` | 12/09 10:22 | Thịnh (outgoing) | Nhất vợ luôn, 12h anh có mặt ở nhà ❤️ | Sinh hoạt |
| `msg_l0_002_03` | 12/09 18:10 | Vợ | Tối nay mấy giờ anh xong việc? Em phần cơm nhé. | Sinh hoạt |
| `msg_l0_002_04` | 12/09 18:15 | Thịnh (outgoing) | Chắc hơi muộn tí vợ ơi, nay có vài việc phát sinh. | Sinh hoạt |
| `msg_l0_002_05` | 12/09 20:10 | Thịnh (outgoing) | Anh đang ngồi công ty fix lỗi gấp, chắc 9 rưỡi mới về. Vợ ăn trước nhé ❤️ | **`CLUE-ZOLA-07`** (Lời khai ngoại phạm giả) |
| `msg_l0_002_06` | 12/09 20:12 | Vợ | Vâng, anh nhớ ăn tạm gì cho đỡ đói nhé. | Sinh hoạt |
| `msg_l0_002_07` | 12/09 20:30 | Thịnh (outgoing) | Đang cày đây này. (kèm ảnh `photo_l0_007`: laptop mở code, mảng tối phản chiếu anh ôm một cô gái) | **`CLUE-PHOT-07`** (chứng cứ không chối được) |

### 1.3. `thread_l0_003` - Chị Hằng In Ấn (`contact_l0_002`, SĐT `0944556611`) [BẪY NGHI NGỜ - GIẢI OAN]
*Chồng (31t) nhắn với Đỗ Thanh Hằng (32t, lớn hơn 1 tuổi) - Thịnh bắt buộc xưng `em`, gọi `chị`.*

| Message ID | Thời điểm | Người gửi | Nội dung | Ghi chú pháp y |
|---|---|---|---|---|
| `msg_l0_003_01` | 12/09 17:45 | Chị Hằng In Ấn | Em ơi file in thẻ nhân viên đợt mới gửi lại chị bản PDF nhé, bản cũ bị lệch lề. | Giải oan |
| `msg_l0_003_02` | 12/09 17:48 | Thịnh (outgoing) | Dạ em vừa xuất lại file PDF gửi mail chị rồi ạ. Thứ Hai chị giao giúp em ở sảnh Technosoft nhé chị. | Giải oan (xưng `em - chị` chuẩn) |
| `msg_l0_003_03` | 12/09 17:50 | Chị Hằng In Ấn | Ok em, chị nhận được rồi. Cảm ơn em nhé. | Giải oan |

### 1.4. `thread_010` - Mẹ (`contact_001`, SĐT `0915220011`) [SINH HOẠT]
*Chồng (31t) nhắn với Mẹ (56t) - xưng hô `con - mẹ`, mẹ viết đúng chính tả không viết tắt.*

| Message ID | Thời điểm | Người gửi | Nội dung | Ghi chú pháp y |
|---|---|---|---|---|
| `msg_l0_004_01` | 10/09 19:15 | Mẹ | Cuối tuần hai đứa có về quê không con? Mẹ vừa thu hoạch ít rau sạch trong vườn. | Sinh hoạt |
| `msg_l0_004_02` | 10/09 19:20 | Thịnh (outgoing) | Tuần này con bận chút việc công ty mẹ ạ, để cuối tuần sau con đưa Thư về ăn cơm với mẹ nhé. | Sinh hoạt |
| `msg_l0_004_03` | 10/09 19:24 | Mẹ | Ừ, hai vợ chồng giữ gìn sức khỏe, đừng thức khuya quá nhé. | Sinh hoạt |

### 1.5. `thread_006` - Tuấn Chó (`contact_006`, SĐT `0977889900`) [SINH HOẠT]
*Chồng (31t) nhắn với bạn thân Tuấn Chó (29t) - xưng hô `tôi - ông`.*

| Message ID | Thời điểm | Người gửi | Nội dung | Ghi chú pháp y |
|---|---|---|---|---|
| `msg_l0_005_01` | 11/09 18:30 | Tuấn Chó | Chủ Nhật 5h chiều sân Trung Kính vẫn đá đều chứ ông? | Sinh hoạt |
| `msg_l0_005_02` | 11/09 18:35 | Thịnh (outgoing) | Đá chứ, tôi mới mua đôi giày mới chưa kịp thử đây. | Sinh hoạt |
| `msg_l0_005_03` | 11/09 18:37 | Tuấn Chó | Ngon luôn, nhớ mang nước nhé ông. | Sinh hoạt |

### 1.6. `thread_l2_nam` - Nam Dev (`contact_004`, SĐT `0966112233`) [SINH HOẠT]
*Chồng (31t) nhắn với đồng nghiệp Nam Dev (30t) - xưng hô `ông - tôi`.*

| Message ID | Thời điểm | Người gửi | Nội dung | Ghi chú pháp y |
|---|---|---|---|---|
| `msg_l0_006_01` | 12/09 16:40 | Nam Dev | Bản vá giỏ hàng chạy ổn rồi ông ơi. Cuối tuần cứ nghỉ ngơi đi, thứ Hai review tiếp. | Sinh hoạt (xác nhận gián tiếp không có lỗi gấp) |
| `msg_l0_006_02` | 12/09 16:43 | Thịnh (outgoing) | Ok ông, cảm ơn ông nhé 👍 | Sinh hoạt |

### 1.7. `thread_018` - BQL CT2 An Bình (`contact_012`, SĐT `0243556677`) [SINH HOẠT]

| Message ID | Thời điểm | Người gửi | Nội dung | Ghi chú pháp y |
|---|---|---|---|---|
| `msg_l0_007_01` | 11/09 20:00 | BQL CT2 An Bình | Thông báo: Tòa CT2 tạm ngừng cấp nước từ 08:00 đến 10:00 sáng Chủ Nhật 13/09 để bảo trì đường ống. Kính mong quý cư dân thông cảm. | Sinh hoạt dịch vụ |

---

## 2. Ứng dụng `phone` (Điện thoại - Danh bạ & Nhật ký cuộc gọi)

### 2.1. Danh bạ (`contacts[]`)
*7 liên hệ đồng bộ 100% tên hiển thị và số điện thoại với `messages` và `internet-messaging`.*

| Contact ID | Tên hiển thị (`displayName`) | Số điện thoại (`primaryPhone`) | Ghi chú (`notesField`) | Ghi chú pháp y |
|---|---|---|---|---|
| `contact_l0_001` | Tùng Sửa Xe | `0933112244` | `Lê Ngọc Vy - 45 Nguyễn Khang` | **`CLUE-PHONE-02`** (Ghi chú cũ quên xóa, lộ tên thật & địa chỉ) |
| `contact_l0_002` | Chị Hằng In Ấn | `0944556611` | `In thẻ nhân viên Technosoft` | Giải oan Chị Hằng |
| `contact_010` | Vợ | `0900112233` | `Nóc nhà` | Mỏ neo |
| `contact_001` | Mẹ | `0915220011` | `` | Sinh hoạt |
| `contact_006` | Tuấn Chó | `0977889900` | `Đá bóng sân Trung Kính` | Sinh hoạt |
| `contact_004` | Nam Dev | `0966112233` | `Team Dev Technosoft` | Sinh hoạt |
| `contact_012` | BQL CT2 An Bình | `0243556677` | `Hotline kỹ thuật tòa nhà` | Sinh hoạt |

### 2.2. Nhật ký cuộc gọi (`calls[]`)
*5 cuộc gọi (1 cuộc gọi manh mối, 4 cuộc gọi sinh hoạt / giải oan -> 80% sinh hoạt).*

| Call ID | Liên hệ (`contactId`) | Thời điểm (`timestamp`) | Chiều (`direction`) | Thời lượng (`durationSeconds`) | Ghi chú pháp y |
|---|---|---|---|---|---|
| `call_l0_001` | `contact_l0_001` (Tùng Sửa Xe) | `12/09 20:12` | `outgoing` | `42` | **`CLUE-PHONE-01`** (Gọi ngay sau khi nhắn nói dối vợ lúc 20:10) |
| `call_l0_002` | `contact_l0_002` (Chị Hằng In Ấn) | `12/09 17:40` | `incoming` | `20` | Giải oan (gọi nhắc file PDF in thẻ) |
| `call_l0_003` | `contact_010` (Vợ) | `12/09 11:55` | `incoming` | `35` | Sinh hoạt (hỏi về ăn cơm trưa) |
| `call_l0_004` | `contact_006` (Tuấn Chó) | `11/09 18:25` | `incoming` | `64` | Sinh hoạt (rủ đá bóng) |
| `call_l0_005` | `contact_001` (Mẹ) | `10/09 19:30` | `outgoing` | `185` | Sinh hoạt (gọi hỏi thăm mẹ) |

---

## 3. Ứng dụng `photos` (Thư viện ảnh)

Album duy nhất: `album_001` (**"Ảnh gần đây"**, không có album ẩn hay khóa PIN). Tổng cộng **6 ảnh** (1 ảnh manh mối chính, 5 ảnh sinh hoạt -> 83% sinh hoạt).

| Photo ID | Tiêu đề (`title`) | Ngày / Giờ (`date` / `timestamp`) | Vị trí EXIF (`exif.locationName`) | Mô tả hiển thị (`description`) | Ghi chú pháp y |
|---|---|---|---|---|---|
| `photo_l0_001` | Bàn nước tối cuối tuần | `12/09` / `12/09/2026 20:25` | `Góc Phố Coffee - 45 Nguyễn Khang, Cầu Giấy` | `12/09 20:25 - Hai ly nước trên bàn gỗ sát cửa sổ tầng 2, góc ghế vắt chiếc áo khoác nam.` | **`CLUE-PHOT-05`** (Chứng cứ phá vỡ lời khai 20:10 và khớp địa chỉ `45 Nguyễn Khang`) |
| `photo_l0_002` | Góc bàn làm việc | `12/09` / `12/09/2026 11:10` | `Văn phòng Technosoft - 28 Duy Tân` | `12/09 11:10 - Màn hình code và cốc cà phê sữa đá buổi sáng thứ Bảy.` | Sinh hoạt (bẫy kiểm tra giờ chụp: chụp buổi sáng, không phải 20:10) |
| `photo_l0_003` | Mâm cơm trưa ở nhà | `12/09` / `12/09/2026 12:15` | `Chung cư An Bình - Trung Kính` | `12/09 12:15 - Bữa trưa canh bí đỏ và thịt rang vợ nấu.` | Sinh hoạt |
| `photo_l0_004` | Đôi giày đá bóng mới | `11/09` / `11/09/2026 18:40` | `Chung cư An Bình - Trung Kính` | `11/09 18:40 - Đôi giày sân cỏ nhân tạo mới mở hộp.` | Sinh hoạt |
| `photo_l0_005` | Cả nhà ở quê | `10/09` / `10/09/2026 19:16` | `Quê nhà` | `10/09 19:16 - Ảnh cả nhà chụp ngoài sân, mẹ vừa gửi qua tin nhắn.` | Sinh hoạt |
| `photo_l0_006` | Chậu húng quế ban công | `10/09` / `10/09/2026 07:30` | `Chung cư An Bình - Trung Kính` | `10/09 07:30 - Chậu cây ngoài ban công vừa tưới nước.` | Sinh hoạt |
