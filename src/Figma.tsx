// Draws a Figma frame exported by tools/ser.js: every layer is a box at its exact position and size, with its
// fills, strokes, radius, shadows and text runs. The frame's top-level blocks stack in the page flow, so the ones
// the page marks as sticky or fixed can stay on screen while it scrolls. Frames that scroll sideways in the Figma
// prototype (overflow horizontal) scroll here too, out to the edges of the layer that clips them.
import type { CSSProperties, ReactNode } from 'react';

export type Stop = [number, string];
export type Paint =
  | { k: 's'; c: string }
  | { k: 'lg'; p0: [number, number]; p1: [number, number]; st: Stop[] }
  | { k: 'rg'; c: [number, number]; rx: number; ry: number; st: Stop[] }
  | { k: 'img'; h: string; m: string; tf?: number[][]; sf?: number; o?: number };
export type Run = { s: string; f: string; w: number; i?: 1; z: number; lh?: number; ls?: number; c?: string; d?: string; u?: string; v?: string };
export type Fx = { k: 'ds' | 'is'; x: number; y: number; b: number; s: number; c: string } | { k: 'bb' | 'lb'; r: number };
export type FNode = {
  n: string; t: string; id?: string; x: number; y: number; w: number; h: number; op?: number; sb?: string; ov?: string;
  cs?: string; cv?: string; ic?: string; ovL?: 0; live?: string;
  L?: { d: 'H' | 'V'; g: number; p: number[]; pa: string; ca: string; wr?: 1; cg?: number }; lp?: 'A'; sh?: 'x' | 'h' | 'f'; sv?: 'x' | 'h' | 'f'; mnw?: number; mnh?: number; mxw?: number; mxh?: number; rb?: [number, number, number, number]; png?: string; svg?: string;
  tx?: { r: Run[]; al: string; av: string; ar: string; tr?: 1; ml?: number };
  bg?: Paint[]; st?: { c: string; w: number | number[]; al: string; d?: number[] }; r?: number | number[]; clip?: 1; fx?: Fx[]; k?: FNode[];
};
export type Frame = { name: string; id: string; w: number; h: number; tree: FNode };
export type Assets = Record<string, { f: string; w: number; h: number }>;

export type Opts = {
  base: string;
  assets: Assets;
  // how a top-level block behaves: 'flow' (default), 'sticky' (with its top), 'fixed-bottom', 'hidden', 'overlay'
  root?: (n: FNode) => { mode?: 'flow' | 'sticky' | 'fixed-bottom' | 'hidden'; top?: number; z?: number } | undefined;
  // extra class names for a layer (hover, behaviors)
  cls?: (n: FNode, path: FNode[]) => string | undefined;
  // extra content for a top-level block, drawn over it at full width (the pinned logo, the stretched rule)
  inject?: (n: FNode) => ReactNode;
  // lay auto layout frames out with flexbox, so components reflow with real content (Opinion); off = Figma's positions
  flex?: boolean;
  // a layer whose content the page draws itself (the app's live tab row)
  slot?: (n: FNode) => ReactNode | undefined;
  // a container drawn as a real row, so some of its columns can be sticky (CSS, no scroll script): top per column
  row?: (n: FNode) => ((k: FNode) => number | undefined) | undefined;
};

const FAM: Record<string, string> = {
  'Libre Franklin': "'Libre Franklin', system-ui, sans-serif",
  'Libre Caslon Text': "'Libre Caslon Text', Georgia, serif",
  Inter: "Inter, 'Libre Franklin', system-ui, sans-serif",
  'SF Pro Text': "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
  'SF Pro': "-apple-system, BlinkMacSystemFont, 'SF Pro', system-ui, sans-serif",
};
const fam = (f: string) => FAM[f] || `'${f}', system-ui, sans-serif`;
const BOLD_TOKEN = 'semantic/color/text/neutral/bold/default';

function linear(p: Extract<Paint, { k: 'lg' }>, w: number, h: number) {
  const vx = p.p1[0] - p.p0[0], vy = p.p1[1] - p.p0[1];
  const len = Math.hypot(vx, vy) || 1;
  const th = Math.atan2(vx, -vy);
  const dx = Math.sin(th), dy = -Math.cos(th);
  const L = Math.abs(w * dx) + Math.abs(h * dy) || 1;
  const s0 = ((p.p0[0] - w / 2) * dx + (p.p0[1] - h / 2) * dy) / L + 0.5;
  const k = len / L;
  return `linear-gradient(${((th * 180) / Math.PI).toFixed(2)}deg, ${p.st.map(([t, c]) => `${c} ${((s0 + t * k) * 100).toFixed(2)}%`).join(', ')})`;
}
function layer(p: Paint, n: FNode, o: Opts): string {
  if (p.k === 's') return `linear-gradient(${p.c}, ${p.c})`;
  if (p.k === 'lg') return linear(p, n.w, n.h);
  if (p.k === 'rg') return `radial-gradient(${p.rx}px ${p.ry}px at ${p.c[0]}px ${p.c[1]}px, ${p.st.map(([t, c]) => `${c} ${(t * 100).toFixed(2)}%`).join(', ')})`;
  const a = o.assets[p.h];
  const url = `url("${o.base}${a ? a.f : 'img/' + p.h}")`;
  if (p.m === 'FIT') return `${url} center / contain no-repeat`;
  if (p.m === 'CROP' && p.tf) {
    const [[sx, , tx], [, sy, ty]] = p.tf;
    const bw = n.w / sx, bh = n.h / sy;
    return `${url} ${(-tx * bw).toFixed(2)}px ${(-ty * bh).toFixed(2)}px / ${bw.toFixed(2)}px ${bh.toFixed(2)}px no-repeat`;
  }
  if (p.m === 'TILE' && a) return `${url} 0 0 / ${a.w * (p.sf || 1)}px ${a.h * (p.sf || 1)}px repeat`;
  return `${url} center / cover no-repeat`;
}
const radius = (r: FNode['r']) => (Array.isArray(r) ? r.map((v) => v + 'px').join(' ') : r ? r + 'px' : undefined);
function insetStroke(st: NonNullable<FNode['st']>, half = false) {
  const f = half ? 0.5 : 1;
  if (!Array.isArray(st.w)) return `inset 0 0 0 ${st.w * f}px ${st.c}`;
  const [t, r, b, l] = st.w.map((v) => v * f);
  return [t && `inset 0 ${t}px 0 0 ${st.c}`, r && `inset -${r}px 0 0 0 ${st.c}`, b && `inset 0 -${b}px 0 0 ${st.c}`, l && `inset ${l}px 0 0 0 ${st.c}`].filter(Boolean).join(', ');
}
function outerStroke(st: NonNullable<FNode['st']>, half = false) {
  const f = half ? 0.5 : 1;
  if (!Array.isArray(st.w)) return `0 0 0 ${st.w * f}px ${st.c}`;
  const [t, r, b, l] = st.w.map((v) => v * f);
  return [t && `0 -${t}px 0 0 ${st.c}`, r && `${r}px 0 0 0 ${st.c}`, b && `0 ${b}px 0 0 ${st.c}`, l && `-${l}px 0 0 0 ${st.c}`].filter(Boolean).join(', ');
}

type Ctx = { clipX: number; clipW: number; ax: number; path: FNode[]; pl?: FNode['L'] };

// flex mode: a child of an auto layout frame takes its size from Figma's sizing (fixed, hug, fill)
function flowSize(n: FNode, pl: NonNullable<FNode['L']>): CSSProperties {
  const H = pl.d === 'H';
  const s: CSSProperties = { position: 'relative', flexShrink: 0 };
  // widths stay what Figma computed unless they fill (a hug width would become the longest line of text, and a text
  // that sizes itself to its words keeps doing so); heights hug their content, so a title that wraps pushes things down
  const leaf = !!(n.svg || n.png);
  // a row hugs its children, unless one of them fills it (then the row keeps Figma's width, or it would collapse)
  const wAuto = !leaf && n.sh === 'h' && (n.tx?.ar === 'WIDTH_AND_HEIGHT' || (n.L?.d === 'H' && !(n.k || []).some((k) => k.sh === 'f' && k.lp !== 'A')));
  const hAuto = !leaf && n.sv === 'h';
  const width = n.sh === 'f' ? 'fill' : wAuto ? 'auto' : n.w;
  const height = n.sv === 'f' ? 'fill' : hAuto ? 'auto' : n.h;
  const main = H ? width : height, cross = H ? height : width;
  const dm = H ? 'width' : 'height', dc = H ? 'height' : 'width';
  if (main === 'fill') { s.flex = '1 1 0'; s[H ? 'minWidth' : 'minHeight'] = 0; }
  else s[dm] = main;
  if (cross === 'fill') { s.alignSelf = 'stretch'; s[dc] = 'auto'; }
  else s[dc] = cross;
  if (n.mnw) s.minWidth = n.mnw; if (n.mnh) s.minHeight = n.mnh;
  if (n.mxw) s.maxWidth = n.mxw; if (n.mxh) s.maxHeight = n.mxh;
  return s;
}
const ALIGN: Record<string, string> = { MIN: 'flex-start', CENTER: 'center', MAX: 'flex-end', SPACE_BETWEEN: 'space-between', BASELINE: 'baseline' };
function flexBox(L: NonNullable<FNode['L']>): CSSProperties {
  const sb = L.pa === 'SPACE_BETWEEN';
  return {
    display: 'flex', flexDirection: L.d === 'H' ? 'row' : 'column', flexWrap: L.wr ? 'wrap' : 'nowrap',
    justifyContent: ALIGN[L.pa] || 'flex-start', alignItems: ALIGN[L.ca] || 'flex-start',
    [L.d === 'H' ? 'columnGap' : 'rowGap']: sb ? 0 : Math.max(0, L.g), [L.d === 'H' ? 'rowGap' : 'columnGap']: L.wr ? L.cg || 0 : 0,
    paddingTop: L.p[0], paddingRight: L.p[1], paddingBottom: L.p[2], paddingLeft: L.p[3],
  };
}

// The look of a box (not its position): background, radius, clip, opacity, shadows and outer strokes.
function look(n: FNode, o: Opts, s: CSSProperties) {
  if (n.op != null) s.opacity = n.op;
  const r = radius(n.r);
  if (r) s.borderRadius = r;
  if (n.clip) s.overflow = 'clip';
  if (n.bg) {
    const solo = n.bg.length === 1 && n.bg[0].k === 's';
    if (solo) s.backgroundColor = (n.bg[0] as { c: string }).c;
    else if (!n.bg.some((p) => p.k === 'img' && p.o != null)) s.background = n.bg.slice().reverse().map((p) => layer(p, n, o)).join(', ');
  }
  const sh: string[] = [];
  for (const e of n.fx || []) {
    if (e.k === 'ds') sh.push(`${e.x}px ${e.y}px ${e.b}px ${e.s}px ${e.c}`);
    else if (e.k === 'is') sh.push(`inset ${e.x}px ${e.y}px ${e.b}px ${e.s}px ${e.c}`);
    else if (e.k === 'bb') { s.backdropFilter = `blur(${e.r / 2}px)`; (s as Record<string, unknown>).WebkitBackdropFilter = `blur(${e.r / 2}px)`; }
    else if (e.k === 'lb') s.filter = `blur(${e.r / 2}px)`;
  }
  if (n.st && !n.st.d && (n.st.al === 'OUTSIDE' || n.st.al === 'CENTER')) sh.push(outerStroke(n.st, n.st.al === 'CENTER'));
  if (sh.length) s.boxShadow = sh.join(', ');
}
// What goes under the children (image layers with their own opacity) and over them (inside strokes, as in Figma).
function under(n: FNode, o: Opts): ReactNode {
  if (!n.bg || !n.bg.some((p) => p.k === 'img' && p.o != null)) return null;
  return n.bg.map((p, i) => <i key={'b' + i} className="fl" style={{ background: layer(p, n, o), opacity: p.k === 'img' ? p.o : undefined }} />);
}
function over(n: FNode): ReactNode {
  if (!n.st) return null;
  if (n.st.d) {
    const w = Array.isArray(n.st.w) ? Math.max(...n.st.w) : n.st.w;
    return <i className="fl" style={{ border: `${w}px dashed ${n.st.c}` }} />;
  }
  if (n.st.al === 'OUTSIDE') return null;
  return <i className="fl" style={{ boxShadow: insetStroke(n.st, n.st.al === 'CENTER') }} />;
}

function runStyle(r: Run): CSSProperties {
  return {
    fontFamily: fam(r.f), fontWeight: r.w, fontStyle: r.i ? 'italic' : undefined, fontSize: r.z,
    lineHeight: r.lh ? r.lh + 'px' : 'normal', letterSpacing: r.ls ? r.ls + 'px' : undefined, color: r.c,
    textDecoration: r.d === 'UNDERLINE' ? 'underline' : r.d === 'STRIKETHROUGH' ? 'line-through' : undefined,
    textTransform: r.u === 'UPPER' ? 'uppercase' : r.u === 'LOWER' ? 'lowercase' : r.u === 'TITLE' ? 'capitalize' : undefined,
    fontVariant: r.u === 'SMALL_CAPS' ? 'small-caps' : undefined,
  };
}
// Figma's line and paragraph separators break the line, as a newline does
const br = (s: string) => s.replace(/[\u2028\u2029]/g, '\n');
function textBox(n: FNode, s: CSSProperties, extra: string): ReactNode {
  const t = n.tx!;
  const r0 = t.r[0];
  s.display = 'flex';
  s.flexDirection = 'column';
  s.justifyContent = t.av === 'CENTER' ? 'center' : t.av === 'BOTTOM' ? 'flex-end' : 'flex-start';
  s.textAlign = t.al === 'CENTER' ? 'center' : t.al === 'RIGHT' ? 'right' : t.al === 'JUSTIFIED' ? 'justify' : 'left';
  const sh = (n.fx || []).filter((e) => e.k === 'ds') as { x: number; y: number; b: number; c: string }[];
  if (sh.length) s.textShadow = sh.map((e) => `${e.x}px ${e.y}px ${e.b}px ${e.c}`).join(', ');
  const inner: CSSProperties = { ...runStyle(r0), whiteSpace: t.ar === 'WIDTH_AND_HEIGHT' ? 'pre' : 'pre-wrap', margin: 0 };
  if (t.tr) {
    const lines = t.ml || Math.max(1, Math.round(n.h / (r0.lh || r0.z * 1.2)));
    if (lines > 1) Object.assign(inner, { display: '-webkit-box', WebkitLineClamp: lines, WebkitBoxOrient: 'vertical', overflow: 'hidden' });
    else Object.assign(inner, { whiteSpace: 'pre', overflow: 'hidden', textOverflow: 'ellipsis' });
  }
  const one = t.r.length === 1;
  return (
    <div className={'ft' + (extra ? ' ' + extra : '')} style={s} data-n={n.n}>
      <p className={one && r0.v === BOLD_TOKEN ? 'tvb' : undefined} style={inner}>
        {one ? br(r0.s) : t.r.map((r, i) => <span key={i} className={r.v === BOLD_TOKEN ? 'tvb' : undefined} style={runStyle(r)}>{br(r.s)}</span>)}
      </p>
    </div>
  );
}

function node(n: FNode, o: Opts, c: Ctx, x: number, y: number, key: number | string): ReactNode {
  const path = c.path;
  const extra = o.cls?.(n, path) || '';
  const inFlow = !!(o.flex && c.pl && n.lp !== 'A');
  const pos: CSSProperties = inFlow ? flowSize(n, c.pl!) : { left: x, top: y, width: n.w, height: n.h };
  // an absolutely placed auto layout frame that hugs its content grows with it
  if (o.flex && !inFlow && n.L && n.sv === 'h' && !n.svg && !n.png) pos.height = 'auto';
  // image leaves (vector-only layers as SVG, videos / masks / rotations as PNG) carry their own opacity and effects
  if (n.svg || n.png) {
    const rb = n.rb;
    const src = o.base + (n.svg ? 'svg/' + n.svg + '.svg' : 'png/' + n.png + (o.assets['png:' + n.png]?.f.endsWith('.webp') ? '.webp' : '.png'));
    return (
      <div key={key} className={'fb' + (extra ? ' ' + extra : '')} style={pos} data-n={n.n} data-cs={n.cs} data-ic={n.ic}>
        <img className="fi" src={src} alt="" draggable={false} loading="lazy" decoding="async"
          style={rb ? { left: rb[0], top: rb[1], width: rb[2], height: rb[3] } : undefined} />
      </div>
    );
  }
  const s: CSSProperties = { ...pos };
  if (n.tx) { look({ ...n, bg: undefined, st: undefined, clip: undefined, fx: undefined }, o, s); return <div key={key} style={{ display: 'contents' }}>{textBox(n, s, extra)}</div>; }
  void 0;
  look(n, o, s);
  const ax = c.ax + x;
  const kids = n.k || [];
  const kc: Ctx = n.clip ? { clipX: ax, clipW: n.w, ax, path: [...path, n] } : { ...c, ax, path: [...path, n] };
  kc.pl = o.flex && n.L ? n.L : undefined;
  if (o.flex && n.L) Object.assign(s, flexBox(n.L));
  const attrs = { 'data-n': n.n, 'data-cs': n.cs, 'data-cv': n.cv };
  if ((n.ov === 'HORIZONTAL' || n.ov === 'BOTH') && kids.length) {
    // a sideways scroller: out to the edges of the layer that clips it, with the content where Figma draws it
    const L = n.clip || n.ovL === 0 ? 0 : Math.max(0, ax - c.clipX);
    const R = n.clip ? 0 : Math.max(0, c.clipX + c.clipW - (ax + n.w));
    const right = Math.max(n.w, ...kids.map((k) => k.x + k.w));
    // cards drawn left of the row (a carousel showing the previous one) are reachable by scrolling back
    const left = Math.min(0, ...kids.map((k) => k.x));
    const sc: CSSProperties = { ...s, display: 'block', padding: 0, left: inFlow ? undefined : x - L, marginLeft: inFlow ? -L : undefined, marginRight: inFlow ? -R : undefined, width: n.w + L + R, background: undefined, backgroundColor: undefined, boxShadow: undefined, overflowX: 'auto', overflowY: 'hidden', flex: 'none' };
    const sc2: Ctx = { clipX: ax - L, clipW: n.w + L + R, ax: ax - L, path: kc.path };
    const start = (el: HTMLDivElement | null) => { if (el && left < 0 && !el.dataset.at) { el.scrollLeft = -left; el.dataset.at = '1'; } };
    return (
      <div key={key} style={{ display: 'contents' }}>
        {(n.bg || n.st) && !inFlow && <div className="fb" style={{ ...s, overflow: undefined }}>{under(n, o)}{over(n)}</div>}
        <div className={'fb fsc' + (extra ? ' ' + extra : '')} style={sc} {...attrs} ref={start}>
          <div className="fsc-in" style={{ width: right - left + L + R, height: n.h }}>
            {kids.map((k, i) => node(k, o, sc2, k.x - left + L, k.y, i))}
          </div>
        </div>
      </div>
    );
  }
  const sl = o.slot?.(n);
  if (sl !== undefined) return <div key={key} className={'fb' + (extra ? ' ' + extra : '')} style={s} {...attrs}>{sl}</div>;
  const row = o.row?.(n);
  if (row) {
    const order = kids.map((k, i) => ({ k, i })).sort((a, b) => a.k.x - b.k.x);
    let right = 0;
    return (
      <div key={key} className={'fb frow' + (extra ? ' ' + extra : '')} style={{ ...s, display: 'flex', alignItems: 'flex-start', justifyContent: 'flex-start', columnGap: 0, rowGap: 0, padding: 0 }} {...attrs}>
        {under(n, o)}
        {/* each column sits at its Figma x (the margins carry the frame's padding and gaps) */}
        {order.map(({ k, i }) => {
          const top = row(k);
          const ml = k.x - right;
          right = k.x + k.w;
          return (
            <div key={i} className={top != null ? 'fsticky' : undefined} style={{ position: top != null ? 'sticky' : 'relative', top, flex: 'none', width: k.w, height: k.h, marginLeft: ml, marginTop: k.y }}>
              {node(k, o, { ...kc, ax: ax + k.x }, 0, 0, i)}
            </div>
          );
        })}
        {over(n)}
      </div>
    );
  }
  return (
    <div key={key} className={'fb' + (extra ? ' ' + extra : '')} style={s} {...attrs}>
      {under(n, o)}
      {kids.map((k, i) => node(k, o, kc, k.x, k.y, i))}
      {over(n)}
    </div>
  );
}

// One layer on its own, at the origin (menus, toasts and other layers the page shows on demand).
export function NodeView({ n, o }: { n: FNode; o: Opts }) {
  return <>{node({ ...n, x: 0, y: 0 }, o, { clipX: 0, clipW: n.w, ax: 0, path: [] }, 0, 0, 0)}</>;
}

// The frame as a page. Top-level blocks that sit one under the other, full width, go in the flow (so they can be
// sticky); anything else (overlaps, floating layers) is drawn over the page at its position.
export function FrameView({ f, o, wide }: { f: Frame; o: Opts; wide?: boolean }) {
  const root = f.tree;
  const kids = (root.k || []).map((k, i) => ({ k, i })).sort((a, b) => a.k.y - b.k.y || a.i - b.i);
  const flow: { k: FNode; mt: number; i: number }[] = [];
  const float: { k: FNode; i: number }[] = [];
  const fixed: { k: FNode; i: number; z?: number }[] = [];
  let bottom = 0;
  for (const { k, i } of kids) {
    const b = o.root?.(k);
    if (b?.mode === 'hidden') continue;
    if (b?.mode === 'fixed-bottom') { fixed.push({ k, i, z: b.z }); continue; }
    if (k.y >= bottom - 8 && Math.abs(k.x) < 0.5 && Math.abs(k.w - root.w) < 0.5) { flow.push({ k, mt: k.y - bottom, i }); bottom = k.y + k.h; }
    else float.push({ k, i });
  }
  const page: CSSProperties = { position: 'relative', width: '100%', minHeight: root.h };
  look({ ...root, clip: undefined, r: undefined }, o, page);
  const c0: Ctx = { clipX: 0, clipW: root.w, ax: 0, path: [root] };
  const inner = (k: FNode) => (k.k || []).map((ch, j) => node(ch, o, { ...c0, ax: 0, path: [root, k], clipX: k.clip ? 0 : 0, clipW: root.w, pl: o.flex && k.L ? k.L : undefined }, ch.x, ch.y, j));
  return (
    <div className="fp" style={page} data-frame={f.name}>
      {flow.map(({ k, mt, i }) => {
        // a block the page draws itself, as tall as its content
        const live = o.slot?.(k);
        if (live !== undefined) return (
          <div key={i} className="fr fr-live" style={{ position: 'relative', marginTop: mt, width: '100%' }} data-n={k.n}>
            <div className="fr-in" style={{ width: root.w }}>{live}</div>
          </div>
        );
        const b = o.root?.(k);
        const hug = !!(o.flex && k.L && k.sv === 'h');
        const s: CSSProperties = { position: b?.mode === 'sticky' ? 'sticky' : 'relative', top: b?.mode === 'sticky' ? b.top ?? 0 : undefined, zIndex: b?.mode === 'sticky' ? b.z ?? 40 : undefined, marginTop: mt, height: hug ? 'auto' : k.h, width: '100%' };
        look({ ...k, clip: undefined }, o, s);
        if (k.clip) s.overflow = 'clip';
        // a block that stays on screen needs a ground, or the page shows through it (the Figma sub-nav has none)
        if (b?.mode === 'sticky' && !s.backgroundColor && !s.background) s.backgroundColor = page.backgroundColor as string;
        const extra = o.cls?.(k, [root]) || '';
        return (
          <div key={i} className={'fr' + (extra ? ' ' + extra : '')} style={s} data-n={k.n} data-cs={k.cs} data-cv={k.cv}>
            {under(k, o)}
            <div className="fr-in" style={o.flex && k.L ? { width: root.w, height: hug ? 'auto' : k.h, ...flexBox(k.L) } : { width: root.w, height: k.h }}>{inner(k)}</div>
            {over(k)}
            {o.inject?.(k)}
          </div>
        );
      })}
      <div className="fo" style={{ width: root.w, marginLeft: -root.w / 2 }}>
        {float.map(({ k, i }) => node(k, o, c0, k.x, k.y, 'f' + i))}
      </div>
      {fixed.map(({ k, i, z }) => (
        <div key={'x' + i} className="fx" style={{ width: wide ? '100%' : root.w, height: k.h, zIndex: z ?? 80 }}>
          <div className="fr-in" style={{ width: root.w, height: k.h }}>{node({ ...k, x: 0, y: 0 }, o, c0, 0, 0, 0)}</div>
        </div>
      ))}
    </div>
  );
}
