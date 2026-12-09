// raw/ (what the Figma plugin sent) -> public/fc/ (what the page loads).
// Original images become WebP at twice the largest size they are drawn (enough for retina, a fraction of the
// weight); SVG leaves are copied; PNG leaves (videos, masks) become WebP at their 2x export size.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const RAW = path.join(ROOT, 'raw'), OUT = path.join(ROOT, 'public', 'fc');
for (const d of ['img', 'svg', 'png']) fs.mkdirSync(path.join(OUT, d), { recursive: true });
const drawn = {};
for (const f of fs.readdirSync(path.join(RAW, 'json')).filter((f) => f.startsWith('_imgs-'))) {
  for (const [h, v] of Object.entries(JSON.parse(fs.readFileSync(path.join(RAW, 'json', f))))) drawn[h] = Math.max(drawn[h] || 0, v);
}
const dims = (file) => {
  const o = execFileSync('sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', file]).toString();
  return [+o.match(/pixelWidth: (\d+)/)[1], +o.match(/pixelHeight: (\d+)/)[1]];
};
const assets = {};
let before = 0, after = 0;
for (const h of fs.readdirSync(path.join(RAW, 'img'))) {
  const src = path.join(RAW, 'img', h);
  const head = fs.readFileSync(src).subarray(0, 12);
  const gif = head.toString('ascii', 0, 3) === 'GIF';
  const [w, hh] = dims(src);
  const out = path.join(OUT, 'img', h.slice(0, 16) + (gif ? '.gif' : '.webp'));
  if (!fs.existsSync(out)) {
    if (gif) fs.copyFileSync(src, out);
    else {
      const long = Math.max(w, hh), aspect = Math.min(3, long / Math.min(w, hh));
      const target = Math.min(long, Math.ceil(2 * (drawn[h] || long) * aspect));
      const args = ['-quiet', '-q', '82', '-mt'];
      if (target < long) args.push('-resize', w >= hh ? String(target) : '0', w >= hh ? '0' : String(target));
      try { execFileSync('cwebp', [...args, src, '-o', out]); }
      catch {
        // CMYK JPEGs: cwebp can't read them; let sips convert to sRGB first
        const tmp = path.join(require('os').tmpdir(), h.slice(0, 16) + '.png');
        execFileSync('sips', ['-s', 'format', 'png', '-m', '/System/Library/ColorSync/Profiles/sRGB Profile.icc', src, '--out', tmp], { stdio: 'ignore' });
        execFileSync('cwebp', [...args, tmp, '-o', out]);
      }
    }
  }
  const [ow, oh] = gif ? [w, hh] : dims(out);
  // the drawn size of a tiled image is in the original's pixels: keep the original size for TILE math
  assets[h] = { f: 'img/' + path.basename(out), w, h: hh, ow, oh };
  before += fs.statSync(src).size; after += fs.statSync(out).size;
}
for (const f of fs.readdirSync(path.join(RAW, 'svg'))) fs.copyFileSync(path.join(RAW, 'svg', f), path.join(OUT, 'svg', f));
for (const f of fs.readdirSync(path.join(RAW, 'png'))) {
  const k = f.replace(/\.png$/, '');
  const out = path.join(OUT, 'png', k + '.webp');
  if (!fs.existsSync(out)) execFileSync('cwebp', ['-quiet', '-q', '86', '-mt', '-alpha_q', '100', path.join(RAW, 'png', f), '-o', out]);
  assets['png:' + k] = { f: 'png/' + k + '.webp', w: 0, h: 0 };
}
for (const f of fs.readdirSync(path.join(RAW, 'json')).filter((f) => !f.startsWith('_'))) {
  fs.writeFileSync(path.join(OUT, f), JSON.stringify(JSON.parse(fs.readFileSync(path.join(RAW, 'json', f)))));
}
fs.writeFileSync(path.join(OUT, 'assets.json'), JSON.stringify(assets));
console.log(`images ${Object.keys(drawn).length}: ${(before / 1e6).toFixed(1)} MB -> ${(after / 1e6).toFixed(1)} MB`);
