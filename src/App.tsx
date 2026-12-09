// Today and Politics, cloned from the Figma frames (DW WIP Q4 › [CO] - Category Pages › Web Final and Final app).
// Three surfaces (desktop site, mobile site, app) in dark and light. The phone surfaces run in a phone frame on a
// wide screen and full width on a phone. The category tabs switch between the two pages.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FrameView, NodeView, type Assets, type FNode, type Frame, type Opts } from './Figma';
import { AppTabs, MenuEditor, MenuToast, setMenu, useMenu, type MenuState } from './Menu';
import { Columnists, buildOpinion, findAll, markToday, textOf } from './Punch';
import { CATS, IDEAS, buildCategory, isIdea, type Idea } from './Ideas';
import { AdArt, AdMark, Billboard, CatName, Presented, SponsorFeature, SponsorRail } from './Sponsors';

export type Page = 'today' | 'politics' | 'opinion' | 'punch' | 'upstream' | 'finance' | Idea;
// One link for the pages: Today and Politics are drawn here; Punch (the branding team's page, copied whole into
// public/punch/), Upstream (version 74 of dw-category-pages, in public/upstream/) and Finance (77, in public/finance/)
// are their own builds,
// shown full window on the desktop site and inside the phone on the other surfaces. Their tabs ask this host to
// navigate ({ dwGo }), so the switch below stays the one control for surface, theme and Punch's tint.
export type Hosted = 'punch' | 'upstream' | 'finance';
const isHosted = (p: string): p is Hosted => p === 'punch' || p === 'upstream' || p === 'finance';
// sites with no app yet: on the app surface they show the mobile site
const noApp = (p: string) => p === 'punch' || p === 'upstream';
export type Tint = 'red' | 'neutral';
// Punch only: author names in the sans (default) or in red Caslon serif, a variation the branding team is testing
export type Authors = 'sans' | 'serif';
const NAMES: Record<string, string> = { today: 'Today', politics: 'Politics', opinion: 'Opinion', punch: 'Punch', upstream: 'Upstream', finance: 'Finance' };
// Opinion (Punch) is the separate exploration: on in dev and in the Punch build, off in the Today + Politics link
export const PUNCH = import.meta.env.DEV || import.meta.env.VITE_PUNCH === '1';
// Category pages sold to a partner (Ideas.tsx): on in dev and in the ideas build
export const SOLD = import.meta.env.DEV || import.meta.env.VITE_IDEAS === '1';
export type Surface = 'web' | 'mobile' | 'app';
export type Theme = 'dark' | 'light';

const q = new URLSearchParams(location.search);
export const EMBED = q.get('embed') === '1';
const BASE = import.meta.env.BASE_URL + 'fc/';
declare const __BUILD__: string;
const narrowNow = () => matchMedia('(max-width: 600px)').matches;

function readState() {
  const p = new URLSearchParams(location.search);
  const q = p.get('page');
  const page = (q === 'politics' ? 'politics' : q && isHosted(q) ? q : q === 'opinion' && PUNCH ? 'opinion' : q && isIdea(q) && SOLD ? q : q === 'today' ? 'today' : import.meta.env.VITE_PUNCH === '1' ? 'opinion' : import.meta.env.VITE_IDEAS === '1' ? 'faith' : 'today') as Page;
  const s = p.get('surface');
  // Punch and Upstream have no app: there they show the mobile site
  const surface = (s === 'mobile' || s === 'app' ? (s === 'app' && noApp(page) ? 'mobile' : s) : 'web') as Surface;
  const theme = (p.get('theme') === 'light' ? 'light' : 'dark') as Theme;
  const tint = (p.get('tint') === 'neutral' ? 'neutral' : 'red') as Tint;
  const authors = (p.get('authors') === 'serif' ? 'serif' : 'sans') as Authors;
  return { page, surface, theme, tint, authors };
}
function writeState(st: { page: Page; surface: Surface; theme: Theme; tint: Tint; authors: Authors }) {
  const p = new URLSearchParams(location.search);
  p.set('page', st.page); p.set('surface', st.surface); p.set('theme', st.theme);
  if (st.page === 'punch' || p.has('tint')) p.set('tint', st.tint);
  if (st.page === 'punch' || p.has('authors')) p.set('authors', st.authors);
  history.replaceState(null, '', location.pathname + '?' + p.toString());
}

const cache = new Map<string, Promise<unknown>>();
const load = <T,>(f: string): Promise<T> => {
  if (!cache.has(f)) cache.set(f, fetch(BASE + f).then((r) => r.json()));
  return cache.get(f) as Promise<T>;
};
function useFrame(name: string) {
  const [f, setF] = useState<{ frame: Frame; assets: Assets } | null>(null);
  useEffect(() => {
    let on = true;
    const opinion = name.includes('-opinion-');
    const idea = IDEAS.find((i) => name.includes(`-${i}-`));
    const src = name.replace(/-(opinion|faith|economy|sports|lifestyle)-/, '-politics-');
    Promise.all([load<Frame>(src + '.json'), load<Assets>('assets.json')]).then(([frame, assets]) => {
      const surface = name.startsWith('web') ? 'web' : name.startsWith('mweb') ? 'mobile' : 'app';
      const theme = name.endsWith('light') ? 'light' : 'dark';
      let fr = structuredClone(frame);
      let as = assets;
      if (opinion) { as = { ...assets }; fr = buildOpinion(fr, as, surface, theme); }
      else if (idea) { as = { ...assets }; fr = buildCategory(fr, as, surface, theme, idea); }
      else if (PUNCH && name.includes('-today-')) fr = markToday(fr);
      if (on) setF({ frame: fixFrame(fr, surface), assets: as });
    });
    return () => { on = false; };
  }, [name]);
  return f;
}

// Cards that change their title on hover and press, as the DS cards do (text/neutral/bold → hovered / pressed).
const CARD = /Article Card|ArticleBlock|Episode Card|Card Feed|Top story|Opinion|Podcast Spotlight|Shorts Card|Live Updates Article Summary|Reel|Summary news|Article Resource/;
const STATE = /(^|,)(state|State|InteractionState)=(default|Default)/;
const find = (n: FNode, test: (x: FNode) => boolean): FNode | null => {
  if (test(n)) return n;
  for (const k of n.k || []) { const r = find(k, test); if (r) return r; }
  return null;
};

// Where the Figma frames are off, the prototype fixes them; where code can do more than a Figma prototype, it does.
function fixFrame(f: Frame, surface: Surface) {
  const W = f.w;
  // rows that run past the edge of the frame scroll sideways (Figma only marks some of them). On the desktop they
  // start at the margin, as on the site; on a phone they run edge to edge.
  {
    const walk = (n: FNode, ax: number, top: boolean): boolean => {
      let below = false;
      for (const k of n.k || []) if (walk(k, ax + k.x, false)) below = true;
      if (below || top || n.clip || !n.k || n.ov || n.tx) return below || !!n.ov;
      const out = n.k.some((k) => ax + k.x + k.w > W + 2 || ax + k.x < -2) && ax + n.w <= W + 2 && ax >= -2;
      if (out) { n.ov = 'HORIZONTAL'; if (surface === 'web') n.ovL = 0; }
      return out;
    };
    walk(f.tree, 0, true);
  }
  // the Opinion category is Punch now: the tab says so. The label is 9 narrower (41.7 vs 50.5 at 14 px), so the tab
  // shrinks, the tabs after it move left, and the desktop row (centered) moves right by half
  {
    const D = 9;
    for (const tab of findAll(f.tree, (x) => !!x.cs && /^Tab Element/.test(x.cs) && textOf(x).trim() === 'Opinion')) {
      const row = findAll(f.tree, (x) => !!x.k?.includes(tab))[0];
      for (const t of findAll(tab, (x) => !!x.tx)) { t.tx!.r = [{ ...t.tx!.r[0], s: 'Punch' }]; t.w -= D; }
      for (const k of findAll(tab, (x) => !x.tx)) k.w -= D;
      if (!row) continue;
      const centered = row.L?.pa === 'CENTER';
      for (const k of row.k || []) {
        if (k !== tab && k.x > tab.x) k.x -= D;
        if (centered) k.x += Math.floor(D / 2);
      }
    }
  }
  // a section that comes right after an ad has no rule on top: the ad band already separates them
  const top = (f.tree.k || []).slice().sort((a, b) => a.y - b.y);
  top.forEach((k, i) => {
    const isAd = k.cs === 'AD Slot (App)' || /^Billboard|Advert/i.test(k.n);
    const next = top[i + 1];
    if (isAd && next && next.k) next.k = next.k.filter((c) => !(c.n === 'Divider' && c.y < 40));
  });
  // More on Politics: the right rail stopped 28 short of the margin; spread the three columns over the 1312
  const cols = find(f.tree, (x) => x.n === 'Frame 1618875560' && (x.k || []).filter((k) => k.n === 'Rail').length === 2);
  if (cols && cols.k) {
    const [r1, l1, feed, l2, r2] = cols.k;
    if (r1 && l1 && feed && l2 && r2 && feed.n === 'Feed') {
      const g = (cols.w - r1.w - r2.w - feed.w) / 4;
      l1.x = r1.w + g; feed.x = r1.w + 2 * g; l2.x = feed.x + feed.w + g; r2.x = cols.w - r2.w;
    }
  }
  // the app's tab row is live (Menu.tsx): his Figma tab row is 50 tall (Tab Element md + the round "+"), 5 more than
  // the app frames; the blocks under the header move down to make room
  if (surface === 'app') {
    const header = (f.tree.k || []).find((k) => k.n === 'Header');
    const tab = header && (header.k || []).find((k) => k.n === 'Tab');
    if (header && tab) {
      const d = Math.max(0, 50 - tab.h);
      const hb = header.y + header.h;
      tab.h += d; tab.k = []; tab.live = 'tabs'; tab.ov = undefined; tab.sh = 'f'; tab.sv = 'x'; header.h += d;
      for (const k of f.tree.k || []) if (k !== header && k.y >= hb - 1) k.y += d;
      f.tree.h += d;
    }
  }
  return f;
}

function usePageZoom(width: number, phone: boolean) {
  const calc = useCallback(() => (phone ? innerWidth / width : Math.min(1, innerWidth / width)), [width, phone]);
  const [z, setZ] = useState(calc);
  useEffect(() => {
    const on = () => setZ(calc());
    on();
    addEventListener('resize', on);
    return () => removeEventListener('resize', on);
  }, [calc]);
  return z;
}

type Pop = { kind: 'toast' } | null;

export function PageView({ page, surface, theme, go, real }: { page: Page; surface: Surface; theme: Theme; go: (p: Page) => void; real?: boolean }) {
  const name = `${surface === 'web' ? 'web' : surface === 'mobile' ? 'mweb' : 'app'}-${page}-${theme}`;
  const data = useFrame(name);
  const phone = surface !== 'web';
  const z = usePageZoom(data?.frame.w ?? (phone ? 393 : 1440), phone);
  // the window height in page pixels (for rails taller than the window)
  const [vh, setVh] = useState(() => innerHeight / z);
  useEffect(() => {
    const on = () => setVh(innerHeight / z);
    on();
    addEventListener('resize', on);
    return () => removeEventListener('resize', on);
  }, [z]);
  const [pop, setPop] = useState<Pop>(null);
  // the app's menu: the editor sheet, and the menu before the last Save (for Undo; the toast shows while it is set)
  const [edit, setEdit] = useState(false);
  const [undo, setUndo] = useState<MenuState | null>(null);
  const menu = useMenu();
  useEffect(() => { document.documentElement.classList.toggle('real-phone', !!real); }, [real]);
  useEffect(() => {
    document.documentElement.style.overflow = edit ? 'hidden' : '';
    if (!edit) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setEdit(false);
    addEventListener('keydown', k);
    return () => { removeEventListener('keydown', k); document.documentElement.style.overflow = ''; };
  }, [edit]);
  useEffect(() => {
    if (!undo) return;
    const t = setTimeout(() => setUndo(null), 5000);
    return () => clearTimeout(t);
  }, [undo]);
  // a page whose category left the menu goes back to Today
  useEffect(() => { if (surface === 'app' && page === 'politics' && !menu.menu.includes('Politics')) go('today'); }, [menu, page, surface, go]);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => { document.documentElement.classList.toggle('punch', page === 'opinion'); }, [page]);
  useEffect(() => { setPop(null); scrollTo(0, 0); }, [name]);

  const opts = useMemo<Opts | null>(() => {
    if (!data) return null;
    const tree = data.frame.tree;
    const header = (tree.k || []).find((k) => k.n === 'Header');
    const status = header && find(header, (x) => x.cs === 'Status bar');
    const tabs = header && find(header, (x) => x.n === 'Tab' || x.cs === 'Tabs');
    const mast = (tree.k || []).find((k) => k.n === 'div.top');
    const logo = mast && find(mast, (x) => x.n === 'Daily Wire home' && !!x.svg);
    const tabsWeb = find(tree, (x) => x.cs === 'Tabs · Web');
    const rule = tabsWeb?.st?.c;
    return {
      base: BASE,
      assets: data.assets,
      // Opinion lets the components reflow with its own stories (flexbox from the Figma auto layout)
      flex: page === 'opinion' || isIdea(page),
      root: (k) => {
        if (k.cs === 'Header (Web)' && surface === 'web') return { mode: 'sticky', top: 0, z: 61 };
        if (k.n === 'Tabs' && surface === 'web') return { mode: 'sticky', top: 64, z: 60 };
        // on a real phone the Figma status bar (9:41) is hidden: the phone has its own
        const sb = real && status ? status.h : 0;
        if (k.n === 'Header' && surface === 'mobile') return { mode: 'sticky', top: -sb, z: 61 };
        // app: the logo bar scrolls away under the status bar, the category tabs stay
        if (k.n === 'Header' && surface === 'app') return { mode: 'sticky', top: status && tabs ? status.h - tabs.y - sb : 0, z: 61 };
        if (k.cs === 'Navbar') return { mode: 'fixed-bottom', z: 80 };
        if (k.n === 'Modal 3 dots' || k.cs === 'Toast Notification') return { mode: 'hidden' };
        return undefined;
      },
      inject: (k) => {
        if (surface !== 'web') return null;
        if (k.cs === 'Header (Web)' && logo) return <a className="pin-logo" href="#" aria-label="Daily Wire home" onClick={(e) => e.preventDefault()}><img src={BASE + 'svg/' + logo.svg + '.svg'} alt="" style={{ width: logo.w * 0.674, height: logo.h * 0.674 }} /></a>;
        if (k.n === 'Tabs' && rule) return <i className="pin-rule" style={{ background: rule }} aria-hidden="true" />;
        return null;
      },
      // the rails beside the feed stay under the bar while the feed scrolls (as on Finance): from the top when they fit
      // the window, by their foot when they are taller; they stop at the end of the feed
      row: (n) => {
        if (surface !== 'web' || n.n !== 'Frame 1618875560' || !(n.k || []).some((k) => k.n === 'Feed')) return undefined;
        const under = 64 + 46 + 24;
        return (k) => (k.n === 'Rail' ? Math.min(under, Math.round(vh - k.h - 24)) : undefined);
      },
      slot: (n) => {
        const idea = isIdea(page) ? page : null;
        if (n.live === 'tabs') return <AppTabs current={page === 'politics' ? 'Politics' : page === 'opinion' ? 'Opinion' : idea ? CATS[idea].name : 'Today'} onEdit={() => setEdit(true)} go={(c) => { if (c === 'Today') go('today'); else if (c === 'Politics') go('politics'); else if (c === 'Finance') go('finance'); else { const i = IDEAS.find((x) => CATS[x].name === c); if (i && SOLD) go(i); } }} />;
        if (n.live === 'columnists') return <Columnists base={BASE} phone={phone} />;
        if (!idea) return undefined;
        if (n.live === 'catname') return <CatName idea={idea} />;
        if (n.live === 'presented') return <Presented idea={idea} />;
        if (n.live === 'sponsor-feature') return <SponsorFeature idea={idea} phone={phone} />;
        if (n.live === 'sponsor-rail') return <SponsorRail idea={idea} phone={phone} />;
        if (n.live === 'billboard') return <Billboard idea={idea} />;
        if (n.live === 'admark') return <AdMark idea={idea} />;
        if (n.live === 'adart') return <AdArt idea={idea} />;
        return undefined;
      },
      cls: (n, path) => {
        const c: string[] = [];
        if (n.cs && CARD.test(n.cs) && n.cv && STATE.test(n.cv)) c.push('hv');
        if (n.cs === 'Top story / Lead' && /Platform=Desktop/.test(n.cv || '')) c.push('lead-d');
        if (n.cs && /^Tab Element/.test(n.cs)) c.push('tab');
        if (n.cs === 'Tab Element · Web' && textOf(n).trim() === 'Punch') c.push('tab-punch');
        return c.join(' ') || undefined;
      },
    };
  }, [data, surface, real, vh, page, go, phone]);

  const toast = data && (data.frame.tree.k || []).find((k) => k.cs === 'Toast Notification');
  const status = data && surface === 'app' && !real ? find(data.frame.tree, (x) => x.cs === 'Status bar') : null;
  const sbH = real && data && surface !== 'web' ? find(data.frame.tree, (x) => x.cs === 'Status bar')?.h ?? 0 : 0;

  // clicks: category tabs switch pages; the 3 dots open the menu (where the frame has one); save shows the toast
  const onClick = (e: React.MouseEvent) => {
    const t = e.target as HTMLElement;
    const tab = t.closest('.tab');
    if (tab) {
      const label = tab.textContent?.trim().toLowerCase();
      if (label === 'today' || label === 'politics' || (label && isIdea(label) && SOLD)) { e.preventDefault(); if (label !== page) go(label as Page); }
      if (label === 'opinion' || label === 'punch') { e.preventDefault(); go('punch'); }
      if (label === 'finance') { e.preventDefault(); go('finance'); }
      if (label === 'upstream') { e.preventDefault(); go('upstream'); }
      return;
    }
    const ic = t.closest('[data-ic]') as HTMLElement | null;
    const icon = ic?.dataset.ic || '';
    if (toast && /bookmark/.test(icon)) setPop({ kind: 'toast' });
  };
  useEffect(() => {
    if (pop?.kind !== 'toast') return;
    const t = setTimeout(() => setPop(null), 3200);
    return () => clearTimeout(t);
  }, [pop]);
  // Finance's scroll: once the masthead is under the nav, the bar is pinned, its rule spans the window and the logo
  // moves up into the nav
  useEffect(() => {
    const html = document.documentElement;
    const mast = root.current?.querySelector('.fr[data-n="div.top"]');
    if (!mast || surface !== 'web') { html.classList.remove('pinned'); return; }
    const io = new IntersectionObserver(([e]) => html.classList.toggle('pinned', !e.isIntersecting), { rootMargin: `-${Math.round(64 * z)}px 0px 0px 0px`, threshold: 0 });
    io.observe(mast);
    return () => { io.disconnect(); html.classList.remove('pinned'); };
  }, [data, surface, z]);

  if (!data || !opts) return <div className="loading" />;
  const W = data.frame.w;
  const nav = surface === 'app' ? find(data.frame.tree, (x) => x.cs === 'Navbar') : null;
  return (
    <div className="zoom" key={name} style={{ zoom: z, marginTop: -sbH }} onClick={onClick} ref={root}>
      <FrameView f={data.frame} o={opts} wide={!phone} />
      {status && <div className="fx-top" style={{ width: W, height: status.h }}><NodeView n={status} o={opts} /></div>}
      {surface === 'app' && (
        <>
          <MenuEditor base={BASE} open={edit} vh={vh} onClose={() => setEdit(false)}
            onSaved={(prev) => { setEdit(false); setUndo(prev); }}
            status={status ? <div style={{ position: 'relative', height: status.h }}><NodeView n={status} o={opts} /></div> : null} />
          <MenuToast base={BASE} show={!!undo} bottom={(nav ? nav.h : 0) + 12}
            onUndo={() => { if (undo) setMenu(undo); setUndo(null); }} onClose={() => setUndo(null)} />
        </>
      )}
      {toast && (
        <div className={'pop-toast' + (pop?.kind === 'toast' ? ' on' : '')} style={{ width: toast.w, height: toast.h, left: toast.x, bottom: (nav ? nav.h : 0) + 12 }} role="status" aria-live="polite">
          {pop?.kind === 'toast' && <NodeView n={toast} o={opts} />}
        </div>
      )}
    </div>
  );
}

// where a page lives: Today and Politics in this app, Punch and Finance in their own builds
const HUB_BASE = import.meta.env.BASE_URL;
function srcFor(page: Page, surface: Surface, theme: Theme, tint: Tint, opts: { phone: boolean; intro: boolean; authors?: Authors }) {
  if (page === 'punch') return `${HUB_BASE}punch/index.html?hub=1&theme=${theme}&tint=${tint}&authors=${opts.authors || 'sans'}${opts.intro ? '' : '&intro=0'}&b=${__BUILD__}`;
  // Upstream is version 74, a responsive site: inside the phone it is its mobile layout
  if (page === 'upstream') return `${HUB_BASE}upstream/index.html?v=74&panel=0&hub=1${opts.phone ? '&embed=1' : ''}&theme=${theme}&b=${__BUILD__}`;
  // Finance inside the phone frame is its embed (status bar included); full window it is the site itself
  if (page === 'finance') return `${HUB_BASE}finance/index.html?v=77&panel=0&hub=1${opts.phone ? '&embed=1' : ''}&surface=${surface}&theme=${theme}&b=${__BUILD__}`;
  return `${location.pathname}?embed=1&page=${page}&surface=${surface}&theme=${theme}&b=${__BUILD__}`;
}

function Stage({ page, surface, theme, tint, authors, onPage, onGo }: { page: Page; surface: Surface; theme: Theme; tint: Tint; authors: Authors; onPage: (p: Page) => void; onGo: (p: Page) => void }) {
  const [frameSrc, setFrameSrc] = useState(() => srcFor(page, surface, theme, tint, { phone: true, intro: true, authors }));
  const frame = useRef<HTMLIFrameElement>(null);
  // the phone tells us when its tabs changed its page ({ dwPage }: we only follow), or asks us to open another
  // page ({ dwGo }: Punch and Finance live in other builds); we reload on our changes (surface, theme, a page picked)
  const inner = useRef(page);
  const last = useRef({ page, surface, theme });
  useEffect(() => {
    const on = (e: MessageEvent) => {
      const d = e.data || {};
      if (d.dwPage) { inner.current = d.dwPage; onPage(d.dwPage); }
      if (d.dwGo) onGo(d.dwGo);
    };
    addEventListener('message', on);
    return () => removeEventListener('message', on);
  }, [onPage, onGo]);
  useEffect(() => {
    const prev = last.current;
    last.current = { page, surface, theme };
    const ours = page !== inner.current;
    inner.current = page;
    if (!ours && prev.surface === surface && prev.theme === theme) return;
    // Punch changes theme in place (no second entrance)
    if (!ours && page === 'punch' && prev.surface === surface) { frame.current?.contentWindow?.postMessage({ dwTheme: theme }, '*'); return; }
    setFrameSrc(srcFor(page, surface, theme, tint, { phone: true, intro: ours, authors }));
  }, [surface, theme, page]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (page === 'punch') frame.current?.contentWindow?.postMessage({ dwTint: tint }, '*'); }, [tint, page]);
  useEffect(() => { if (page === 'punch') frame.current?.contentWindow?.postMessage({ dwAuthors: authors }, '*'); }, [authors, page]);
  return (
    <div className="stage">
      <div className="stage-dev">
        <iframe ref={frame} key={frameSrc} title={surface === 'app' ? 'The Daily Wire app' : 'The Daily Wire mobile site'} src={frameSrc} />
      </div>
    </div>
  );
}

// Punch and Finance on the desktop site (and full screen on a real phone): their page fills the window
function HostedPage({ page, surface, theme, tint, authors, go, onLift }: { page: Hosted; surface: Surface; theme: Theme; tint: Tint; authors: Authors; go: (p: Page) => void; onLift: (px: number) => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  // Upstream and Finance take their theme from the address (they reload); Punch changes in place
  const src = useMemo(() => srcFor(page, surface, theme, tint, { phone: false, intro: true, authors }), [page, surface, page === 'punch' ? '' : theme]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (page === 'punch') frame.current?.contentWindow?.postMessage({ dwTheme: theme }, '*'); }, [theme, page]);
  useEffect(() => { if (page === 'punch') frame.current?.contentWindow?.postMessage({ dwTint: tint }, '*'); }, [tint, page]);
  useEffect(() => { if (page === 'punch') frame.current?.contentWindow?.postMessage({ dwAuthors: authors }, '*'); }, [authors, page]);
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      const d = e.data || {};
      if (d.dwGo) go(d.dwGo);
      if (typeof d.dwLift === 'number') onLift(d.dwLift);
    };
    addEventListener('message', on);
    document.documentElement.classList.add('hosted');
    return () => { removeEventListener('message', on); document.documentElement.classList.remove('hosted'); onLift(0); };
  }, [go, onLift]);
  return <iframe ref={frame} key={src} className="hub-frame" title={`${NAMES[page]} - The Daily Wire`} src={src} />;
}

function Switch({ surface, theme, tint, authors, set, page, go, lift }: { surface: Surface; theme: Theme; tint: Tint; authors: Authors; set: (p: Partial<{ surface: Surface; theme: Theme; tint: Tint; authors: Authors }>) => void; page: Page; go: (p: Page) => void; lift: number }) {
  const [narrow, setNarrow] = useState(narrowNow);
  useEffect(() => {
    const mq = matchMedia('(max-width: 600px)');
    const on = () => setNarrow(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  // Punch and Upstream are sites: no app surface
  const all: [Surface, string][] = narrow ? [['mobile', 'Web'], ['app', 'App']] : [['web', 'Desktop'], ['mobile', 'Mobile web'], ['app', 'App']];
  const opts = noApp(page) ? all.filter(([k]) => k !== 'app') : all;
  const cur = narrow && surface === 'web' ? 'mobile' : surface;
  return (
    <div className="sw" role="group" aria-label="Surface and theme" style={lift ? { bottom: lift + 4 } : undefined}>
      <div className="sw-seg">
        {opts.map(([k, l]) => <button key={k} aria-pressed={cur === k} onClick={() => { set({ surface: k }); scrollTo(0, 0); }}>{l}</button>)}
      </div>
      <div className="sw-seg">
        {(['dark', 'light'] as const).map((t) => <button key={t} aria-pressed={theme === t} onClick={() => set({ theme: t })}>{t === 'dark' ? 'Dark' : 'Light'}</button>)}
      </div>
      {page === 'punch' && (
        <div className="sw-seg" role="group" aria-label="Punch background">
          {(['red', 'neutral'] as const).map((t) => <button key={t} aria-pressed={tint === t} onClick={() => set({ tint: t })}><i className={'sw-dot ' + t} aria-hidden="true" />{t === 'red' ? 'Red' : 'Neutral'}</button>)}
        </div>
      )}
      {page === 'punch' && (
        <div className="sw-seg" role="group" aria-label="Punch author names">
          <button aria-pressed={authors === 'serif'} onClick={() => set({ authors: authors === 'serif' ? 'sans' : 'serif' })}><i className="sw-aa" aria-hidden="true">Aa</i>Serif authors</button>
        </div>
      )}
      {SOLD && (
        <div className="sw-seg sw-ideas" role="group" aria-label="Sponsored category">
          {IDEAS.map((i) => <button key={i} aria-pressed={page === i} onClick={() => { go(i); scrollTo(0, 0); }}>{CATS[i].name}</button>)}
        </div>
      )}
    </div>
  );
}

// Mouse users drag the sideways rows (a phone swipes them; a trackpad scrolls them). A drag doesn't click.
function useDragScroll() {
  useEffect(() => {
    let el: HTMLElement | null = null, x0 = 0, s0 = 0, moved = false;
    const down = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      el = (e.target as HTMLElement).closest('.fsc');
      if (!el) return;
      x0 = e.clientX; s0 = el.scrollLeft; moved = false;
    };
    const move = (e: PointerEvent) => {
      if (!el) return;
      const dx = e.clientX - x0;
      if (!moved && Math.abs(dx) > 4) { moved = true; el.classList.add('drag'); }
      if (moved) el.scrollLeft = s0 - dx;
    };
    const up = () => {
      if (el) el.classList.remove('drag');
      if (moved) addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); }, { capture: true, once: true });
      el = null;
    };
    addEventListener('pointerdown', down);
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    return () => { removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
  }, []);
}

export function App() {
  useDragScroll();
  const [st, setSt] = useState(readState);
  const [narrow, setNarrow] = useState(narrowNow);
  const [lift, setLift] = useState(0);
  useEffect(() => {
    const mq = matchMedia('(max-width: 600px)');
    const on = () => setNarrow(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  useEffect(() => { writeState(st); document.documentElement.dataset.theme = st.theme; }, [st]);
  useEffect(() => { if (!EMBED) document.title = `${NAMES[st.page] || 'Daily Wire'} - The Daily Wire`; }, [st.page]);
  const set = useCallback((p: Partial<typeof st>) => setSt((s) => ({ ...s, ...p })), []);
  const go = useCallback((page: Page) => {
    // inside the phone, Punch and Finance are other builds: the host swaps the frame
    if (EMBED && parent !== window && isHosted(page)) { parent.postMessage({ dwGo: page }, '*'); return; }
    setSt((s) => ({ ...s, page, surface: noApp(page) && s.surface === 'app' ? 'mobile' : s.surface }));
    if (!EMBED) scrollTo(0, 0);
    if (EMBED && parent !== window) parent.postMessage({ dwPage: page }, '*');
  }, []);
  // on a phone the desktop surface makes no sense: show the mobile site
  const surface: Surface = narrow && !EMBED && st.surface === 'web' ? 'mobile' : st.surface;
  const own = EMBED || surface === 'web' || narrow;
  document.documentElement.dataset.surface = surface;
  const page = st.page;
  return (
    <>
      {isHosted(page) && own && !EMBED
        ? <HostedPage page={page} surface={surface} theme={st.theme} tint={st.tint} authors={st.authors} go={go} onLift={setLift} />
        : own ? <PageView page={page} surface={surface} theme={st.theme} go={go} real={narrow && !EMBED} />
        : <Stage page={page} surface={surface} theme={st.theme} tint={st.tint} authors={st.authors} onPage={(p) => setSt((s) => ({ ...s, page: p }))} onGo={go} />}
      {!EMBED && <Switch surface={surface} theme={st.theme} tint={st.tint} authors={st.authors} set={set} page={page} go={go} lift={isHosted(page) && own ? lift : 0} />}
    </>
  );
}
