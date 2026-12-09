// Runs inside the Figma plugin sandbox (figma-console figma_execute). Serializes frames into a tree of absolutely
// positioned boxes with their exact geometry and styles, and sends it with every original image, SVG leaf and PNG
// leaf to tools/recv.cjs on localhost:9230. ARGS = { frames: [[name, nodeId], ...] }. Runs in the background.
const BASE = 'http://localhost:9230';
const post = (p, body) => fetch(BASE + p, { method: 'POST', body });
const LOG = (m) => post('/log', String(m)).catch(() => {});
const VECT = new Set(['VECTOR', 'BOOLEAN_OPERATION', 'STAR', 'POLYGON', 'LINE', 'ELLIPSE']);
const CONT = new Set(['FRAME', 'GROUP', 'INSTANCE', 'COMPONENT', 'COMPONENT_SET', 'SLOT']);
const hex = (c, o = 1) => {
  const a = (c.a == null ? 1 : c.a) * o;
  const r = Math.round(c.r * 255), g = Math.round(c.g * 255), b = Math.round(c.b * 255);
  return a >= 0.999 ? '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('') : `rgba(${r},${g},${b},${+a.toFixed(3)})`;
};
const R = (v) => Math.round(v * 100) / 100;
const varCache = new Map();
async function varName(id) {
  if (!id) return null;
  if (varCache.has(id)) return varCache.get(id);
  let v = null;
  try { v = (await figma.variables.getVariableByIdAsync(id))?.name || null; } catch (e) {}
  varCache.set(id, v);
  return v;
}
const vis = (n) => n.visible !== false;
const hasPaint = (ps, types) => Array.isArray(ps) && ps.some((p) => p.visible !== false && types.includes(p.type));
function allVec(n) {
  if (VECT.has(n.type)) return true;
  if (!CONT.has(n.type)) return false;
  if (hasPaint(n.fills, ['IMAGE', 'VIDEO'])) return false;
  const kids = (n.children || []).filter(vis);
  return kids.length > 0 && kids.every(allVec);
}
const hasMask = (n) => (n.children || []).some((c) => vis(c) && c.isMask);
function inv(t) {
  const [[a, b, c], [d, e, f]] = t; const det = a * e - b * d;
  return [[e / det, -b / det, (b * f - c * e) / det], [-d / det, a / det, (c * d - a * f) / det]];
}
const ap = (m, x, y) => [m[0][0] * x + m[0][1] * y + m[0][2], m[1][0] * x + m[1][1] * y + m[1][2]];
const IMGS = {};   // hash -> largest drawn size
function paints(ps, w, h) {
  if (!Array.isArray(ps)) return undefined;
  const out = [];
  for (const p of ps) {
    if (p.visible === false) continue;
    const o = p.opacity == null ? 1 : p.opacity;
    if (p.type === 'SOLID') out.push({ k: 's', c: hex(p.color, o) });
    else if (p.type === 'GRADIENT_LINEAR' || p.type === 'GRADIENT_RADIAL' || p.type === 'GRADIENT_DIAMOND') {
      const m = inv(p.gradientTransform);
      const st = p.gradientStops.map((s) => [R(s.position), hex(s.color, o)]);
      if (p.type === 'GRADIENT_LINEAR') {
        const a = ap(m, 0, 0.5), b = ap(m, 1, 0.5);
        out.push({ k: 'lg', p0: [R(a[0] * w), R(a[1] * h)], p1: [R(b[0] * w), R(b[1] * h)], st });
      } else {
        const c = ap(m, 0.5, 0.5), r1 = ap(m, 1, 0.5), r2 = ap(m, 0.5, 1);
        out.push({ k: 'rg', c: [R(c[0] * w), R(c[1] * h)], rx: R(Math.hypot((r1[0] - c[0]) * w, (r1[1] - c[1]) * h)), ry: R(Math.hypot((r2[0] - c[0]) * w, (r2[1] - c[1]) * h)), st });
      }
    } else if (p.type === 'IMAGE' && p.imageHash) {
      IMGS[p.imageHash] = Math.max(IMGS[p.imageHash] || 0, w, h);
      out.push({ k: 'img', h: p.imageHash, m: p.scaleMode, tf: p.scaleMode === 'CROP' ? p.imageTransform : undefined, sf: p.scaleMode === 'TILE' ? p.scalingFactor : undefined, o: o < 1 ? o : undefined });
    }
  }
  return out.length ? out : undefined;
}
function strokes(n) {
  if (!Array.isArray(n.strokes) || !n.strokes.length) return undefined;
  const p = n.strokes.find((s) => s.visible !== false && s.type === 'SOLID');
  if (!p) return undefined;
  const w = n.strokeWeight === figma.mixed || 'strokeTopWeight' in n && [n.strokeTopWeight, n.strokeRightWeight, n.strokeBottomWeight, n.strokeLeftWeight].some((x) => x !== n.strokeTopWeight)
    ? [n.strokeTopWeight, n.strokeRightWeight, n.strokeBottomWeight, n.strokeLeftWeight] : n.strokeWeight;
  if (!w || (Array.isArray(w) && !w.some(Boolean))) return undefined;
  return { c: hex(p.color, p.opacity == null ? 1 : p.opacity), w, al: n.strokeAlign, d: n.dashPattern && n.dashPattern.length ? n.dashPattern : undefined };
}
function effects(n) {
  if (!Array.isArray(n.effects)) return undefined;
  const out = [];
  for (const e of n.effects) {
    if (e.visible === false) continue;
    if (e.type === 'DROP_SHADOW' || e.type === 'INNER_SHADOW') out.push({ k: e.type === 'DROP_SHADOW' ? 'ds' : 'is', x: e.offset.x, y: e.offset.y, b: e.radius, s: e.spread || 0, c: hex(e.color) });
    else if (e.type === 'BACKGROUND_BLUR') out.push({ k: 'bb', r: e.radius });
    else if (e.type === 'LAYER_BLUR') out.push({ k: 'lb', r: e.radius });
  }
  return out.length ? out : undefined;
}
function radius(n) {
  if (!('cornerRadius' in n)) return undefined;
  if (n.cornerRadius === figma.mixed) return [n.topLeftRadius, n.topRightRadius, n.bottomRightRadius, n.bottomLeftRadius];
  return n.cornerRadius || undefined;
}
const WEIGHT = { Thin: 100, ExtraLight: 200, Light: 300, Regular: 400, Medium: 500, SemiBold: 600, 'Semi Bold': 600, Bold: 700, ExtraBold: 800, 'Extra Bold': 800, Black: 900 };
async function text(n) {
  const segs = n.getStyledTextSegments(['fontName', 'fontSize', 'fontWeight', 'fills', 'lineHeight', 'letterSpacing', 'textDecoration', 'textCase', 'boundVariables']);
  const runs = [];
  for (const s of segs) {
    const f = s.fills.find((p) => p.visible !== false && p.type === 'SOLID');
    const style = s.fontName.style;
    const lh = s.lineHeight.unit === 'PIXELS' ? s.lineHeight.value : s.lineHeight.unit === 'PERCENT' ? s.fontSize * s.lineHeight.value / 100 : null;
    const ls = s.letterSpacing.unit === 'PIXELS' ? s.letterSpacing.value : s.fontSize * s.letterSpacing.value / 100;
    const bv = s.boundVariables && s.boundVariables.fills && s.boundVariables.fills[0];
    runs.push({
      s: s.characters, f: s.fontName.family, w: s.fontWeight || WEIGHT[style.replace(/ ?Italic/, '')] || 400, i: /Italic/.test(style) ? 1 : undefined,
      z: s.fontSize, lh: lh == null ? undefined : R(lh), ls: ls ? R(ls) : undefined, c: f ? hex(f.color, f.opacity == null ? 1 : f.opacity) : undefined,
      d: s.textDecoration !== 'NONE' ? s.textDecoration : undefined, u: s.textCase !== 'ORIGINAL' ? s.textCase : undefined,
      v: bv ? await varName(bv.id) : undefined,
    });
  }
  return { r: runs, al: n.textAlignHorizontal, av: n.textAlignVertical, ar: n.textAutoResize, tr: n.textTruncation === 'ENDING' ? 1 : undefined, ml: n.maxLines || undefined };
}
const svgCache = new Map();
let nSvg = 0, nPng = 0;
async function leafSvg(n) {
  let key = null;
  if (n.type === 'INSTANCE') {
    const mc = await n.getMainComponentAsync();
    const cols = n.findAll((x) => VECT.has(x.type)).map((v) => JSON.stringify([v.fills, v.strokes].map((ps) => Array.isArray(ps) ? ps.map((p) => p.color && hex(p.color, p.opacity)) : 0))).join('|');
    const inner = n.findAll((x) => x.type === 'INSTANCE').map((x) => x.name).join(',');
    key = (mc && mc.id) + '|' + inner + '|' + R(n.width) + 'x' + R(n.height) + '|' + cols;
    if (svgCache.has(key)) return svgCache.get(key);
  }
  const s = await n.exportAsync({ format: 'SVG_STRING' });
  const k = await (await post('/svg', s)).text();
  nSvg++;
  if (key) svgCache.set(key, k);
  return k;
}
async function leafPng(n) {
  const bytes = await n.exportAsync({ format: 'PNG', constraint: { type: 'SCALE', value: 2 } });
  const k = n.id.replace(/[^0-9a-z]+/gi, '_');
  await post('/png/' + k + '.png', bytes);
  nPng++;
  return k;
}
async function ser(n, pb, depth) {
  const bb = n.absoluteBoundingBox || { x: pb.x, y: pb.y, width: n.width, height: n.height };
  const o = { n: n.name, t: n.type[0] + n.type.slice(1, 3).toLowerCase(), x: R(bb.x - pb.x), y: R(bb.y - pb.y), w: R(bb.width), h: R(bb.height) };
  if (n.id.indexOf(';') < 0) o.id = n.id;
  // auto layout, so a page can let components reflow when their content changes
  try {
    if (n.layoutMode && n.layoutMode !== 'NONE' && n.layoutMode !== 'GRID') {
      o.L = { d: n.layoutMode[0], g: n.itemSpacing, p: [n.paddingTop, n.paddingRight, n.paddingBottom, n.paddingLeft], pa: n.primaryAxisAlignItems, ca: n.counterAxisAlignItems };
      if (n.layoutWrap === 'WRAP') { o.L.wr = 1; o.L.cg = n.counterAxisSpacing; }
    }
    if (n.layoutPositioning === 'ABSOLUTE') o.lp = 'A';
    const S = { FIXED: 'x', HUG: 'h', FILL: 'f' };
    if (n.layoutSizingHorizontal) { o.sh = S[n.layoutSizingHorizontal]; o.sv = S[n.layoutSizingVertical]; }
    if (n.minWidth) o.mnw = n.minWidth; if (n.minHeight) o.mnh = n.minHeight;
    if (n.maxWidth) o.mxw = n.maxWidth; if (n.maxHeight) o.mxh = n.maxHeight;
  } catch (e) {}
  if (n.opacity != null && n.opacity < 1) o.op = R(n.opacity);
  if ('scrollBehavior' in n && n.scrollBehavior && n.scrollBehavior !== 'SCROLLS') o.sb = n.scrollBehavior;
  if ('overflowDirection' in n && n.overflowDirection && n.overflowDirection !== 'NONE') o.ov = n.overflowDirection;
  if (n.type === 'INSTANCE') {
    try {
      const mc = await n.getMainComponentAsync();
      if (mc) {
        const set = mc.parent && mc.parent.type === 'COMPONENT_SET' ? mc.parent : null;
        o.cs = set ? set.name : mc.name;
        if (set) o.cv = Object.entries(n.componentProperties || {}).filter(([, v]) => v.type === 'VARIANT').map(([k, v]) => k + '=' + v.value).join(',');
      }
    } catch (e) {}
  }
  const rb = n.absoluteRenderBounds;
  const leafBox = () => { if (rb && (Math.abs(rb.x - bb.x) > 0.5 || Math.abs(rb.y - bb.y) > 0.5 || Math.abs(rb.width - bb.width) > 0.5 || Math.abs(rb.height - bb.height) > 0.5)) o.rb = [R(rb.x - bb.x), R(rb.y - bb.y), R(rb.width), R(rb.height)]; };
  // leaves drawn as images: video fills, masks, rotated containers -> PNG; vector-only subtrees -> SVG
  const rotated = 'rotation' in n && Math.abs(n.rotation) > 0.01 && !(n.type === 'RECTANGLE' && Math.abs(Math.abs(n.rotation) - 180) < 0.01);
  try {
    if (hasPaint(n.fills, ['VIDEO']) || hasMask(n) || (rotated && !allVec(n))) { o.png = await leafPng(n); leafBox(); return o; }
    // a row of several icon buttons stays a row: each button is its own leaf (so the page knows which icon was hit)
    const many = n.type !== 'INSTANCE' && (n.children || []).filter((c) => vis(c) && (c.type === 'INSTANCE' || (c.findOne && c.findOne((x) => x.type === 'INSTANCE')))).length >= 2;
    if (allVec(n) && !many) {
      o.svg = await leafSvg(n); leafBox();
      const ic = /^tabler-icon/.test(n.name) ? n : n.findOne && n.findOne((x) => /^tabler-icon/.test(x.name));
      if (ic) o.ic = ic.name.replace('tabler-icon-', '');
      return o;
    }
  } catch (e) { return null; }   // nothing visible to draw
  const f = paints(n.fills, bb.width, bb.height);
  if (n.type === 'TEXT') { o.tx = await text(n); if (o.tx.r.length === 0) return null; }
  else {
    if (f) o.bg = f;
    const s = strokes(n); if (s) o.st = s;
    const r = radius(n); if (r) o.r = r;
    if (n.clipsContent) o.clip = 1;
  }
  const e = effects(n); if (e) o.fx = e;
  if (n.children) {
    const kids = [];
    for (const c of n.children) { if (!vis(c)) continue; const k = await ser(c, bb, depth + 1); if (k) kids.push(k); }
    if (kids.length) o.k = kids;
  }
  return o;
}
(async () => {
  for (const [name, id] of ARGS.frames) {
    try {
      const f = await figma.getNodeByIdAsync(id);
      const bb = f.absoluteBoundingBox;
      const t0 = Date.now();
      const tree = await ser(f, { x: bb.x, y: bb.y }, 0);
      tree.x = 0; tree.y = 0;
      await post('/json/' + name + '.json', JSON.stringify({ name, id, w: bb.width, h: bb.height, tree }));
      LOG(name + ' tree done in ' + ((Date.now() - t0) / 1000).toFixed(1) + 's, svg ' + nSvg + ', png ' + nPng);
    } catch (e) { LOG('ERROR ' + name + ' ' + (e && e.stack || e)); }
  }
  const hashes = Object.keys(IMGS);
  let i = 0;
  for (const h of hashes) {
    try { const b = await figma.getImageByHash(h).getBytesAsync(); await post('/img/' + h, b); i++; } catch (e) { LOG('img fail ' + h + ' ' + e); }
  }
  await post('/json/_imgs-' + ARGS.tag + '.json', JSON.stringify(IMGS));
  LOG('DONE ' + ARGS.tag + ' images ' + i + '/' + hashes.length);
})();
