// Kiểm thử khói TP STEM Control: đăng nhập demo, mở từng trang (desktop + điện thoại),
// bấm thử các nút chính, bắt lỗi JS/console, kiểm tra tràn ngang và chụp ảnh màn hình.
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:3000';
const OUT = path.join(__dirname, 'screenshots');
fs.mkdirSync(OUT, { recursive: true });

const ROUTES = [
  ['01-home', '/'],
  ['02-voice-bot', '/projects/voice-bot'],
  ['03-stem-car', '/projects/stem-car'],
  ['04-smart-grill', '/projects/smart-grill'],
  ['05-history', '/history'],
  ['06-projects', '/projects'],
  ['07-devices', '/devices'],
  ['08-notifications', '/notifications'],
  ['09-settings', '/settings'],
];

const errors = [];
const notes = [];
const IGNORED_CONSOLE = [/status of 401/, /favicon/, /fonts\.g/];

async function expectVisible(page, label, locator) {
  try {
    await locator.first().waitFor({ state: 'visible', timeout: 5000 });
  } catch {
    errors.push(`[${label}] không thấy phần tử mong đợi: ${locator}`);
  }
}

(async () => {
  const browser = await chromium.launch();
  for (const [label, ctxOpts] of [
    ['desktop', { viewport: { width: 1440, height: 900 } }],
    ['mobile', { ...devices['Pixel 7'] }],
  ]) {
    const ctx = await browser.newContext({ ...ctxOpts, locale: 'vi-VN' });
    const page = await ctx.newPage();
    page.on('dialog', (d) => d.accept());
    page.on('pageerror', (e) => errors.push(`[${label}] pageerror: ${e.message}`));
    page.on('console', (m) => {
      if (m.type() === 'error' && !IGNORED_CONSOLE.some((re) => re.test(m.text()))) {
        errors.push(`[${label}] console: ${m.text()} @ ${page.url()}`);
      }
    });

    await page.goto(BASE + '/');
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(OUT, `${label}-00-login.png`), fullPage: true });
    const res = await page.request.post(BASE + '/api/auth/demo-login', { data: { role: 'admin' } });
    if (res.status() !== 200) errors.push(`[${label}] demo-login trả về ${res.status()}`);

    for (const [name, route] of ROUTES) {
      await page.goto(BASE + route);
      await page.waitForTimeout(2200);
      if (new URL(page.url()).pathname !== route) errors.push(`[${label}] ${route} bị chuyển sang ${page.url()}`);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (overflow > 2) errors.push(`[${label}] ${route}: tràn ngang ${overflow}px`);
      await page.screenshot({ path: path.join(OUT, `${label}-${name}.png`), fullPage: true });
    }

    // --- Luồng chính: Trang chủ → bấm thẻ dự án → trang con → quay lại ---
    await page.goto(BASE + '/');
    await page.waitForTimeout(1500);
    await expectVisible(page, label, page.getByRole('heading', { name: 'Trung tâm điều khiển dự án STEM' }));
    await page.getByRole('heading', { name: 'Xe STEM', exact: true }).first().click();
    await page.waitForTimeout(1200);
    if (new URL(page.url()).pathname !== '/projects/stem-car') errors.push(`[${label}] bấm thẻ Xe STEM không mở /projects/stem-car (đang ở ${page.url()})`);
    await page.getByRole('button', { name: 'Quay lại trang chủ' }).first().click();
    await page.waitForTimeout(800);
    if (new URL(page.url()).pathname !== '/') errors.push(`[${label}] nút Quay lại trang chủ không về /`);
    await page.goBack();
    await page.waitForTimeout(800);
    if (new URL(page.url()).pathname !== '/projects/stem-car') errors.push(`[${label}] nút Back trình duyệt không hoạt động`);

    // --- Xe STEM: dừng khẩn cấp phải có toast ---
    await page.getByRole('button', { name: /DỪNG KHẨN CẤP/ }).first().click();
    await expectVisible(page, label, page.getByText('Đã dừng khẩn cấp'));
    await page.screenshot({ path: path.join(OUT, `${label}-10-car-estop-toast.png`) });

    // --- Bếp nướng: bật/tắt quạt, hẹn giờ, chế độ, xác nhận bắt đầu nướng ---
    await page.goto(BASE + '/projects/smart-grill');
    await page.waitForTimeout(1500);
    await page.getByRole('button', { name: 'Nướng gà' }).click();
    await page.waitForTimeout(500);
    await page.getByRole('button', { name: /Bắt đầu nướng/ }).first().click();
    await expectVisible(page, label, page.getByRole('dialog'));
    await page.screenshot({ path: path.join(OUT, `${label}-11-grill-confirm.png`) });
    await page.getByRole('button', { name: 'Xác nhận bắt đầu nướng' }).click();
    await page.waitForTimeout(800);
    await page.getByRole('button', { name: 'Bắt đầu', exact: true }).click();
    await page.waitForTimeout(3200);
    const timerText = await page.locator('[aria-live="polite"]').filter({ hasText: /\d\d:\d\d/ }).first().textContent().catch(() => '');
    notes.push(`[${label}] đồng hồ hẹn giờ sau 3s: ${timerText}`);
    await page.getByRole('button', { name: 'Tạm dừng', exact: true }).last().click();
    await page.waitForTimeout(600);
    await expectVisible(page, label, page.getByRole('button', { name: 'Tiếp tục' }));
    await page.screenshot({ path: path.join(OUT, `${label}-12-grill-running.png`), fullPage: true });

    // --- Lịch sử: phải có lệnh vừa gửi, bộ lọc hoạt động ---
    await page.goto(BASE + '/history');
    await page.waitForTimeout(1500);
    await expectVisible(page, label, page.locator('text=Dừng khẩn cấp >> visible=true'));
    await page.getByLabel('Dự án').selectOption('grill');
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(OUT, `${label}-13-history-filtered.png`), fullPage: true });

    // --- Chế độ tối ---
    await page.goto(BASE + '/');
    await page.waitForTimeout(1200);
    await page.getByRole('button', { name: 'Chuyển chế độ sáng tối' }).click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(OUT, `${label}-14-home-dark.png`), fullPage: true });
    await page.getByRole('button', { name: 'Chuyển chế độ sáng tối' }).click();

    // --- Reset dữ liệu mô phỏng ---
    const r = await page.request.post(BASE + '/api/simulation/reset');
    if (r.status() !== 200) errors.push(`[${label}] reset mô phỏng trả về ${r.status()}`);

    await ctx.close();
  }
  await browser.close();
  console.log(notes.join('\n'));
  console.log(errors.length ? `LỖI (${errors.length}):\n` + errors.join('\n') : 'Không có lỗi.');
  process.exit(errors.length ? 1 : 0);
})();
