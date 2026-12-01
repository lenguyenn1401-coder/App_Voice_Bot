// Kiểm thử khói: đăng nhập demo, mở từng trang, chụp ảnh desktop + điện thoại,
// bắt lỗi console/JS. Thoát mã 1 nếu có lỗi.
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:3000';
const OUT = path.join(__dirname, 'screenshots');
fs.mkdirSync(OUT, { recursive: true });

const ROUTES = [
  ['home', '/'],
];

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  for (const [label, ctxOpts] of [
    ['desktop', { viewport: { width: 1440, height: 900 } }],
    ['mobile', { ...devices['Pixel 7'] }],
  ]) {
    const ctx = await browser.newContext({ ...ctxOpts, locale: 'vi-VN' });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`[${label}] pageerror: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`[${label}] console: ${m.text()}`); });
    await page.goto(BASE + '/');
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(OUT, `${label}-00-login.png`), fullPage: true });
    const res = await page.request.post(BASE + '/api/auth/demo-login', { data: { role: 'admin' } });
    console.log('demo-login', res.status());
    for (const [name, route] of ROUTES) {
      await page.goto(BASE + route);
      await page.waitForTimeout(2500);
      await page.screenshot({ path: path.join(OUT, `${label}-${name}.png`), fullPage: true });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (overflow > 2) errors.push(`[${label}] ${route}: tràn ngang ${overflow}px`);
    }
    await ctx.close();
  }
  await browser.close();
  console.log(errors.length ? errors.join('\n') : 'Không có lỗi.');
  process.exit(errors.length ? 1 : 0);
})();
