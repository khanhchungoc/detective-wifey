---
husband: husband_01
level: 3
---

> **Superseded (2027-01-02):** strikes, tries counters and the caught game over are removed. PIN entry is unlimited. A wrong confrontation answer only lowers the stars of the win (0 mistakes = 3, 1 = 2, 2 or more = 1). There is no game over. Ignore text below that says otherwise.

# Storyboard & Sơ đồ Pháp y - Màn 3: Chiếc đồng hồ 300k

> **Mốc thời gian**: Màn 3 diễn ra năm 2027. Ngày không ghi năm trong khoảng 19/10-30/10 là năm 2027; chuyện 15/10, 17/10 của Hương là năm 2026. Đơn quà Shopoo cho chị Oanh trong game là đơn 8/3/2027 mang từ Màn 2. Dữ liệu trong game thắng khi khác tài liệu.

> **Thẩm quyền Tác giả**: Kế thừa hồ sơ gốc tại [husband-profile.md](husband-profile.md) và [friend-aliases.md](../friend-aliases.md). Tài liệu này định nghĩa nhân khẩu học của các nghi phạm, kịch bản tương tác theo dòng thời gian (Storyboard), sơ đồ Timeline và sơ đồ mạng lưới Manh mối - Nghi phạm cho **Màn 3 (`case_03`)**, đồng bộ cùng [level-03.md](level-03.md) và [level-03-phone-data.md](level-03-phone-data.md).

---

## 0. Ý tưởng Màn chơi (Design Pitch)

- **Tiếp nối hậu kết Màn 1**: Sau Màn 2 (đêm 20/10/2027). Tin chuyển khoản `+1.000 đ` của Nguyễn Thị Thu Hương ở hậu kết Màn 1 trở thành bẫy người cũ: thực tế Thịnh đã chuyển trả `1.000 đ` dứt khoát từ 17/10 và Hương đã chuyển vào TP.HCM từ 15/03/2027 (Màn 2).
- **Cú lật chủ đề ("Sugar Baby của Phú bà")**: Thịnh nộp 90% lương cho vợ, lại thua lỗ `18.000.000đ` tiền riêng khi theo bạn bè (`Vượng Coin`, `Phòng Chứng Khoán`) lướt sóng. Khi nhận hợp đồng freelance bảo trì server `3.000.000đ/tháng` cho **Bà Trần Kiều Oanh (44 tuổi, sinh `30/10/1983`, Phó TGĐ An Phát Holdings)**, thấy bà Oanh vung tiền thưởng và cho tiền mua đồ hiệu quá dễ, Thịnh giấu vợ làm "Sugar Baby" nhận chu cấp vào Thẻ phụ Techcornbank.
- **Chiêu trò nâng cấp (10/12 app, 3 chỗ khóa chung PIN `3010`)**:
  1. **Không lưu danh bạ (`Zola` tab `Khác` + `Điện thoại`)**: Rút kinh nghiệm Màn 1, Thịnh không lưu tên giả trong danh bạ nữa. Cuộc chat tự xóa 24h nằm trong tab **`Khác`** (`otherThreads`) của `Zola` dưới dạng số lạ **`0909 888 999`**, còn `Điện thoại` chỉ có lịch sử gọi đi/đến số trần `0909 888 999` (không có trong danh bạ).
  2. **Hợp đồng Văn bản & một PIN cho ba chỗ khóa**: `Ghi chú` viết "đổi hết sang BD chị (4 số)". Hợp đồng `HĐ-AP-2027-8386` trên `GeeMail` ghi Bên A bà **Trần Kiều Oanh**, sinh **`30/10/1983`** (PIN **`3010`** và lý do tối `30/10` đi mừng sinh nhật), SĐT `0909 888 999`, `Indochina Plaza Hanoi (IPH), 241 Xuân Thủy`, STK Bên B `1903 8866 5522`. PIN mở Album Ẩn, chat ẩn Zola và Thẻ phụ.
  3. **Thẻ phụ (`Techcornbank`) và ảnh đồng hồ (`Photos`)**: Thẻ phụ STK `1903 8866 5522` nhận tổng `42.000.000đ` từ `TRAN KIEU OANH`, chi `18.500.000đ` tại Hải Triều. Album Ẩn có ảnh đồng hồ kèm tem giá; `Safali` có lịch sử so đồng hồ Thụy Sĩ với "hàng fake 300k".
  4. **Video OT giả và bản đồ Grap**: Thịnh quay sẵn clip văn phòng lúc **`18:12`**, `19:00` đi `GrapCar` từ `28 Duy Tân` sang `Indochina Plaza · 241 Xuân Thủy`. Vợ đợi lâu nên lúc `21:18` ép quay video; `21:25` Thịnh gửi lại clip 18:12. `22:55` về, tới nhà `23:10`.

---

## 1. Hồ sơ Nhân khẩu học Nghi phạm & Nhân vật Trong Màn

| ID Nhân vật / Nghi phạm | Họ tên Thật | Tuổi & Giới tính | Nghề nghiệp & Nhân khẩu học | Xưng hô với Thịnh | Hiển thị ban đầu | Vai trò |
|---|---|---|---|---|---|---|
| `suspect_01` | Trần Kiều Oanh | 44 tuổi (sinh `30/10/1983`), Nữ | Phó TGĐ An Phát Holdings, ở Indochina Plaza (IPH), 241 Xuân Thủy, Cầu Giấy | Thịnh `em`, gọi `chị` | `Số lạ 0909 888 999` (không lưu danh bạ) | **Kẻ chủ mưu (Culprit - Sugar Mommy)** |
| `suspect_02` | Ngọc Bích Hồng | 34 tuổi, Nữ | Chủ chuỗi Cafe & Spa, nhà siêu giàu | Thịnh `em`, gọi `chị` | `Hồng Emerald` | Bẫy Sugar Mommy #1 (Vô tội) |
| `suspect_03` | Nguyễn Thị Thu Hương | 26 tuổi, Nữ | Marketing Executive (ở chi nhánh TP.HCM từ 15/03/2027) | `anh` - `em` | `Nguyễn Thị Thu Hương` | Bẫy người cũ Màn 1 (Vô tội) |
| `suspect_04` | Hồng Trang | 27 tuổi, Nữ | Nhà giàu, quê Vinh, độc thân | Thịnh `anh`, gọi `em` | `Trang Bịp` | Bẫy nghi ngờ (Vô tội) |
| `suspect_05` | Linh | 31 tuổi, Nữ | Kế toán, bạn cùng tuổi nhóm 95 | `bà` - `tôi` | `Linh Yoyo` | Bẫy chuyển khoản (Vô tội) |
| `suspect_06` | Lương Ngọc Vượng | 34 tuổi, Nam | IT, "Coin thủ" | Thịnh `em`, gọi `anh` | `Vượng Coin` | Bẫy dòng tiền `18tr` & Động cơ túng tiền (Vô tội) |

> **Phân tách Chân dung Avatar (`ContactAvatar`)**: `suspect_01` Trần Kiều Oanh (`avatarIndex: 29`, `src/shared/assets/tran-kieu-oanh-avatar.webp`) chụp trong quán cà phê sang trọng nội thất gỗ ấm & cà phê; `suspect_03` Nguyễn Thị Thu Hương (`avatarIndex: 15`, `src/shared/assets/nguyen-thi-thu-huong-avatar.webp`) chụp selfie kiểu Gen Z ngoài sân văn phòng kính hiện đại nhiều cây xanh và nắng chiều để tránh trùng bối cảnh giữa hai màn.

---

## 2. Kịch bản Tương tác Theo Dòng thời gian (Chronological Storyboard)

*D-Day = Thứ Bảy 30/10/2027 (đúng sinh nhật bà Trần Kiều Oanh), kiểm tra máy lúc `23:10`.*

| ID | Thời điểm | Chồng tương tác với ai | Diễn biến chính | App (`appId`) | Bản ghi / Manh mối |
|---|---|---|---|---|---|
| `ACT-01` | 15/10 23:55 | Thu Hương | Nhận `+1.000đ` từ `NGUYEN THI THU HUONG`: `"Anh chan so em that a?"` (hậu kết Màn 1) | `banking` | `tx_l3_huong_in` |
| `ACT-02` | 17/10 08:15 | Thu Hương | Thịnh chuyển trả `-1.000đ` ghi `"Dung lam phien gia dinh toi nua"` | `banking` | `tx_l3_huong_out` |
| `ACT-03` | 18/10 14:20 | Vượng Coin & Phòng CK | Thịnh chuyển `10tr` vào coin và `8tr` nạp chứng khoán; cả hai đều thua lỗ nặng | `banking`, `internet-messaging` | `tx_l3_vuong`, `tx_l3_phong` |
| `EVT-01` | 19/10 10:00 | Trần Kiều Oanh | Nhận email kèm hợp đồng `HĐ-AP-2027-8386`: Bên A **Trần Kiều Oanh**, sinh **`30/10/1983`**, SĐT **`0909 888 999`**, địa chỉ **`Indochina Plaza Hanoi (IPH), 241 Xuân Thủy`**, `3.000.000đ/tháng` qua STK `1903 8866 5522` | `email` | `email_l3_01` (`CLUE-MAIL-01`) |
| `EVT-02` | Trước D-Day | Tự ghi chú | Ghi chú nhanh: đổi mã các chỗ giấu sang "BD chị (4 số)" | `personal-notes` | `note_l3_01` (`CLUE-NOTE-01`) |
| `EVT-03` | 20/10 11:20 | Shopoo | Đặt set quà 20/10 gửi tới `Indochina Plaza Hanoi (IPH), 241 Xuân Thủy`, SĐT `0909 888 999` | `ecommerce` | `order_l3_01` (`CLUE-POSH-07`) |
| `EVT-04` | 20/10 - 25/10 | Trần Kiều Oanh | Thẻ phụ nhận `+12.000.000đ` (`"Cam on em 20/10 vui ve"`) và `+10.000.000đ` (`"Mua do mac di tiec cung chi"`); chi `6.800.000đ` mua vest | `banking` | `sub_account_02` (`CLUE-BANK-08`) |
| `ACT-04` | 26/10 10:00 | Thu Hương | Hương chuyển `+1.000đ`: "Tron mot nam bi anh chan. Em o SG van on"; danh bạ ghi đã chuyển chi nhánh | `banking`, `phone` | `tx_l3_huong_sg`, `contact_011` |
| `ACT-05` | 29/10 - 30/10 | Hồng Emerald, Linh Yoyo, Trang Bịp | Các bẫy vô tội giải oan hoàn toàn (cài POS + voucher gội đầu; trả tiền nhậu nhóm 95; tư vấn laptop cùng Bách Chut) | `banking`, `internet-messaging`, `email` | `tx_l3_hong`, `tx_l3_linh`, `thread_l3_laptop` |
| `EVT-05` | D 15:40 - 15:45 | Trần Kiều Oanh | Chuyển `+20.000.000đ` (`"Gui em chuan bi toi sinh nhat chi"`, tổng `42.000.000đ`); nhắn Zola tab `Khác` bảo lấy món để tối đeo | `banking`, `internet-messaging` | `sub_account_02`, `thread_l3_oanh` |
| `EVT-06` | D 16:25 - 16:32 | Tiệm đồng hồ | Quẹt Thẻ phụ `18.500.000đ` tại Hải Triều, chụp ảnh đồng hồ kèm tem giá vào **Album Ẩn**; nhắn bà Oanh đã lấy xong | `banking`, `photos`, `internet-messaging` | `tx_l3_sub_watch`, `photo_l3_watch_purchase` (`CLUE-PHOT-WATCH-L2`), `msg_l3_oanh_02` |
| `EVT-07` | D 16:50 - 17:15 | Safali | Tìm *"Đồng hồ Thụy Sĩ và hàng fake 300k khác nhau chỗ nào?"* và *"Phú bà U45 thích đàn ông nói chuyện kiểu gì?"* | `web-browser` | `hist_l3_01`, `hist_l3_02` (`CLUE-BROW-06`) |
| `EVT-08` | D 18:12 | Tự quay video | Quay sẵn clip văn phòng tối trời (monitor phụ hiện `18:12`) | `photos` | `video_office_ot` |
| `EVT-09` | D 16:35 - 19:00 | Số lạ và GrapCar | Nhận gọi (72s) lúc 16:35, gọi đi (48s) lúc 18:55, đi `GrapCar` từ `28 Duy Tân` sang `Indochina Plaza · 241 Xuân Thủy` | `phone`, `ride-hailing` | `call_l3_02`, `call_l3_01`, `trip_l3_01` (`CLUE-GRAP-04`) |
| `EVT-10` | D 21:18 - 21:25 | Vợ | Vợ đợi lâu và nhớ tiền sử nói dối Màn 1 nên ép Thịnh quay video tại văn phòng; lúc `21:25` Thịnh gửi lại clip quay từ `18:12` | `internet-messaging` | `msg_l3_wife_video` (`CLUE-ZOLA-13`) |
| `EVT-11` | D 22:55 - 23:10 | GrapCar và số lạ | Đi `GrapCar` về `Chung cư An Bình`; số lạ khen "chiếc hồi chiều" | `ride-hailing`, `internet-messaging` | `trip_l3_02`, `msg_l3_oanh_04` |

---

## 3. Sơ đồ Dòng thời gian Cốt truyện & Dấu vết Ứng dụng

```mermaid
flowchart TD
  T1["15/10 - 18/10<br/>Hương nhắn 1.000đ, Thịnh trả lại; thua coin và chứng khoán<br/>banking"]
  T2["19/10<br/>Hợp đồng HĐ-AP-2027-8386<br/>email"]
  T3["20/10 - 25/10<br/>Quà Shopoo; Thẻ phụ nhận tiền, mua vest<br/>ecommerce, banking"]
  T4["D 15:40 - 16:32<br/>Nhận 20tr, mua đồng hồ, chụp ảnh<br/>banking, photos, internet-messaging"]
  T5["D 16:50 - 18:12<br/>So đồng hồ thật và fake; quay sẵn video<br/>web-browser, photos"]
  T6["D 18:55 - 19:00<br/>Gọi số lạ, đi Grap tới Indochina Plaza<br/>phone, ride-hailing"]
  T7["D 21:18 - 21:25<br/>Vợ ép quay video; gửi clip cũ<br/>internet-messaging"]
  T8["D 22:55 - 23:10<br/>Số lạ dặn giấu giá; về nhà<br/>internet-messaging, ride-hailing"]
  T1 --> T2 --> T3 --> T4 --> T5 --> T6 --> T7 --> T8
```

---

## 4. Sơ đồ Mạng lưới Nghi phạm -> Vỏ bọc -> Ứng dụng -> Nút Manh mối

```mermaid
flowchart LR
  subgraph ALL_SUSPECTS ["1. NGHI PHẠM"]
    S1["node_suspect_01<br/>Trần Kiều Oanh<br/>Kẻ chủ mưu"]
    S2["Hồng Emerald, Thu Hương, Trang Bịp,<br/>Linh Yoyo, Vượng Coin<br/>(vô tội)"]
  end

  subgraph ALIASES ["2. VỎ BỌC & ĐỊNH DANH"]
    N["Số lạ 0909 888 999<br/>(không lưu danh bạ)"]
    O["Tên thật trong hợp đồng và đơn quà"]
    I["Tên trong danh bạ"]
  end

  subgraph APPS ["3. ỨNG DỤNG"]
    Chat["internet-messaging"]
    Phone["phone"]
    Mail["email"]
    Shop["ecommerce"]
    Bank["banking"]
    Photos["photos"]
    Grap["ride-hailing"]
    Web["web-browser"]
  end

  subgraph CLUE_NODES ["4. NÚT MANH MỐI"]
    Z["node_l3_zola_oanh"]
    P["node_l3_phone_unknown"]
    E["node_l3_email_contract"]
    G["node_l3_shopoo_gift"]
    A["node_l3_sub_account"]
    W["node_l3_photo_watch"]
    B["node_l3_browser_watch"]
    V["node_l3_zola_wife_video"]
    R["node_l3_grap_trip"]
    C["node_l3_photo_video"]
  end

  S1 --> N
  S1 --> O
  S2 --> I
  N --> Chat
  N --> Phone
  O --> Mail
  O --> Shop
  I --> Bank
  Chat --> Z
  Chat --> V
  Phone --> P
  Mail --> E
  Shop --> G
  Bank --> A
  Photos --> W
  Photos --> C
  Grap --> R
  Web --> B

  Z <==>|"evidence_l3_identity: edge_l3_sg1_mask"| E
  Z <==>|"evidence_l3_identity: edge_l3_sg1_mask_shopoo"| G
  P <==>|"evidence_l3_identity: edge_l3_sg1_mask_phone"| E
  P <==>|"evidence_l3_identity: edge_l3_sg1_mask_phone_shopoo"| G
  E <==>|"evidence_l3_sub_account: edge_l3_sg2_subaccount"| A
  W <==>|"evidence_l3_watch_message: edge_l3_sg3_gift"| Z
  V <==>|"evidence_l3_video_grap: edge_l3_sg4_alibi"| R
  Z -.->|"edge_l3_zola_phone"| P
  G -.->|"edge_l3_shopoo_email"| E
  W -.->|"evidence_l3_watch_payment: edge_l3_watch_subaccount"| A
  W -.->|"evidence_l3_watch_search: edge_l3_watch_browser"| B
  V -.->|"evidence_l3_video_time: edge_l3_video_time"| C
  C -.->|"edge_l3_grap_photo_video"| R
```

## Thay đổi khi chuyển thành Màn 3

Câu chuyện này là Màn 3 (`case_03`, 3 lượt nghi ngờ), tiếp nối Màn 2. SSOT cho phần thay đổi: mục 7 và mục 9 (Màn 3) của [LEVEL_2_SCRIPT](../../../plans/LEVEL_2_SCRIPT.md). Dữ liệu thật: `src/data/cases/husband_01/level_03/`. Nếu bảng ở trên khác dữ liệu, dữ liệu đúng.
