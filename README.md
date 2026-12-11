# W4GZ · Rapportia

Bộ nội dung MVP và engine thử cho hệ thống **Storylet theo điều kiện** (Quality-Based Narrative) của Rapportia. Người chơi tự tạo nhân vật; câu thoại được ghép từ khẩu khí và biến số, còn sự kiện chiều sâu bung ra khi tổ hợp tag của nhân vật khớp với "ổ khóa" của từng mảnh truyện.

## Chơi thử

- **Không cần cài gì:** mở `dist/rapportia-playtest.html` bằng trình duyệt.
- **Bản đọc dữ liệu trực tiếp:** chạy `python3 -m http.server` ở thư mục gốc rồi mở `http://localhost:8000`. Sửa file JSON, tải lại trang là thấy ngay.

## Nội dung MVP

| File | Nội dung | Số lượng |
|---|---|---|
| `data/voices.json` | 6 khẩu khí (`Voice_ID`) | 77 câu mỗi khẩu khí: chào 15 · nhận quà 13 · phản ứng 4 Tone 40 · sở thích 3 · tạm biệt 6 |
| `data/catalog.json` | Sở thích (`Hobby_ID`) + Vật phẩm (`Item_ID`) | 12 + 18 = 30 |
| `data/core_wounds.json` | 5 Vết xước (`Core_Wound_ID`) | mỗi vết 4 cảnh + 1 biến thể cảnh cao trào theo tag |
| `data/storylets.json` | Kho Storylet thường | 14 mảnh |
| `data/world.json` | Từ điển chung: 4 Tone, 10 tag tính cách, thời tiết, thời điểm, địa điểm, mốc thân mật, placeholder | |

### 6 khẩu khí
`V_SUNNY` Nắng sớm · `V_PRICKLY` Gai mềm · `V_DREAMY` Mơ màng · `V_QUIET` Trầm lặng · `V_LOGIC` Lý trí · `V_TENDER` Dịu dàng

### 4 Tone của người chơi
🤍 Ân cần · 😄 Đùa vui · 🎯 Thẳng thắn · 🌫️ Lạnh nhạt. Mỗi khẩu khí cộng/trừ thân mật khác nhau cho từng tone (`tone_affinity`): Gai mềm quý sự thẳng thắn, Dịu dàng bị tổn thương nặng nhất bởi sự lạnh nhạt.

Người chơi không thấy tên hay icon Tone. Khi trò chuyện tự do, mỗi Tone rút ngẫu nhiên một câu thoại của người chơi (`player_lines` trong `world.json`, 20 câu mỗi Tone) rồi xáo thứ tự; lựa chọn trong Storylet cũng chỉ hiện lời thoại và được xáo.

### 5 Vết xước
| ID | Nhãn | Cảnh 1 → 4 | Biến thể cao trào |
|---|---|---|---|
| `CW_PERFECTION` | #Áp_Lực_Hoàn_Hảo | Bản nháp thứ mười hai → Điểm chín → Cao trào → Bức vẽ xấu nhất thế giới | #Tham_Công_Tiếc_Việc + Mưa: *Trạm xe buýt lúc mưa* |
| `CW_ABANDONMENT` | #Sợ_Bị_Bỏ_Rơi | Bảy tin nhắn → Người hứa sẽ quay lại → Cao trào → Lịch hẹn thứ Năm | #Cứng_Đầu + Gió lạnh/Mưa: *Người bỏ đi trước* |
| `CW_INVISIBLE` | #Cảm_Giác_Vô_Hình | Còn cậu thì sao? → Câu nói bị cắt ngang → Cao trào → Ghế dành cho người kể | #Hay_Lo_Cho_Người_Khác: *Sinh nhật làm hộ người khác* |
| `CW_GRIEF` | #Nỗi_Buồn_Chưa_Gọi_Tên | Mùi bánh chuối nướng → Chiếc đồng hồ đứng → Cao trào → Kim giây chạy lại | Sở thích nấu ăn: *Công thức của bà* |
| `CW_BROKEN_TRUST` | #Niềm_Tin_Rạn_Vỡ | Câu đùa làm khiên → Tấm ảnh bị cắt → Cao trào → Nửa còn lại của tấm ảnh | #Thẳng_Như_Ruột_Ngựa: *Lời buộc tội* |

Ở cảnh cao trào, chọn **Lạnh nhạt** sẽ trừ thân mật và *không* hoàn thành cảnh (`"complete": false`), nên nút thắt chưa được gỡ và cảnh sẽ quay lại lần sau.

## Chống lặp câu
Engine rút câu kiểu xào bài: mỗi nhóm câu (ví dụ phản ứng Ân cần của khẩu khí Gai mềm ở mức thân mật thấp) chỉ lặp lại khi cả nhóm đã được dùng hết, và không bao giờ ra cùng một câu hai lần liên tiếp.

## Ổ khóa điều kiện (`requires`)

```json
"requires": {
  "intimacy_min": 60,
  "weather": ["rain"],
  "traits_any": ["TAG_WORKAHOLIC"]
}
```

Các khóa hỗ trợ: `intimacy_min`, `intimacy_max`, `weather`, `time`, `location`, `traits_any`, `traits_all`, `hobby_any`. Với cảnh thuộc chuỗi Core Wound, engine tự thêm hai khóa: nhân vật phải mang đúng vết xước đó, và cảnh trước trong chuỗi đã xong. Khi một cảnh có nhiều biến thể cùng mở, biến thể có `priority` cao hơn được chọn, nên hai nhân vật cùng vết xước nhưng khác tag sẽ trải qua hai cao trào khác nhau.

Storylet thường mặc định chỉ xảy ra một lần. Đặt `"once": false` và `"cooldown": N` để mảnh lặp lại sau khi đã có N mảnh khác xảy ra.

### Placeholder trong câu thoại
`{player}` `{name}` `{self}` / `{Self}` (tớ, tôi, mình theo khẩu khí) `{you}` / `{You}` `{item}` `{hobby}` `{fav_item}` `{date_scene}`. Engine tự viết hoa chữ đầu câu, nhưng không viết hoa sau dấu `...` vì đó là ngắt quãng giữa câu.

## Quy tắc tặng quà
Vật phẩm ghét → *ghét* (−5) · vật phẩm thích nhất → *rất thích* (+8) · thuộc sở thích ghét → *không thích* (−2) · thuộc sở thích của nhân vật → *thích* (+4) · còn lại → *bình thường* (+1).

## Công cụ
- `python3 tools/validate.py` kiểm tra ID có khớp nhau không, đếm số câu, bắt placeholder sai. Nên chạy sau mỗi lần sửa nội dung.
- `python3 tools/build_standalone.py` đóng gói lại `dist/rapportia-playtest.html`.

## Thêm nội dung
- **Khẩu khí mới:** chép một khối trong `voices.json`, đổi `id`, `pronouns`, `tone_affinity` và viết lại câu.
- **Storylet mới:** thêm vào `storylets.json` với ổ khóa riêng; không cần sửa engine.
- **Vết xước mới:** thêm một khối vào `core_wounds.json` với các cảnh `stage` từ 1 đến 4.
