import type { ProjectId } from '../types';

export const PROJECT_LABELS: Record<ProjectId, string> = {
  voicebot: 'Voice Bot AI',
  car: 'Xe STEM',
  grill: 'Bếp nướng thông minh',
};

export const DEVICE_LABELS: Record<string, string> = {
  'ESP32-VB-01': 'ESP32-S3 Voice Bot',
  'ESP32-CAR-01': 'ESP32 Xe STEM',
  'ESP32-GRILL-01': 'ESP32 Bếp nướng',
};

export const TASK_LABELS: Record<string, string> = {
  system: 'Hệ thống',
  vb_mic: 'Thu âm giọng nói',
  vb_speaker: 'Phát giọng nói',
  car_drive: 'Điều khiển động cơ trái & phải',
  car_camera: 'Camera mô phỏng',
  car_sensors: 'Đọc cảm biến khoảng cách',
  grill_heater: 'Phiên nướng',
  grill_temp_sensor: 'Đọc nhiệt độ',
  grill_alert: 'Cảnh báo quá nhiệt',
  vb_record: 'Thu âm giọng nói',
  vb_stt: 'Chuyển giọng nói thành văn bản',
  vb_ai: 'Xử lý câu hỏi AI',
  vb_ai_cmd: 'Xử lý câu hỏi AI',
  vb_tts: 'Phát giọng nói',
  vb_volume: 'Điều chỉnh âm lượng',
  car_drive: 'Điều khiển động cơ',
  car_motor_left: 'Điều khiển động cơ trái',
  car_motor_right: 'Điều khiển động cơ phải',
  car_servo: 'Điều khiển servo',
  car_sensor: 'Đọc cảm biến khoảng cách',
  car_battery: 'Theo dõi pin',
  car_estop: 'Dừng khẩn cấp',
  grill_temp: 'Đọc nhiệt độ',
  grill_fan: 'Điều khiển quạt hút khói',
  grill_rotisserie: 'Điều khiển động cơ quay',
  grill_timer: 'Quản lý thời gian',
  grill_overheat: 'Cảnh báo quá nhiệt',
  grill_estop: 'Dừng khẩn cấp',
};

export const ACTION_LABELS: Record<string, string> = {
  dismiss_alarm: 'Tắt chuông báo',
  emergency_stop: 'Dừng khẩn cấp',
  heartbeat: 'Giữ kết nối',
  move: 'Di chuyển xe',
  pause_grill: 'Tạm dừng bếp',
  save_favorite_temp: 'Lưu nhiệt độ yêu thích',
  select_preset: 'Chọn chế độ nướng',
  set_activity: 'Đổi trạng thái Bot',
  set_backlight: 'Chỉnh độ sáng màn hình',
  set_camera: 'Cài đặt camera',
  set_display_mode: 'Đổi chế độ hiển thị',
  set_gpio: 'Bật/tắt ngõ ra GPIO',
  set_max_temp: 'Đặt giới hạn nhiệt độ',
  set_mode: 'Đổi chế độ hoạt động',
  set_motors: 'Điều khiển động cơ',
  set_muted: 'Tắt/bật tiếng',
  set_servo: 'Quay servo',
  set_speed: 'Đổi tốc độ',
  set_target_temp: 'Đặt nhiệt độ mục tiêu',
  set_timer: 'Hẹn giờ nướng',
  set_voice_options: 'Cài đặt giọng nói',
  set_volume: 'Điều chỉnh âm lượng',
  simulate_obstacle: 'Mô phỏng vật cản',
  start_grill: 'Bắt đầu nướng',
  stop: 'Dừng xe',
  stop_grill: 'Tắt bếp',
  toggle_fan: 'Bật/tắt quạt hút khói',
  toggle_mic: 'Bật/tắt micro',
  toggle_rotisserie: 'Bật/tắt động cơ quay',
  toggle_sensor_fault: 'Mô phỏng lỗi cảm biến',
  toggle_speaker: 'Bật/tắt loa',
  auto_stop_leave: 'Tự dừng khi rời trang',
  set_fan_auto: 'Bật/tắt hút khói tự động',
  set_rotisserie: 'Chỉnh tốc độ/chiều quay',
  timer_pause: 'Tạm dừng hẹn giờ',
  timer_resume: 'Tiếp tục hẹn giờ',
  timer_cancel: 'Hủy hẹn giờ',
};

/** Các lệnh gửi liên tục (joystick, kéo thanh trượt) — không bật thông báo nổi cho từng lần. */
export const QUIET_ACTIONS = new Set(['heartbeat', 'move', 'stop', 'set_motors']);

export function actionLabel(action: string): string {
  return ACTION_LABELS[action] ?? action;
}

export function taskLabel(taskId: string): string {
  return TASK_LABELS[taskId] ?? taskId;
}

export function deviceLabel(deviceId: string): string {
  return DEVICE_LABELS[deviceId] ?? deviceId;
}
