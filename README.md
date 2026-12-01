# TP STEM Control

Hệ thống quản lý và điều khiển dự án STEM: một trang chủ để chọn dự án và ba trang điều khiển riêng cho **Voice Bot AI**, **Xe STEM** và **Bếp nướng thông minh** (bếp than mini). Chạy tốt trên máy tính, máy tính bảng và điện thoại, có chế độ sáng/tối.

Công nghệ: React 19 + TypeScript + Tailwind CSS 4 + Lucide Icons + Recharts (giao diện), Node.js 22 + Express + WebSocket + SQLite tích hợp của Node (máy chủ mô phỏng thiết bị).

## Đường dẫn các trang

| Đường dẫn | Nội dung |
|---|---|
| `/` | Trang chủ: chỉ số tổng quan và 3 thẻ dự án (bấm vào toàn bộ thẻ để mở dự án) |
| `/projects/voice-bot` | Voice Bot AI: trạng thái Bot với hình tròn sóng âm, hội thoại, 7 chế độ, giọng nói |
| `/projects/stem-car` | Xe STEM: D-pad/joystick, phím W/A/S/D/Space, tốc độ, servo, 2 động cơ, cảm biến, biểu đồ khoảng cách |
| `/projects/smart-grill` | Bếp nướng: đồng hồ & biểu đồ nhiệt độ, quạt hút khói, động cơ quay vỉ, hẹn giờ, 6 chế độ nướng |
| `/history` | Lịch sử hoạt động: lọc theo dự án, thiết bị, trạng thái, khoảng thời gian; xuất CSV |
| `/projects`, `/devices`, `/sensors`, `/notifications`, `/schedule`, `/users`, `/settings` | Dự án & Task, thiết bị ESP32, cảm biến, thông báo, lịch tuần, người dùng, cài đặt |

Mỗi trang con có nút **Quay lại trang chủ**; nút Back/Forward của trình duyệt và tải lại trang đều giữ đúng màn hình. Trạng thái mô phỏng nằm ở máy chủ nên chuyển trang không bị mất dữ liệu.

## Chế độ mô phỏng

Trong giai đoạn đầu mọi thiết bị chạy bằng dữ liệu mô phỏng ở máy chủ (`server/engine.ts`), cập nhật mỗi giây qua WebSocket:

- Voice Bot mô phỏng nghe → xử lý → trả lời (khi trình duyệt không hỗ trợ nhận dạng giọng nói sẽ dùng câu nói mẫu).
- Xe tiến/lùi/rẽ/dừng, servo 0–180°, pin giảm dần khi chạy, khoảng cách vật cản thay đổi theo thời gian.
- Nhiệt độ bếp thay đổi theo trạng thái, quạt và động cơ quay có trạng thái thực, hẹn giờ đếm ngược.
- Lịch sử lệnh được lưu bền vững (SQLite trong thư mục `data/`), tải lại trang vẫn còn.
- Nút **Reset dữ liệu mô phỏng** ở trang Lịch sử và Cài đặt (Admin/Giáo viên).

An toàn: nút **DỪNG KHẨN CẤP** luôn hiển thị; xe tự dừng khi mất kết nối, vật cản quá gần, pin yếu, không nhận lệnh mới hoặc rời trang. Bếp có cảnh báo quá nhiệt, lỗi cảm biến, mất kết nối, không tự chạy lại sau khi mất điện, bắt buộc xác nhận trước khi kích hoạt từ xa và khóa chế độ tự động khi cảm biến lỗi.

## Mô hình Project → Task → Device

| Dự án | Task |
|---|---|
| Voice Bot | Thu âm giọng nói · Chuyển giọng nói thành văn bản · Xử lý câu hỏi AI · Phát giọng nói · Điều chỉnh âm lượng |
| Xe STEM | Động cơ trái · Động cơ phải · Servo · Cảm biến khoảng cách · Theo dõi pin · Dừng khẩn cấp |
| Bếp nướng | Đọc nhiệt độ · Quạt hút khói · Động cơ quay · Quản lý thời gian · Cảnh báo quá nhiệt · Dừng khẩn cấp |

## Kết nối thiết bị thật (ESP32)

Topic MQTT đề xuất: `stem/{voicebot|car|grill}/{deviceId}/command`, `.../status`, `stem/car/{deviceId}/sensor`, `stem/grill/{deviceId}/temperature`, `stem/grill/{deviceId}/alert`. Lệnh gửi xuống gồm `commandId`, `projectId`, `taskId`, `deviceId`, `action`, `value`, `timestamp`; thiết bị phản hồi `commandId`, `deviceId`, `status`, `message`, `timestamp`. Có sẵn REST (`/api/commands`, `/device/telemetry`, `/device/ack`) và WebSocket (`/ws`).

## Chạy trên máy

Cần Node.js 22 trở lên.

```bash
npm install
npm run dev
```

Trên Windows có thể bấm đúp `setup.cmd` (cài đặt lần đầu) rồi `start.cmd`. Mở `http://localhost:3000` và bấm **Vào nhanh với tài khoản Demo**.

Bật Trợ lý AI Gemini bằng cách điền vào tệp `.env`:

```env
GEMINI_API_KEY=your_api_key_here
PORT=3000
```

Chạy bằng Docker: `docker compose up --build`.

## Kiểm thử tự động

Workflow `Web CI` (GitHub Actions) chạy kiểm tra kiểu TypeScript, build, khởi động máy chủ và dùng Playwright mở mọi trang trên máy tính và điện thoại, bấm thử các luồng chính, bắt lỗi JavaScript và lỗi tràn màn hình (`e2e/smoke.cjs`).
