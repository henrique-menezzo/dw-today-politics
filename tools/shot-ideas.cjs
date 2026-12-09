// Sponsored category pages: node tools/shot-ideas.cjs faith-web-dark ... -> raw/cmp/idea-<page>-<surface>-<theme>.png
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
  const list = process.argv.slice(2);
  for (const it of list) {
    const [page, surface, theme] = it.split('-');
    const w = surface === 'web' ? 1440 : 393;
    const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1 });
    p.on('console', (m) => m.type() === 'error' && console.log('console:', m.text()));
    p.on('pageerror', (e) => console.log('pageerror:', e.message));
    await p.goto(`http://localhost:5261/?embed=1&page=${page}&surface=${surface}&theme=${theme}`, { waitUntil: 'networkidle' });
    await p.evaluate(async () => { document.querySelectorAll('img[loading="lazy"]').forEach((i) => (i.loading = 'eager')); await document.fonts.ready; });
    await p.waitForTimeout(1200);
    const [H, SW] = await p.evaluate(() => [document.documentElement.scrollHeight, document.documentElement.scrollWidth]);
    // segments of the page (a whole page is too tall to read): seg height 1400 desktop, 1600 phones
    const seg = surface === 'web' ? 1400 : 1600;
    const want = process.env.SEGS ? process.env.SEGS.split(',').map(Number) : null;
    for (let i = 0; i * seg < H; i++) {
      if (want && !want.includes(i)) continue;
      await p.screenshot({ path: `raw/cmp/idea-${page}-${surface}-${theme}-${i}.png`, clip: { x: 0, y: i * seg, width: w, height: Math.min(seg, H - i * seg) }, fullPage: true });
    }
    console.log(it, H, SW);
    await p.close();
  }
  await b.close();
})();
