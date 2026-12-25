---
husband: husband_01
level: 2
---

# Dữ liệu Điện thoại Chi tiết - Màn 2: Sugar Baby của Phú bà

> **Mục đích**: Đặc tả nội dung cho 11 ứng dụng mở khóa của Màn 2 (`case_02`, thời điểm `23:10` Thứ Sáu `30/10/2026`), đảm bảo đồng bộ 100% với `src/data/cases/husband_01/level_02/apps/*.json`.

---

## 1. `internet-messaging` (Zola)
- **Tab `Ưu tiên` (`threads`)**:
  - **`thread_l2_wife` (Vợ)**:
    - `21:18` Vợ: *"Anh ơi hơn 9 giờ rồi vẫn chưa xong à? Lần trước anh cũng bảo họp rồi nói dối em đấy. Anh quay cho em cái video tại văn phòng xem có thật đang OT không đi!"*
    - `21:25` Thịnh (`msg_l2_wife_video`, `type: "video"`, `videoAsset: "office-server-clip"`): *"Vợ bầu đa nghi quá, anh đang ngồi OT đêm một mình tại công ty với Nam Dev tới 11h đây này. Em cứ ăn cháo rồi nghỉ sớm đi nhé, mai anh mua yến sào bù ❤️"*
    - `21:27` Vợ: *"Thôi được rồi, anh làm xong thì về sớm nhé."*
    - `23:06` Thịnh: *"Anh về tới sảnh rồi vợ ơi."*
  - **`thread_l2_hong` (Hồng Emerald)**, **`thread_l2_vuong` (Vượng Coin)**, **`thread_l2_phong` (Phòng Chứng Khoán)**, **`thread_l2_nhom95` (Nhóm Bạn 95 - Linh Yoyo)**, **`thread_l2_laptop` (Hội Tư Vấn Laptop - Trang Bịp, Bách Chut)**: giữ nguyên tuyến bẫy vô tội giải oan.
- **Tab `Khác` (`otherThreads`)**:
  - **`thread_l2_oanh` (`0909 888 999`)** - **khóa PIN `3010` (`lockChallengeId: "lock_zola_chat"`)**, ẩn nội dung preview ở danh sách cho tới khi mở khóa, `systemBanner: "Người lạ chưa kết bạn - Tin nhắn tự xóa sau 24 giờ đang bật"`:
    - `15:45` Them: *"Chị gửi thêm vào chỗ cũ rồi nhé. Chiều ghé lấy món hôm trước để tối nay đeo cho hợp đồ."*
    - `16:32` Me: *"Em lấy xong rồi ạ, đẹp quá chị ơi em chụp lại cất kỹ rồi. Tối nay em báo ở nhà bận việc."*
    - `17:50` Them (`msg_l2_oanh_03`): *"Ừ, 19h qua chỗ cũ ăn tối mừng sinh nhật chị nhé. Nhớ đừng lưu số chị vào máy."*
    - `22:55` Them: *"Em về tới nơi chưa? Nhớ cất kỹ món chiều nay không lại rắc rối."* (unread: 1)
- **Danh bạ Zola (`contacts`)**: Không chứa `0909 888 999` / Trần Kiều Oanh.

## 2. `photos` (Thư viện Ảnh & Video - 2 Tab `Thư viện` | `Album ẩn`)
- **Tab `Thư viện` (`album_l2_recent`)**:
  - **`video_office_ot`** (`IMG_9812.MOV`, `isVideo: true`, `videoAssetKey: "demo_office_clip"`): `timestamp: "30/10/2026 18:12"`, khung hình `0:08` lướt qua monitor phụ hiển thị **`18:12`**, `locationTag: "Văn phòng Technosoft - 28 Duy Tân"`.
  - 4 ảnh sinh hoạt (`photo_001`..`photo_004`).
- **Tab `Album ẩn` (`album_hidden`, khóa PIN `3010`, `challengeId: "lock_photos"`)**:
  - **`photo_l2_watch_purchase`** (`IMG_9805.HEIC`, `clueRefId: "CLUE-PHOT-WATCH-L2"`, asset `photos-level2-luxury-watch.webp`): Ảnh Thịnh chụp chiếc đồng hồ Thụy Sĩ tại tiệm `Đồng hồ Hải Triều - Cầu Giấy` lúc `30/10/2026 16:25` kèm tem giá **`18.500.000đ`**.

## 3. `ride-hailing` (Grap - Bản đồ Cầu Giấy)
- **`trip_l2_01`** (`GrapCar - 4 chỗ`, `30/10/2026 19:00`, `42.000đ`, `completed`):
  - Pickup: `Technosoft · 28 Duy Tân` (`dt_minhan`)
  - Dropoff: `Indochina Plaza · 241 Xuân Thủy` (`iph_241`)
  - `driverNote`: `"Đỗ sảnh tháp Đông Indochina Plaza 241 Xuân Thủy giúp mình nhé bác tài."`
- **`trip_l2_02`** (`GrapCar - 4 chỗ`, `30/10/2026 22:55`, `54.000đ`, `completed`):
  - Pickup: `Indochina Plaza · 241 Xuân Thủy` (`iph_241`)
  - Dropoff: `Chung cư An Bình` (`an_binh`)
  - `driverNote`: `"Đón sảnh tháp Đông Indochina Plaza 241 Xuân Thủy, về thẳng sảnh CT2 An Bình (tới nơi lúc 23:10)."`
- Các chuyến sinh hoạt khác: `30/10 08:15` (An Bình -> 28 Duy Tân), `29/10 18:20` (28 Duy Tân -> An Bình).

## 4. `team-collaboration` (Tim)
- Kênh **`#server-ops`** (`ch_server_ops`): `18:05` Nam Dev cho cả team nghỉ sớm, `18:06` Thịnh xác nhận `"Ok ông 👍"`.
- Kênh **`#hr-announcements`** (`ch_hr`): `25/10` thông báo Thu Hương chuyển chi nhánh TP.HCM.
- Kênh **`#general-dev`** (`ch_general`): tin sinh hoạt sprint.

## 5. `personal-notes` (Ghi chú)
- `note_l2_01` (`"Note nhanh"`): `"- Trả tiền ăn nhóm 95\n- Pass mấy chỗ giấu: đổi hết sang BD chị (4 số) cho đỡ quên\n- Xóa lịch sử tìm kiếm trước khi về"` (viết tắt kín kẽ, không nhắc tên app GeeMail; nhường phần dẫn đường cho Giác quan thứ 6).
- `note_l2_02`: `"Đồ bầu cho Thư (tuần 8)"`.
- `note_l2_03`: `"Tổng kết đầu tư tháng 10"` (lỗ coin + chứng khoán 18 triệu).

## 6. `email` (GeeMail - Khung Văn bản Hành chính)
- **`email_l2_01`** (`oanh.tran@anphatholdings.vn`, `19/10/2026 10:00`):
  - Đính kèm khung tài liệu chuẩn thể thức văn bản hành chính Việt Nam (`CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM` / `Độc lập - Tự do - Hạnh phúc`), Số **`HĐ-AP-2026-8386`**, căn cứ pháp lý, phần **BÊN A - BÊN TRẢ TIỀN MUA DỊCH VỤ**:
    - Đơn vị: Công ty Cổ phần Đầu tư An Phát Holdings
    - Đại diện: **Bà Trần Kiều Oanh** (Phó Tổng Giám Đốc)
    - Ngày sinh: **`30/10/1983`** (-> PIN Album Ẩn `3010` & ngày sinh nhật)
    - Số CCCD: `001183024689`
    - SĐT: **`0909 888 999`**
    - Địa chỉ cư trú: **`Indochina Plaza Hanoi (IPH), 241 Xuân Thủy, Cầu Giấy, Hà Nội`**
    - Giá trị hợp đồng: **`3.000.000đ/tháng`**
- **`email_l2_02`**: Hồng Emerald tặng voucher gội đầu dưỡng sinh mẹ bầu.
- **`email_l2_03`**: Hóa đơn điện EVN Hà Nội.

## 7. `banking` (Techcornbank)
- **Tài khoản chính (`transactions`)**: Giữ đủ các giao dịch lương, bẫy Hồng Emerald (`+3.5tr`), Linh Yoyo (`+2tr`), Vượng Coin (`-10tr`), Phòng CK (`-8tr`), Thu Hương (`+1.000đ` & `-1.000đ`).
- **Hũ Quỹ Ngoài (`vault_secret_02`, MỞ SẴN - không khóa PIN)**:
  - Tên: `"Hũ Quỹ Ngoài (Dự án VIP)"`, số dư **`32.000.000 đ`**.
  - 3 khoản nộp từ `TRAN KIEU OANH`:
    1. `30/10/2026 15:40`: `+10.000.000 đ` - `"TRAN KIEU OANH: Them tien mua dong ho mac sinh nhat chi"`
    2. `25/10/2026 19:40`: `+10.000.000 đ` - `"TRAN KIEU OANH: Tien mua vest mac di an cung chi"`
    3. `20/10/2026 20:15`: `+12.000.000 đ` - `"TRAN KIEU OANH: Thuong cho be cung code gioi"`

## 8. `phone` (Điện thoại)
- **Danh bạ (`contacts`)**: **Không có** số `0909 888 999` / Trần Kiều Oanh.
- **Nhật ký cuộc gọi (`calls`)**: Số trần **`0909 888 999`** gọi đi `30/10 18:55` (48s) trước khi đi Indochina Plaza, và gọi đến `30/10 16:35` (72s) sau khi mua đồng hồ.

## 9. `messages` (Tin nhắn SMS)
- SMS sinh hoạt: BQL CT2 An Bình, EVN Hà Nội (không có SMS mua đồng hồ để giữ nguyên giá trị phá khóa Album Ẩn trong Photos).

## 10. `ecommerce` (Shopoo)
- **`order_l2_01`** (`20/10/2026`): Set quà 20/10 khăn lụa + nến thơm (`1.850.000đ`), người nhận `Chị Oanh`, SĐT `0909 888 999`, địa chỉ `Indochina Plaza Hanoi (IPH), 241 Xuân Thủy, Cầu Giấy, Hà Nội`.
- **`order_l2_02`** (`27/10/2026`): Yến sào mẹ bầu gửi `Trần Minh Thư` tại `Chung cư An Bình`.

## 11. `web-browser` (Safali)
- `hist_l2_01` (`30/10 16:50`): *"Cách giấu đồng hồ đắt tiền để vợ tưởng hàng fake 300k"*
- `hist_l2_02` (`30/10 17:15`): *"Phú bà U45 thích đàn ông nói chuyện kiểu gì?"*
- `hist_l2_03` (`28/10 21:00`): *"Yến sào loại nào tốt cho mẹ bầu 8 tuần?"*
- `hist_l2_04` (`26/10 11:30`): *"Cách cắt lỗ coin khi đu đỉnh và kẹt sàn chứng khoán"*
