---
husband: husband_01
level: 2
---

> **Superseded (2027-01-02):** strikes, tries counters and the caught game over are removed. PIN entry is unlimited. A wrong confrontation answer only lowers the stars of the win (0 mistakes = 3, 1 = 2, 2 or more = 1). There is no game over. Ignore text below that says otherwise.

# Màn 2: Bó hoa thứ hai

Đặc tả cốt truyện, đối chất, dữ liệu điện thoại và bằng chứng nằm tại một chỗ duy nhất: [LEVEL_2_SCRIPT](../../../plans/LEVEL_2_SCRIPT.md). Dữ liệu trong game: `src/data/cases/husband_01/level_02/`.

## Câu hỏi chấm bậc

Cả 3 câu chấm bậc như Màn 0 và Màn 1, theo [US-016](../../output/epic-03-wife-notebook-verdict-social-sharing/us-016-anytime-confrontation-hub-dynamic-excuse-engine.md): mỗi câu có câu "chưa nối" (`unlinkedWifeLine`, `unlinkedReply` mood `nervous`, không mất lượt), một câu vợ hỏi theo chứng cứ chối được (`deniedReplies[].wifeLine`) và 2 câu yếu (`isWeak`, chồng `smug`, mất 1 lượt). Thẻ câu hỏi in đúng câu vợ sẽ nói, không dùng `cardLabel`. Lời thoại nằm trong `confrontation.json`. Màn 2 chưa có giọng đọc.
