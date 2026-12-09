const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
  const p = await b.newPage({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2 });
  await p.goto('https://henrique-menezzo.github.io/dw-finance/?embed=1&surface=mobile&theme=dark', { waitUntil: 'networkidle' });
  await p.waitForTimeout(800);
  let y = 0;
  for (const to of [40, 200, 900]) { await p.mouse.move(200, 500); await p.mouse.wheel(0, to - y); y = to; await p.waitForTimeout(500); await p.screenshot({ path: `raw/cmp/fin-${to}.png`, clip: { x: 0, y: 0, width: 393, height: 260 } }); }
  await b.close();
})();
