const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
  const p = await b.newPage({ viewport: { width: 393, height: 852 } });
  await p.goto('http://localhost:5261/?embed=1&page=opinion&surface=app&theme=light', { waitUntil: 'networkidle' });
  await p.waitForTimeout(800);
  console.log(JSON.stringify(await p.evaluate(() => {
    const out = [];
    let e = document.elementFromPoint(200, 140);
    while (e && out.length < 8) { const cs = getComputedStyle(e); out.push((e.dataset.n || e.className || e.tagName) + ' bg=' + cs.backgroundColor + ' ' + cs.backgroundImage.slice(0, 40)); e = e.parentElement; }
    return out;
  })));
  await b.close();
})();
