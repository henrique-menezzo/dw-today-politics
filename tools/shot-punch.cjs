// Punch page screenshots: node tools/shot-punch.cjs -> raw/cmp/punch-<surface>-<theme>.png (full page)
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
  const list = process.argv.slice(2).length ? process.argv.slice(2) : ['web-light', 'mobile-light', 'app-light', 'web-dark'];
  for (const it of list) {
    const [surface, theme] = it.split('-');
    const w = surface === 'web' ? 1440 : 393;
    const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1 });
    p.on('console', (m) => m.type() === 'error' && console.log('console:', m.text()));
    p.on('pageerror', (e) => console.log('pageerror:', e.message));
    await p.goto(`http://localhost:5261/?embed=1&page=opinion&surface=${surface}&theme=${theme}`, { waitUntil: 'networkidle' });
    await p.evaluate(async () => { document.querySelectorAll('img[loading="lazy"]').forEach((i) => (i.loading = 'eager')); await document.fonts.ready; });
    await p.waitForTimeout(1500);
    await p.screenshot({ path: `raw/cmp/punch-${surface}-${theme}.png`, fullPage: true });
    console.log(it, await p.evaluate(() => [document.documentElement.scrollHeight, document.documentElement.scrollWidth]));
    await p.close();
  }
  await b.close();
})();
