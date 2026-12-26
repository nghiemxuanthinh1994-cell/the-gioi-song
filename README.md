# Thế Giới Sống — bản dựng thử

Game mô phỏng thế giới kiểu đế chế: 6 châu lục, 24 quốc gia, **mỗi nước bắt đầu đúng 10 dân** và nguồn lực y hệt nhau. Mỗi nước do một người chơi đứng đầu (bạn là một người, 23 nước còn lại do máy đóng vai người chơi); chênh lệch về sau chỉ đến từ tư duy người đứng đầu. Vào đế chế sẽ xem thành phố tự lớn lên như game xây thành phố, và một cảnh riêng cho khu quân sự. Chơi được trên điện thoại. Ý tưởng do người dùng đề ra; tên, bản đồ, con số đều tự tạo.

## Chạy
- Cấu hình `the-gioi-song` trong `game/.claude/launch.json` (cổng 8768), hoặc:
  `python -m http.server 8768 --directory production/ban-dung/the-gioi-song`
- Không cần mạng hay thư viện. Tự lưu vào trình duyệt (khóa `tgs_save_v1`) mỗi 20 giây.
- `kiem-tra.html?seed=2027&y=30` chạy mô phỏng không giao diện và in bảng số liệu (để chỉnh cân bằng).

## Cách chơi
1. Tạo thế giới (nhập tên nhân vật và seed), nhấp một quốc gia trên bản đồ để đứng đầu.
2. Thời gian là của game (không theo giờ thật), một tốc độ mặc định duy nhất: 1 phút thật = 1 tuần game. Chỉ có nút ⏸/▶ trên màn hình (phím cách không làm gì).
   - **Hai chế độ**: 🎮 Một mình (đứng đầu một nước) và 👁️ Thần (nắm thế giới, xem mọi nước, ban phúc/thiên tai).
   - **✉️ Soạn công văn** (tab Bộ ngành): chọn bộ, gõ văn bản ("xây 2 trang trại", "tăng ngân sách", "nghiên cứu Đường sắt", "ký thương mại với X"...), bộ trưởng thực hiện và hồi âm.
   - **💣 Vũ khí**: cây vũ khí từ nỏ đến bom nhiệt hạch + lá chắn, ba hướng thiết kế, xưởng vũ khí / bãi thử / cơ sở vật liệu đặc biệt, thử nghiệm đo sát thương, tấn công chiến lược, răn đe, AI chạy đua vũ trang. Công thức chỉ là con số trừu tượng của game.
   - **Trên điện thoại**: mở `http://<IP máy>:8768/` cùng Wi-Fi.
3. Khung trái có 3 màn: 🌍 Thế giới · 🏙️ Thành phố (cảnh đẳng cự, kéo để di chuyển, hai ngón/lăn chuột để thu phóng, 🎯 tự canh khung, ＋ lập thành phố mới, danh sách thả xuống để xem đế chế của người chơi khác) · ⚔️ Quân sự (doanh trại, đội hình đổi theo công nghệ, mặt trận khi có chiến tranh).
4. Chỉ đạo qua các tab: **Bộ ngành** (ngân sách, ưu tiên, nhiệm vụ, chấp nhận/bỏ qua góp ý), **Kinh tế** (thuế), **Thương mại** (hiệp định), **Quân đội**, **Khoa học**, **Ngoại giao**, **Thành phố** (ra lệnh xây thêm).
5. Có công tắc "Cố vấn tự điều hành" ở tab Bộ ngành nếu muốn xem thế giới tự chạy.

## Đã có
| Mảng | Cách làm |
|---|---|
| Thế giới | Bản đồ sinh theo seed: 6 châu lục, mỗi châu 4 nước, mỗi nước 4 thành phố (tỉnh); nước = tập hợp tỉnh nên chiếm thành là đổi chủ vùng đất |
| Thời gian | Lịch của game (Năm, tháng, ngày), không theo giờ thật. Công trình mất 10–60 ngày game để xây. Mỗi nước chỉ có 1 thành phố đầu tiên; các vùng đất còn lại được lập thành phố khi đủ dân (150 dân ở thành phố lớn nhất, 150 ngân khố): AI tự lập theo trí tuệ lãnh đạo, người chơi bấm nút hoặc chấp nhận góp ý |
| Xây dựng | Dân/doanh nghiệp tự xây nhà ở, trang trại, mỏ, nhà máy, chợ bằng vốn tư nhân (3 ngày xét một lần, chọn theo nhu cầu). Nhà nước xây trường, bệnh viện, đường & cảng, doanh trại, viện nghiên cứu qua các bộ |
| Lãnh đạo | Trí tuệ lãnh đạo (30–100) đổi hiệu suất quản trị (×0,9–×1,4) và độ chính xác khi chọn công trình, ngân sách, nghiên cứu. Lãnh đạo AI già đi và được thay |
| Bộ ngành | 8 bộ, mỗi bộ có bộ trưởng (năng lực 25–98), ngân sách %, ưu tiên (tạm dừng / thường / đẩy nhanh / dốc toàn lực), 3 nhiệm vụ có hiệu ứng thật. Hàng tháng các bộ góp ý khi thấy số liệu xấu (thiếu lương thực, dân trí thấp, láng giềng mạnh...) |
| Xã hội | Hài lòng, dân trí, sức khỏe, hạ tầng, ổn định; đói và thuế nặng làm dân bất mãn, năng suất giảm |
| Kinh tế | Lương thực, nguyên liệu, hàng hóa; GDP; thuế thu nhập, doanh nghiệp, nhập khẩu; kho có trần nên hàng dư bị bỏ phí nếu không xuất |
| Thương mại | Hiệp định song phương; mỗi tuần hàng dư chảy sang nước thiếu theo năng lực hạ tầng hai nước, có chi phí theo khoảng cách (đường đất liền rẻ hơn biển), thuế nhập khẩu thu về ngân khố. Tuyến vẽ trên bản đồ, chấm sáng chạy theo khối lượng |
| Quân đội | Quân số, trần quân số, sức mạnh theo công nghệ & ổn định; chiến tranh với láng giềng đất liền, chiếm thành, diệt vong; hòa đàm |
| Khoa học | 17 công nghệ trong 6 nhánh, viện nghiên cứu + dân trí + dân số tạo điểm; thông báo nước đầu tiên đạt công nghệ |
| Thế giới | Bảng xếp hạng, ngoại giao (quan hệ, tặng quà), nhật ký; 4 lớp bản đồ (chính trị, dân số, kinh tế, quân sự) |

## Chưa làm / ý tưởng tiếp
- Chiến tranh hải ngoại giữa các châu, hải quân.
- Điều khiển trận đánh; hiện chỉ chỉ đạo ngân sách và nhiệm vụ, kết quả tự giải.
- Người chơi hiện không già đi / không có kế vị.
- Nhiều loại tài nguyên theo địa hình (hiện các nước giống nhau, khác biệt tới từ lãnh đạo và quyết định).
- Nhiều người chơi thật cùng lúc (hiện 1 người thật + 23 người máy; cần máy chủ giữ thế giới).
- Phóng to/kéo bản đồ.

## Con số tự đặt (nguồn không nói)
Toàn bộ năng suất, chi phí, thời gian xây, công thức dân số, thuế, thương mại, chiến tranh. Chạy thử 10 năm (seed 2027, mọi nước do máy điều hành): nước có lãnh đạo trí tuệ cao (67–77) đông dân hơn nước thấp (46–58) khoảng 27%. Chiến tranh chỉ bắt đầu sau năm thứ 8.

## Tính năng bổ sung (2026-12-26)
- Quân đội 6 chủng binh có ảnh động; nuôi quân theo %; chiến tranh chiếm trọn nước, phí sửa chữa.
- Phó tổng thống Gia Cát Lượng gợi ý việc cụ thể; công văn giao việc ra tờ trình phí ngân khố để duyệt.
- World Cup đấu thầu đăng cai; sân vận động, sân bay; hiệp định đọc trước khi ký; sương mù chiến tranh và tình báo.
- Lưới thành phố không giới hạn, zoom, tự lưu. Ảnh công trình do Gemini vẽ trong thư mục sprites/.
