---
husband: husband_01
level: 3
---

> **Superseded (2027-01-02):** strikes, tries counters and the caught game over are removed. PIN entry is unlimited. A wrong confrontation answer only lowers the stars of the win (0 mistakes = 3, 1 = 2, 2 or more = 1). There is no game over. Ignore text below that says otherwise.

# Dữ liệu Điện thoại Chi tiết - Màn 3: Chiếc đồng hồ 300k

> **Mốc thời gian**: Màn 3 diễn ra năm 2027. Ngày không ghi năm trong khoảng 19/10-30/10 là năm 2027; chuyện 15/10, 17/10 của Hương là năm 2026. Đơn quà Shopoo cho chị Oanh trong game là đơn 8/3/2027 mang từ Màn 2. Dữ liệu trong game thắng khi khác tài liệu.

> **Mục đích**: Đặc tả nội dung cho 10 ứng dụng mở khóa của Màn 3 (`case_03`, thời điểm `23:10` Thứ Bảy `30/10/2027`), đảm bảo đồng bộ 100% với `src/data/cases/husband_01/level_03/apps/*.json`.

---

## 1. `internet-messaging` (Zola)
- **Tab `Ưu tiên` (`threads`)**:
  - **`thread_l3_wife` (Vợ)**:
    - `21:18` Vợ: *"Anh ơi hơn 9 giờ rồi vẫn chưa xong à? Lần trước anh cũng bảo họp rồi nói dối em đấy. Anh quay cho em cái video tại văn phòng xem có thật đang OT không đi!"*
    - `21:25` Thịnh (`msg_l3_wife_video`, `type: "video"`, `videoAsset: "office-server-clip"`): *"Vợ đa nghi quá, anh đang ngồi OT đêm một mình tại công ty tới 11h đây này. Em cứ ăn cháo rồi nghỉ sớm đi nhé, mai anh mua yến sào bù ❤️"*
    - `21:27` Vợ: *"Thôi được rồi, anh làm xong thì về sớm nhé."*
    - `23:06` Thịnh: *"Anh về tới sảnh rồi vợ ơi."*
  - **`thread_l3_hong` (Hồng Emerald)**, **`thread_l3_vuong` (Vượng Coin)**, **`thread_l3_phong` (Phòng Chứng Khoán)**, **`thread_l3_nhom95` (Nhóm Bạn 95 - Linh Yoyo)**, **`thread_l3_laptop` (Hội Tư Vấn Laptop - Trang Bịp, Bách Chut)**: giữ nguyên tuyến bẫy vô tội giải oan.
- **Tab `Khác` (`otherThreads`)**:
  - **`thread_l3_oanh` (`0909 888 999`)** - **khóa PIN `3010` (`lockChallengeId: "lock_zola_chat"`)**, ẩn nội dung preview ở danh sách cho tới khi mở khóa, `systemBanner: "Người lạ chưa kết bạn - Tin nhắn tự xóa sau 24 giờ đang bật"`:
    - `15:45` Them: *"Chị chuyển thêm vào tài khoản phụ rồi nhé. Chiều ghé lấy món hôm trước để tối nay đeo cho hợp đồ."*
    - `16:32` Me: *"Em lấy xong rồi ạ, đẹp quá chị ơi em chụp lại cất kỹ rồi. Tối nay em báo ở nhà bận việc."*
    - `17:50` Them (`msg_l3_oanh_03`): *"Ừ, 19h qua chỗ cũ ăn tối mừng sinh nhật chị nhé. Nhớ đừng lưu số chị vào máy."*
    - `22:55` Them: *"Em về tới nơi chưa? Chiếc hồi chiều đeo hợp với em lắm."* (unread: 1)
- **Danh bạ Zola (`contacts`)**: Không chứa `0909 888 999` / Trần Kiều Oanh.

## 2. `photos` (Thư viện Ảnh & Video - 2 Tab `Thư viện` | `Album ẩn`)
- **Tab `Thư viện` (`album_l3_recent`)**:
  - **`video_office_ot`** (`IMG_9812.MOV`, `isVideo: true`, `videoAssetKey: "demo_office_clip"`): `timestamp: "30/10/2027 18:12"`, khung hình `0:08` lướt qua monitor phụ hiển thị **`18:12`**, `locationTag: "Văn phòng Technosoft - 28 Duy Tân"`.
  - 4 ảnh sinh hoạt (`photo_001`..`photo_004`).
- **Tab `Album ẩn` (`album_hidden`, khóa PIN `3010`, `challengeId: "lock_photos"`)**:
  - **`photo_l3_watch_purchase`** (`IMG_9805.HEIC`, `clueRefId: "CLUE-PHOT-WATCH-L2"`, asset `photos-level2-luxury-watch.webp`): Ảnh Thịnh chụp chiếc đồng hồ Thụy Sĩ tại tiệm `Đồng hồ Hải Triều - Cầu Giấy` lúc `30/10/2027 16:25` kèm tem giá **`18.500.000đ`**.

## 3. `ride-hailing` (Grap - Bản đồ Cầu Giấy)
- **`trip_l3_01`** (`GrapCar - 4 chỗ`, `30/10/2027 19:00`, `42.000đ`, `completed`):
  - Pickup: `Technosoft · 28 Duy Tân` (`dt_minhan`)
  - Dropoff: `Indochina Plaza · 241 Xuân Thủy` (`iph_241`)
  - `driverNote`: `"Đỗ sảnh tháp Đông Indochina Plaza 241 Xuân Thủy giúp mình nhé bác tài."`
- **`trip_l3_02`** (`GrapCar - 4 chỗ`, `30/10/2027 22:55`, `54.000đ`, `completed`):
  - Pickup: `Indochina Plaza · 241 Xuân Thủy` (`iph_241`)
  - Dropoff: `Chung cư An Bình` (`an_binh`)
  - `driverNote`: `"Đón sảnh tháp Đông Indochina Plaza 241 Xuân Thủy, về thẳng sảnh CT2 An Bình (tới nơi lúc 23:10)."`
- Các chuyến sinh hoạt khác: `30/10 08:15` (An Bình -> 28 Duy Tân), `29/10 18:20` (28 Duy Tân -> An Bình).

## 4. `team-collaboration` và `professional-network`
- Khóa xám ở Màn 3.

## 5. `personal-notes` (Ghi chú)
- `note_l3_01` (`"Note nhanh"`): `"- Trả tiền ăn nhóm 95\n- Pass mấy chỗ giấu: đổi hết sang BD chị (4 số) cho đỡ quên\n- Xóa lịch sử tìm kiếm trước khi về"` (viết tắt kín kẽ, không nhắc tên app GeeMail; nhường phần dẫn đường cho Giác quan thứ 6).
- `note_l3_02`: `(xem dữ liệu `level_03`)`.
- `note_l3_03`: `"Tổng kết đầu tư tháng 10"` (lỗ coin + chứng khoán 18 triệu).

## 6. `email` (GeeMail - Khung Văn bản Hành chính)
- **`email_l3_01`** (`oanh.tran@anphatholdings.vn`, `19/10/2027 10:00`):
  - Đính kèm khung tài liệu chuẩn thể thức văn bản hành chính Việt Nam (`CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM` / `Độc lập - Tự do - Hạnh phúc`), Số **`HĐ-AP-2027-8386`**, căn cứ pháp lý, phần **BÊN A - BÊN TRẢ TIỀN MUA DỊCH VỤ**:
    - Đơn vị: Công ty Cổ phần Đầu tư An Phát Holdings
    - Đại diện: **Bà Trần Kiều Oanh** (Phó Tổng Giám Đốc)
    - Ngày sinh: **`30/10/1983`** (-> PIN Album Ẩn `3010` & ngày sinh nhật)
    - Số CCCD: `001183024689`
    - SĐT: **`0909 888 999`**
    - Địa chỉ cư trú: **`Indochina Plaza Hanoi (IPH), 241 Xuân Thủy, Cầu Giấy, Hà Nội`**
    - Giá trị hợp đồng: **`3.000.000đ/tháng`**
- **`email_l3_02`**: Hồng Emerald tặng voucher gội đầu dưỡng sinh.
- **`email_l3_03`**: Hóa đơn điện EVN Hà Nội.

## 7. `banking` (Techcornbank)
- **Tài khoản chính (`transactions`)**: số dư `8.980.000 đ`; lương, Hồng Emerald (`+3.5tr`), Linh Yoyo (`+2tr`), Vượng Coin (`-10tr`), Phòng CK (`-8tr`), Thu Hương (`+1.000đ` và `-1.000đ`), yến sào, quà Shopoo, nộp lương cho vợ.
- **Thẻ phụ Techcornbank (`sub_account_02`, khóa PIN `3010`, `lock_banking_sub`)**: STK `1903 8866 5522`, số dư `16.700.000 đ`.

| Thời điểm | Số tiền | Nội dung |
|---|---|---|
| 20/10 20:15 | `+12.000.000 đ` | TRAN KIEU OANH: Cam on em 20/10 vui ve |
| 25/10 19:40 | `+10.000.000 đ` | TRAN KIEU OANH: Mua do mac di tiec cung chi |
| 25/10 20:15 | `-6.800.000 đ` | Thanh toan the vest nam |
| 30/10 15:40 | `+20.000.000 đ` | TRAN KIEU OANH: Gui em chuan bi toi sinh nhat chi |
| 30/10 16:25 | `-18.500.000 đ` | Thanh toan POS dong ho Thuy Si |

## 8. `phone` (Điện thoại)
- **Danh bạ (`contacts`)**: **Không có** số `0909 888 999` / Trần Kiều Oanh.
- **Nhật ký cuộc gọi (`calls`)**: Số trần **`0909 888 999`** gọi đi `30/10 18:55` (48s) trước khi đi Indochina Plaza, và gọi đến `30/10 16:35` (72s) sau khi mua đồng hồ.

## 9. `messages` (Tin nhắn SMS)
- SMS sinh hoạt: BQL CT2 An Bình, EVN Hà Nội. Không có SMS mua đồng hồ.

## 10. `ecommerce` (Shopoo)
- **`order_l3_01`** (`20/10/2027`): Set quà 20/10 khăn lụa + nến thơm (`1.850.000đ`), người nhận `Chị Oanh`, SĐT `0909 888 999`, địa chỉ `Indochina Plaza Hanoi (IPH), 241 Xuân Thủy, Cầu Giấy, Hà Nội`.
- **Chat shop `shopchat_l3_01`**: Thịnh nhờ ghi thiệp "Chúc chị 20/10 luôn rạng rỡ", giao sảnh Indochina Plaza, gọi `0909 888 999`.
- **`order_l3_02`** (`27/10/2027`): Yến sào gửi `Trần Minh Thư` tại `Chung cư An Bình`.

## 11. `web-browser` (Safali)
- `hist_l3_01` (`30/10 16:50`): *"Đồng hồ Thụy Sĩ và hàng fake 300k khác nhau chỗ nào?"*
- `hist_l3_02` (`30/10 17:15`): *"Phú bà U45 thích đàn ông nói chuyện kiểu gì?"*
- `hist_l3_03` (`28/10 21:00`): *"Yến sào loại nào tốt loại nào ngon?"*
- Tab đang mở: `tab_l3_01` (so đồng hồ thật và fake), `tab_l3_02` (yến sào).
- `hist_l3_04` (`26/10 11:30`): *"Cách cắt lỗ coin khi đu đỉnh và kẹt sàn chứng khoán"*

## Thay đổi khi chuyển thành Màn 3

Câu chuyện này là Màn 3 (`case_03`, 3 lượt nghi ngờ), tiếp nối Màn 2. SSOT cho phần thay đổi: mục 7 và mục 9 (Màn 3) của [LEVEL_2_SCRIPT](../../../plans/LEVEL_2_SCRIPT.md). Dữ liệu thật: `src/data/cases/husband_01/level_03/`. Nếu bảng ở trên khác dữ liệu, dữ liệu đúng.
