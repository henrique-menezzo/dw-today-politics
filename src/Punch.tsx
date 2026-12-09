// Opinion as "Punch". The branding team's page (DW WIP Q4 › [CO] - Punch category page) is one art-directed page;
// a category page is filled by editors, with 16:9 and 1:1 pictures, and the same stories show up on Today. So Punch
// is the Politics page with the same components and hierarchy, and the brand comes in three ways:
//   · the name: the Punch mark takes the category title's place (same spot and scale as "Politics");
//   · the paper: every neutral of the DS (grounds, surfaces, rules, grey text) maps to a warm paper ramp, light and dark;
//   · the voice: opinion headlines in Caslon, the DS "exclusive" tone the Today page already uses for opinion.
// One new component, "Columnists" (face + name, fed by the authors list), sits after the top stories.
import type { Assets, FNode, Frame } from './Figma';

type Surface = 'web' | 'mobile' | 'app';
type Theme = 'dark' | 'light';

export const LOGO = '2cb872b7e0578252'; // the Punch mark, 489 x 142, from the branding page
export const LOGO_RATIO = 489 / 142;

// real columns from dailywire.com/topic/opinion (Nov 2026), each with a 16:9 picture and, for some, a 1:1 crop
export type Post = { id: string; t: string; by: string; mins: number; ago: string; dek?: string; sq?: boolean };
export const POSTS: Post[] = [
  { id: 'mw1', t: 'Russell Brand Just Got Railroaded By The Courts', by: 'Matt Walsh', mins: 28, ago: '2h ago', dek: 'Criticizing the lockdowns was blasphemy. The Left simply could not let this stand.', sq: true },
  { id: 'op01', t: 'The Three Values That Are The Real Keys To America’s Greatness', by: 'Brenda Hafera', mins: 6, ago: '1h ago', dek: 'What makes America, America?', sq: true },
  { id: 'op02', t: 'They Defended the American Dream. Now Help Them Achieve It.', by: 'Jason Redman', mins: 5, ago: '3h ago', dek: 'Veterans should never have to pay for the benefits they’ve earned.', sq: true },
  { id: 'up01', t: 'The Ugly Double Standard An Army Vet Says America’s Celebration Calendar Reveals', by: 'Jonathan Flora', mins: 5, ago: '5h ago', sq: true },
  { id: 'o11', t: 'Dave Chappelle Tries To Win Back The Left’s Favor By Celebrating Murder', by: 'Matt Walsh', mins: 7, ago: '6h ago' },
  { id: 'o12', t: 'No Promo Codes For The Wicked: Advertisers Ditch Depraved Leftist Podcast', by: 'Chloe Trapanotto', mins: 5, ago: '8h ago' },
  { id: 'o16', t: 'A Father’s Post-Midterm Message To The Conservative Movement', by: 'Gates Garcia', mins: 4, ago: '9h ago' },
  { id: 'o14', t: 'The Religious Left Just Won Big. Where Are The Christian Nationalism Warnings?', by: 'Ericka Andersen', mins: 4, ago: '11h ago' },
  { id: 'o10', t: 'How The Modern Era Of College Sports Is Ruining The College Experience', by: 'Shannon Watkins', mins: 4, ago: '1d ago', dek: 'College athletics should serve education, not the other way around.' },
  { id: 'o13', t: 'The Disturbing Factor Ruining The Crucial Doctor-Patient Relationship', by: 'Jonathan Alpert', mins: 5, ago: '1d ago', dek: 'The American Psychological Association has a bias problem.' },
  { id: 'o15', t: 'The True Cost Of Cheap Sex', by: 'Elisabete Stone', mins: 5, ago: '1d ago', dek: 'Exchanging virtue for pleasure in the whoredom economy.' },
  { id: 'o17', t: 'Bye-Bye, Salon: Ranking The 10 Most Deranged Articles Of The 30 Year Run', by: 'Drew Berkemeyer', mins: 6, ago: '2d ago' },
  { id: 'o18', t: 'The Nightmare Sequel To The Blue Blowout', by: 'Chloe Trapanotto', mins: 4, ago: '2d ago' },
];
export const HEADS: Record<string, string> = { 'Matt Walsh': 'host-walsh', 'Ben Shapiro': 'host-ben', 'Andrew Klavan': 'host-klavan', 'Michael Knowles': 'host-knowles', 'Bethany Mandel': 'au-mandel' };
// the columnists strip: faces exported from the branding page (round crops)
export const COLUMNISTS: [string, string][] = [
  ['Ben Domenech', '5033_309249'], ['Matt Walsh', '5033_309156'], ['Chloe Trapanotto', '5033_309143'],
  ['Michael Knowles', '5033_309162'], ['Cabot Phillips', '5033_309152'], ['Reagan Conrad', '5033_309159'],
];

/* ---------- the paper: DS neutrals -> warm ramp ---------- */
const WARM: Record<Theme, Record<string, string>> = {
  light: {
    '#ffffff': '#f6f4ee', '#fafafa': '#f6f4ee', '#f5f5f5': '#f0ede6', '#f0f0f0': '#ece8df', '#e8e8e8': '#e5e0d6', '#e0e0e0': '#ddd8cc', '#dfdfdf': '#ddd8cc',
    '#d1d1d1': '#d2ccbf', '#c2c2c2': '#c4bdb0', '#b8b8b8': '#b9b2a5', '#a3a3a3': '#a49d90', '#8f8f8f': '#8f897e', '#7a7a7a': '#7b756b',
    '#5c5c5c': '#5d574e', '#424242': '#443f38', '#292929': '#2b2824', '#151515': '#181512',
  },
  dark: {
    '#0a0909': '#13110e', '#151515': '#1c1915', '#1f1f1f': '#24201c', '#292929': '#2e2a25', '#333333': '#38332d', '#424242': '#47423a',
    '#5c5c5c': '#605a50', '#8f8f8f': '#938c80', '#b8b8b8': '#bcb5a8', '#d1d1d1': '#d4cdc0', '#dfdfdf': '#e2dccf', '#fafafa': '#f6f4ee',
  },
};
export const PAPER: Record<Theme, string> = { light: '#f6f4ee', dark: '#13110e' };
export function warm(n: FNode, theme: Theme) {
  const m = WARM[theme];
  const c = (x?: string) => (x && m[x.toLowerCase()]) || x;
  if (n.bg) n.bg = n.bg.map((p) => (p.k === 's' ? { ...p, c: c(p.c)! } : p.k === 'lg' || p.k === 'rg' ? { ...p, st: p.st.map(([t, x]) => [t, c(x)!] as [number, string]) } : p));
  if (n.st) n.st = { ...n.st, c: c(n.st.c)! };
  if (n.tx) n.tx.r = n.tx.r.map((r) => ({ ...r, c: c(r.c) }));
  (n.k || []).forEach((k) => warm(k, theme));
}

/* ---------- filling the components the way a CMS does ---------- */
export const textOf = (n: FNode): string => (n.tx ? n.tx.r.map((r) => r.s).join('') : (n.k || []).map(textOf).join(''));
export function findAll(n: FNode, test: (x: FNode) => boolean, skip?: (x: FNode) => boolean, out: FNode[] = []) {
  if (test(n)) out.push(n);
  if (!skip || !skip(n)) for (const k of n.k || []) findAll(k, test, skip, out);
  return out;
}
export const first = (n: FNode, test: (x: FNode) => boolean, skip?: (x: FNode) => boolean) => findAll(n, test, skip)[0];
export const isFace = (x: FNode) => x.cs === 'Avatar' || x.cs === 'Host Image';
export function setText(t: FNode, s: string, serif = false) {
  const r0 = t.tx!.r[0];
  t.tx!.r = [{ ...r0, s, ...(serif ? { f: 'Libre Caslon Text', w: 500 } : {}) }];
}
export function remove(root: FNode, target: FNode) {
  for (const n of findAll(root, (x) => !!x.k?.includes(target))) n.k = n.k!.filter((k) => k !== target);
}
export function setImg(n: FNode, key: string) {
  n.bg = (n.bg || []).map((p) => (p.k === 'img' ? { k: 'img', h: key, m: 'FILL' } : p));
}
function fill(unit: FNode, p: Post) {
  const head = first(unit, (x) => x.cs === 'Heading-Article-Content');
  const title = head ? first(head, (x) => !!x.tx) : first(unit, (x) => !!x.tx && /^(Body Text|Headline|Title)$/.test(x.n));
  if (title) setText(title, p.t, true);
  const dek = first(unit, (x) => !!x.tx && x.n === 'Description');
  if (dek) { if (p.dek) setText(dek, p.dek); else remove(unit, dek); }
  const byline = first(unit, (x) => x.cs === 'Byline');
  const by = byline && first(byline, (x) => !!x.tx);
  if (by) setText(by, p.by);
  const author = first(unit, (x) => !!x.tx && x.n === 'Author');
  if (author) setText(author, p.by);
  for (const rt of findAll(unit, (x) => !!x.tx && (x.n === 'ReadTime' || x.n === 'Read time'))) setText(rt, `${p.mins} min`);
  for (const d of findAll(unit, (x) => !!x.tx && x.n === 'Publish Date')) setText(d, 'Nov 10, 2026');
  const ago = first(unit, (x) => !!x.tx && x.n === '3 min ago');
  if (ago) setText(ago, p.ago);
  const kind = first(unit, (x) => !!x.tx && /^(Article|Short)$/.test(textOf(x)));
  if (kind) setText(kind, 'Opinion');
  // the picture: the first image that is not a face; 1:1 slots take the square crop when there is one
  const pic = first(unit, (x) => !!x.bg?.some((q) => q.k === 'img'), isFace);
  if (pic) setImg(pic, Math.abs(pic.w / pic.h - 1) < 0.25 && p.sq ? `op:${p.id}-sq` : `op:${p.id}`);
  // the writer's face in the feed: a photo when we have one, initials otherwise
  const face = first(unit, (x) => x.cs === 'Host Image');
  if (face && HEADS[p.by]) setImg(face, `op:${HEADS[p.by]}`);
  const initials = first(unit, (x) => x.cs === 'Avatar' && !first(x, (y) => y.cs === 'Host Image') && !!first(x, (y) => !!y.tx));
  if (initials) { const t = first(initials, (y) => !!y.tx)!; setText(t, p.by.split(' ').map((w) => w[0]).join('').slice(0, 2)); }
}

// the Opinion page from the Politics frame
export function buildOpinion(f: Frame, assets: Assets, surface: Surface, theme: Theme): Frame {
  const root = f.tree;
  for (const p of POSTS) {
    assets[`op:${p.id}`] = { f: `op/${p.id}.webp`, w: 1280, h: 720 };
    if (p.sq) assets[`op:${p.id}-sq`] = { f: `op/${p.id}-sq.webp`, w: 800, h: 800 };
  }
  for (const h of Object.values(HEADS)) assets[`op:${h}`] = { f: `op/${h}.webp`, w: 560, h: 560 };
  const queue = [...POSTS];
  const next = (face?: boolean) => {
    if (!queue.length) queue.push(...POSTS.slice(4));
    const i = face === undefined ? 0 : queue.findIndex((p) => !!HEADS[p.by] === face);
    return queue.splice(i < 0 ? 0 : i, 1)[0];
  };
  const kids = (root.k || []).slice().sort((a, b) => a.y - b.y);
  const logoLeaf = (h: number, x = 0, y = 0): FNode => ({ n: 'Punch', t: 'Vec', x, y, w: Math.round(h * LOGO_RATIO), h, svg: LOGO, sh: 'x', sv: 'x' });
  const live = (n: string, kind: string, y: number): FNode => ({ n, t: 'Fra', x: 0, y, w: f.w, h: 0, live: kind });
  const out: FNode[] = [];
  for (const k of kids) {
    if (k.cs === 'Live Updates block') {
      // phones: the Punch mark where the category's first block starts, aligned to the 16 margin
      out.push({ n: 'Punch nameplate', t: 'Fra', x: 0, y: k.y, w: f.w, h: 76, L: { d: 'V', g: 0, p: [24, 16, 8, 16], pa: 'MIN', ca: 'MIN' }, sh: 'f', sv: 'h', k: [logoLeaf(44, 16, 24)], ...{ end: k.y + k.h } });
      continue;
    }
    if (k.n === 'Top stories' && first(k, (x) => x.cs === 'Live Updates block')) {
      // web: keep the title row, the mark in place of "Politics"
      k.k = (k.k || []).filter((c) => c.cs !== 'Live Updates block');
      const title = first(k, (x) => x.n === 'Title');
      if (title) { title.k = [logoLeaf(56)]; title.h = 56; title.w = Math.round(56 * LOGO_RATIO); }
      out.push(k);
      continue;
    }
    out.push(k);
    const isTop = (surface === 'web' && k.n === 'Top stories') || (surface !== 'web' && k.n === 'Frame 1010105255');
    if (isTop) {
      // the lead, then the stories beside or under it, in order (an ArticleBlock inside a lead or a card is part of it)
      // desktop: a side story is an article.card (its square picture sits beside the ArticleBlock)
      const isUnit = (x: FNode) => x.n === 'article.card' || x.cs === 'Top story / Lead' || x.cs === 'Article Card' || x.cs === 'ArticleBlock';
      const units = findAll(k, isUnit, isUnit);
      // app: the lead's picture is a sibling slide of its ArticleBlock
      const slide = surface === 'app' ? first(k, (x) => /^Slide 16:9/.test(x.n)) : undefined;
      units.forEach((u, i) => {
        const p = next();
        fill(u, p);
        if (i === 0 && slide) { const pic = first(slide, (x) => !!x.bg?.some((q) => q.k === 'img')); if (pic) setImg(pic, `op:${p.id}`); }
      });
      out.push(live('Columnists', 'columnists', k.y + k.h));
    }
  }
  // the editor's section row and the feed, filled from what is left
  for (const k of out) {
    for (const t of findAll(k, (x) => !!x.tx)) {
      const s = textOf(t);
      if (s === 'Shorts About Politics') setText(t, 'Shorts About Opinion');
      if (s === 'The Hegseth Impeachment') setText(t, 'The Midterms, Argued');
      if (s === 'More on Politics') setText(t, 'More From Punch');
    }
    if (k.n === 'The Hegseth Impeachment' || k.n === 'article-container') findAll(k, (x) => x.cs === 'Article Card').forEach((u) => fill(u, next()));
    for (const card of findAll(k, (x) => x.cs === 'Card Feed' && /Content=Article/.test(x.cv || ''))) fill(card, next(!!first(card, (x) => x.cs === 'Host Image')));
  }
  // restack: blocks keep the gaps they had; the live blocks bring their own spacing
  let cursor = 0, prevEnd = 0, prevLive = false;
  for (const k of out) {
    const gap = k.live || prevLive ? 0 : Math.max(0, k.y - prevEnd);
    const oy = k.y;
    k.y = cursor + gap;
    cursor = k.y + k.h; prevEnd = (k as FNode & { end?: number }).end ?? oy + k.h; prevLive = !!k.live;
  }
  root.k = out;
  warm(root, theme);
  root.bg = [{ k: 's', c: PAPER[theme] }];
  // Opinion is the selected tab (web and mobile web; the app's tabs are live)
  const tabs = findAll(root, (n) => !!n.cs && /^Tab Element/.test(n.cs));
  const sel = tabs.find((t) => /Selected/.test(t.cv || '')), op = tabs.find((t) => textOf(t).trim() === 'Opinion');
  if (sel && op && sel !== op) {
    const ts = first(sel, (x) => !!x.tx)!, to = first(op, (x) => !!x.tx)!;
    const a = ts.tx!.r[0], b = to.tx!.r[0];
    [a.w, b.w] = [b.w, a.w]; [a.c, b.c] = [b.c, a.c]; [a.v, b.v] = [b.v, a.v];
    [sel.st, op.st] = [op.st, sel.st]; [sel.cv, op.cv] = [op.cv, sel.cv];
  }
  return f;
}

// Today: the same stories carry the Punch mark where they appear (the Opinion Board header)
export function markToday(f: Frame) {
  for (const t of findAll(f.tree, (x) => !!x.tx && textOf(x) === 'Opinion Board')) {
    const h = 20;
    Object.assign(t, { tx: undefined, t: 'Vec', svg: LOGO, y: t.y - 2, h, w: Math.round(h * LOGO_RATIO) });
  }
  return f;
}

/* ---------- the new component: Columnists ---------- */
export function Columnists({ base, phone }: { base: string; phone: boolean }) {
  return (
    <section className={'pc' + (phone ? ' ph' : '')} aria-label="Columnists">
      {!phone && <i className="pc-div" aria-hidden="true" />}
      <h2 className="pc-h">Columnists</h2>
      <div className="pc-row">
        {COLUMNISTS.map(([name, png]) => (
          <a key={name} href="#" className="pc-c" onClick={(e) => e.preventDefault()}>
            <img src={`${base}png/${png}.webp`} alt="" loading="lazy" />
            <span>{name}</span>
          </a>
        ))}
      </div>
    </section>
  );
}
