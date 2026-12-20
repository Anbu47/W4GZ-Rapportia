# W4GZ · Rapportia

Bộ nội dung MVP và engine thử cho hệ thống **Storylet theo điều kiện** (Quality-Based Narrative) của Rapportia. Người chơi tự tạo nhân vật; câu thoại được ghép từ khẩu khí và biến số, còn sự kiện chiều sâu bung ra khi tổ hợp tag của nhân vật khớp với "ổ khóa" của từng mảnh truyện.

## Chơi thử

- **Không cần cài gì:** mở `dist/rapportia-play.html` (trang chơi) hoặc `dist/rapportia-playtest.html` (bàn thiết kế) bằng trình duyệt.
- **Bản đọc dữ liệu trực tiếp:** chạy `python3 -m http.server` ở thư mục gốc rồi mở `http://localhost:8000` (bàn thiết kế) hoặc `http://localhost:8000/play.html` (trang chơi). Sửa file JSON, tải lại trang là thấy ngay.

## Ba trang

- **`index.html` · Bàn thiết kế:** tạo một con người theo tâm lý học, chỉnh bối cảnh, xem điểm số và từng ổ khóa Storylet.
- **`play.html` · Trang chơi:** trải nghiệm của người chơi, tách riêng khỏi bảng tạo nhân vật. Màn mở đầu có hai bước. Bước 1: người chơi nhập tên và trả lời "Bạn thích nam, nữ hay phi nhị nguyên?"; mọi nhân vật sẽ xuất hiện theo lựa chọn này. Bước 2: chọn một trong 4 nhân vật mẫu có tên trung tính (An, Minh, Thanh, Khánh, trong `data/characters.json`) chỉ dựa trên những gì quan sát được: một câu giới thiệu, ba chi tiết nhìn thấy được (`observe`), nơi hay gặp, giờ hay xuất hiện và sở thích; chân dung hiện theo giới tính đã chọn ở bước 1. Sau đó người chơi gặp họ ở 8 địa điểm. Lời thoại không gắn với giới tính (nhân vật xưng tớ/tôi/mình và được gọi bằng tên), nên giới tính chỉ đổi chân dung. Người chơi không thấy điểm số hay Tone, chỉ thấy tranh cảnh, nhân vật đổi biểu cảm, lời thoại, túi quà, 5 trái tim thân thiết và sổ tay *Điều … chưa kể* hé dần theo chuỗi vết xước. Sau mỗi lần tạm biệt, người chơi chọn nơi hẹn lần sau trên bản đồ; thời gian trôi và thời tiết đổi theo ngày.

- **`editor.html` · Biên tập nhân vật:** chỉnh nhân vật mẫu hoặc thêm nhân vật mới qua đủ 8 lớp (giới thiệu và chi tiết quan sát được, khẩu khí, Big Five, kiểu gắn bó trong mối quan hệ (chọn được nhiều kiểu), vết xước và cơ chế phòng vệ, động lực, yêu thương và sở thích, kiểu yêu và quan hệ đi được tới đâu, ngoại hình theo giới tính). Bên phải xem trước chân dung trong bối cảnh, tiểu sử, tag và điểm Tone; có cảnh báo khi thiếu thông tin. Bản nháp tự lưu trên trình duyệt. Bấm **Xuất characters.json**, sao chép rồi dán đè vào `data/characters.json`; **Nhập JSON** để mở lại một file đã có.

Ở cả bàn thiết kế và trang biên tập, mỗi bước tạo nhân vật có khung **"Ảnh hưởng trong game"** (`impact.js`) tự cập nhật theo lựa chọn: khẩu khí đổi những câu thoại nào (kèm câu mẫu), xưng hô ra sao, điểm Tone cộng trừ bao nhiêu, gắn tag nào, mở Storylet nào, quà nào được thích hay ghét. Mọi con số đọc thẳng từ dữ liệu nên sửa dữ liệu là phần giải thích tự đổi.

Toàn bộ hình ảnh nằm trong **`art.js`**, vẽ bằng SVG nên không cần tải ảnh ngoài: 8 bối cảnh đổi theo giờ (sáng, chiều, chạng vạng, đêm) và thời tiết (nắng, âm u, mưa có hạt rơi, gió lạnh), chân dung nhân vật với 5 kiểu tóc, phụ kiện và 6 biểu cảm (bình thường, mỉm cười, vui, buồn, ngạc nhiên, suy tư), và 18 biểu tượng vật phẩm. Khi có họa sĩ, có thể thay từng hàm vẽ bằng ảnh thật mà không phải sửa phần game.

## Nội dung MVP

| File | Nội dung | Số lượng |
|---|---|---|
| `data/voices.json` | 6 khẩu khí (`Voice_ID`) | 77 câu mỗi khẩu khí: chào 15 · nhận quà 13 · phản ứng 4 Tone 40 · sở thích 3 · tạm biệt 6 |
| `data/catalog.json` | Sở thích (`Hobby_ID`) + Vật phẩm (`Item_ID`) | 12 + 18 = 30 |
| `data/core_wounds.json` | 5 Vết xước (`Core_Wound_ID`) | mỗi vết 4 cảnh + 1 biến thể cảnh cao trào theo tag |
| `data/storylets.json` | Kho Storylet thường | 29 mảnh (15 mảnh mở theo hồ sơ tâm lý) |
| `data/psyche.json` | Các lớp tâm lý của nhân vật và hiệu ứng trong game | |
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

**Mỗi tình huống có một câu trả lời đúng theo lý thuyết.** Mỗi Storylet đánh dấu đúng một lựa chọn `"correct": true`, kèm mã lý thuyết (`theory`) và lời giải thích (`why`). Có 14 lý thuyết trong `world.json > theories`: mô hình thân mật của Reis & Shaver, lời mời kết nối và nỗ lực hàn gắn của Gottman, thuyết thâm nhập xã hội, thuyết gắn bó, liệu pháp tập trung cảm xúc, tôn trọng vô điều kiện của Rogers, phản hồi chủ động – tích cực của Gable, Thuyết Tự quyết, thuyết giá trị của Schwartz… Sau khi chọn, người chơi thấy mình đã chọn đúng chưa, câu đúng là gì và vì sao. Trong chuỗi vết xước, chỉ câu đúng mới hoàn thành cảnh và mở trang tiếp theo của sổ tay; chọn câu khác thì cảnh quay lại vào một lần gặp sau. Câu đúng luôn được nhiều điểm thân mật nhất (`tools/validate.py` kiểm tra điều này). Không cảnh nào thưởng cho việc níu kéo hay đuổi theo người đang đẩy mình ra.

## Chống lặp câu
Engine rút câu kiểu xào bài: mỗi nhóm câu (ví dụ phản ứng Ân cần của khẩu khí Gai mềm ở mức thân mật thấp) chỉ lặp lại khi cả nhóm đã được dùng hết, và không bao giờ ra cùng một câu hai lần liên tiếp.

## Bảng tạo nhân vật theo tâm lý học

Người chơi tạo nhân vật qua 6 bước. Mỗi lớp dựa trên một mô hình tâm lý quen thuộc và đều có tác động trong game:

| Bước | Mô hình | Tác động trong game |
|---|---|---|
| Tính cách | Big Five (cởi mở, tận tâm, hướng ngoại, dễ chịu, nhạy cảm cảm xúc), thang 1–5 | Suy ra tag (Hướng nội, Mộng mơ, Hậu đậu, Thẳng như ruột ngựa…), cộng/trừ điểm Tone |
| Gắn bó | Thuyết gắn bó: an toàn, lo âu, né tránh, vừa muốn vừa sợ | Đổi hẳn phản ứng với Ân cần và Lạnh nhạt; mở Storylet riêng |
| Vết xước | 5 vết xước, mỗi vết có niềm tin sai lệch, nỗi sợ, điều chữa lành | Mở chuỗi Core Wound |
| Cơ chế phòng vệ | 6 cách tự vệ (lao vào công việc, đùa cợt, thu mình…) | Quyết định biến thể cảnh cao trào |
| Động lực | Nhu cầu đang thiếu nhất (Thuyết Tự quyết) + 2 giá trị sống (Schwartz) | Cộng/trừ điểm Tone; mỗi giá trị mở một Storylet riêng |
| Yêu thương & sở thích | Ngôn ngữ yêu thương, nhịp sinh học, nơi bình yên, cách tự thưởng, sở thích, đồ thích/ghét | Thưởng điểm cho đúng kiểu quan tâm, đúng giờ, đúng nơi |

Tag tính cách không còn chọn tay mà được suy ra từ hồ sơ. Khẩu khí vẫn chọn riêng, nhưng giao diện gợi ý khẩu khí hợp với tính cách. Nút **Tạo ngẫu nhiên một người hợp lý** bốc các lớp sao cho ăn khớp (ví dụ vết xước *Sợ bị bỏ rơi* thường đi với gắn bó lo âu và nhạy cảm cảm xúc cao). Cột phải hiện **Chân dung tâm lý** viết thành đoạn văn và bảng điểm Tone thực tế của nhân vật.

## Ổ khóa điều kiện (`requires`)

```json
"requires": {
  "intimacy_min": 60,
  "weather": ["rain"],
  "traits_any": ["TAG_WORKAHOLIC"]
}
```

Các khóa hỗ trợ: `intimacy_min`, `intimacy_max`, `weather`, `time`, `location`, `traits_any`, `traits_all`, `hobby_any`, và các khóa đọc hồ sơ tâm lý: `big5_min`, `big5_max` (ví dụ `{"N": 4}`), `attachment_any`, `defense_any`, `need_any`, `values_any`, `love_any`. Với cảnh thuộc chuỗi Core Wound, engine tự thêm hai khóa: nhân vật phải mang đúng vết xước đó, và cảnh trước trong chuỗi đã xong. Khi một cảnh có nhiều biến thể cùng mở, biến thể có `priority` cao hơn được chọn, nên hai nhân vật cùng vết xước nhưng khác tag sẽ trải qua hai cao trào khác nhau.

Storylet thường mặc định chỉ xảy ra một lần. Đặt `"once": false` và `"cooldown": N` để mảnh lặp lại sau khi đã có N mảnh khác xảy ra.

### Placeholder trong câu thoại
`{player}` `{name}` `{self}` / `{Self}` (tớ, tôi, mình theo khẩu khí) `{you}` / `{You}` `{item}` `{hobby}` `{fav_item}` `{date_scene}`. Engine tự viết hoa chữ đầu câu, nhưng không viết hoa sau dấu `...` vì đó là ngắt quãng giữa câu.

## Quy tắc tặng quà
Vật phẩm ghét → *ghét* (−5) · vật phẩm thích nhất → *rất thích* (+8) · thuộc sở thích ghét → *không thích* (−2) · thuộc sở thích của nhân vật → *thích* (+4) · còn lại → *bình thường* (+1).

## Công cụ
- `python3 tools/validate.py` kiểm tra ID có khớp nhau không, đếm số câu, bắt placeholder sai. Nên chạy sau mỗi lần sửa nội dung.
- `python3 tools/build_standalone.py` đóng gói lại `dist/rapportia-playtest.html` (bàn thiết kế) và `dist/rapportia-play.html` (trang chơi), mở trực tiếp không cần server.

## Thêm nội dung
- **Khẩu khí mới:** chép một khối trong `voices.json`, đổi `id`, `pronouns`, `tone_affinity` và viết lại câu.
- **Storylet mới:** thêm vào `storylets.json` với ổ khóa riêng; không cần sửa engine.
- **Vết xước mới:** thêm một khối vào `core_wounds.json` với các cảnh `stage` từ 1 đến 4.
