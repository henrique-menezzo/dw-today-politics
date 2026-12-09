// Full-page screenshots of the clone next to the Figma renders (raw/ref), for checking slice by slice.
// node tools/shot.cjs [names...]  -> raw/cmp/<name>.png (clone) and raw/cmp/<name>-sbs.png (Figma | clone)
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'raw', 'cmp');
fs.mkdirSync(OUT, { recursive: true });
const all = ['web-today-dark', 'mweb-today-dark', 'app-today-dark', 'web-politics-dark', 'mweb-politics-dark', 'app-politics-dark'];
(async () => {
  const names = process.argv.slice(2).length ? process.argv.slice(2) : all;
  const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
  for (const name of names) {
    const [surf, page, theme] = name.split('-');
    const surface = surf === 'web' ? 'web' : surf === 'mweb' ? 'mobile' : 'app';
    const w = surface === 'web' ? 1440 : 393;
    const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1 });
    await p.goto(`http://localhost:5261/?embed=1&page=${page}&surface=${surface}&theme=${theme}`, { waitUntil: 'networkidle' });
    await p.evaluate(async () => { document.querySelectorAll('img[loading="lazy"]').forEach((i) => (i.loading = 'eager')); await document.fonts.ready; });
    await p.waitForTimeout(1200);
    const file = path.join(OUT, name + '.png');
    await p.screenshot({ path: file, fullPage: true });
    const sw = await p.evaluate(() => document.documentElement.scrollWidth);
    await p.close();
    const ref = path.join(__dirname, '..', 'raw', 'ref', name + '.png');
    if (fs.existsSync(ref)) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', ref, '-i', file, '-filter_complex', '[0][1]scale2ref=iw:ih[a][b];[a][b]hstack', path.join(OUT, name + '-sbs.png')]);
    console.log(name, 'scrollWidth', sw);
  }
  await b.close();
})();
