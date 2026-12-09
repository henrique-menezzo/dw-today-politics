// Category pages sold to one advertiser: the Politics page (same components, same hierarchy, same rhythm) filled
// with a category's real stories, and the sponsorship in four places, as the category kit says (Finance x Polymarket):
//   · "Presented by" under the category name;
//   · a sponsor module after the top stories: something the reader uses (a reading, a calculator, the lines), with
//     the partner's message beside it, in the partner's colors only inside the creative;
//   · a rail module (desktop: the left rail beside the feed; phones: before the feed);
//   · the billboard (desktop) carries the same partner.
// The stories are curated for the partner: nothing an advertiser would refuse to sit next to.
import type { Assets, FNode, Frame } from './Figma';
import DATA from './ideas-data.json';
import { HEADS, findAll, first, isFace, remove, setImg, setText, textOf } from './Punch';

type Surface = 'web' | 'mobile' | 'app';
type Theme = 'dark' | 'light';
export type Idea = 'faith' | 'economy' | 'sports' | 'lifestyle';
export const IDEAS: Idea[] = ['faith', 'economy', 'sports', 'lifestyle'];
type Item = { id: string; t: string; by: string; dek: string; kind: string; mins: number | null; dur: string | null; op: boolean | null };

export type Brand = { name: string; kind: string; bg: string; ink: string; accent: string; on: string };
type Cat = {
  name: string; brand: Brand; feature: string; rail: string;
  lead: string[]; coll: { name: string; ids: string[] }; skip: string[]; eps: string[]; shorts: string[];
};
export const CATS: Record<Idea, Cat> = {
  faith: {
    name: 'Faith', feature: 'Pray With Today’s Gospel', rail: 'Pray For',
    brand: { name: 'Hallow', kind: 'Prayer app', bg: '#241a3d', ink: '#f6f1e7', accent: '#e8c77a', on: '#1a1230' },
    lead: ['1185623', '1176769', '1188079', '1210573', '1219505', '1222007'],
    coll: { name: 'Faith And The Culture', ids: ['1218993', '1215189', '1148711', '1191537'] },
    skip: ['1222743', '1221649', '1216605', '1214515', '1191183'],
    eps: ['d9eda1462e7', '34cc7e87579', '05fa8f684f7', '0c02aec4bd8', '824ad5fbaaa', '7609d893cb2'],
    shorts: ['6d47fb5e0e5', '41e41c64a36', '7c4c477a07c', 'efe1a906113', 'db40ae6e2e0', '85ae4e86d13'],
  },
  economy: {
    name: 'Economy', feature: 'What Your Dollar Is Worth', rail: 'Metals Today',
    brand: { name: 'Birch Gold Group', kind: 'Precious metals', bg: '#13241c', ink: '#f4efe2', accent: '#d9b44a', on: '#13241c' },
    lead: ['1216263', '1214149', '1220823', '1215933', '1219935', '1142283'],
    coll: { name: 'The Nvidia Shake-Up', ids: ['1218283', '1218001', '1216381', '1219313'] },
    skip: ['1216741'],
    eps: ['c7fa0ef1be8', '9c41ee18571', '5d617c37129', '6941219fa24', '4610f181106'],
    shorts: ['ee3af6d9349', 'f1ae6163c47', '5d9b19285c1', '64efa420d47', '432ab22fe8a', 'ee4ec0209dd'],
  },
  sports: {
    name: 'Sports', feature: 'Lines This Week', rail: 'Lines That Moved',
    brand: { name: 'DraftKings', kind: 'Sportsbook', bg: '#0e110e', ink: '#ffffff', accent: '#61c13a', on: '#0e110e' },
    lead: ['1219551', '1220099', '1222709', '1221267', '1222899', '1222869'],
    coll: { name: 'College Football’s Reckoning', ids: ['1221583', '1221525', '1220365', '1221975'] },
    skip: ['1222971'],
    eps: ['5a7a650df76', 'fe112844477', '373895de58b', 'b3054e20065', '7170abaad1f', '3bc8ba75221'],
    shorts: [],
  },
  lifestyle: {
    name: 'Lifestyle', feature: 'Thanksgiving, Sorted', rail: 'Cook It Right',
    brand: { name: 'Good Ranchers', kind: 'American meat', bg: '#14233f', ink: '#fbf7f0', accent: '#d6303f', on: '#ffffff' },
    lead: ['1222395', '1220173', '1218075', '1220847', '1219527', '1178497'],
    coll: { name: 'Thanksgiving Week', ids: ['1218641', '1221783', '1219217', '1217951'] },
    skip: ['1222843', '1218811', '1215711', '1222307', '1215921', '1215101', '1209767', '1209357', '1211341'],
    eps: ['3d9f8dd32a5', 'e61b6e8aed7', '4fad41d00b9', '2d8efed0977'],
    shorts: ['b09dcea3ade', '3578c9b0322', '754b097790d', '2fba6de5c50', '5274618efb1', '2ea11152262'],
  },
};
export const isIdea = (p: string): p is Idea => (IDEAS as string[]).includes(p);
// the partner's line and button, also used by the native card in the feed (Sponsors.tsx has the rest)
export const COPY_HEAD: Record<Idea, string> = { faith: 'Ten minutes a day with God.', economy: 'Own something they can’t print.', sports: 'Bet $5, get $200 in bonus bets.', lifestyle: 'Thanksgiving, from American ranches.' };
export const COPY_CTA: Record<Idea, string> = { faith: 'Try Hallow free', economy: 'Get the free kit', sports: 'Claim the offer', lifestyle: 'Shop the box' };

const AGO = ['12m ago', '38m ago', '1h ago', '2h ago', '3h ago', '4h ago', '6h ago', '8h ago', '10h ago', '1d ago', '1d ago', '2d ago', '2d ago', '3d ago'];
const initials = (s: string) => s.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

export function buildCategory(f: Frame, assets: Assets, surface: Surface, theme: Theme, idea: Idea): Frame {
  void theme;
  const c = CATS[idea];
  const d = (DATA as Record<string, { articles: Item[]; episodes: Item[]; shorts: Item[] }>)[idea];
  const key = (id: string, sq = false) => `cat:${idea}:${id}${sq ? '-sq' : ''}`;
  for (const a of d.articles) {
    assets[key(a.id)] = { f: `cat/${idea}/${a.id}.webp`, w: 1280, h: 720 };
    assets[key(a.id, true)] = { f: `cat/${idea}/${a.id}-sq.webp`, w: 800, h: 800 };
  }
  for (const e of d.episodes) assets[key(e.id)] = { f: `cat/${idea}/${e.id}.webp`, w: 1280, h: 720 };
  for (const s of d.shorts) assets[key(s.id)] = { f: `cat/${idea}/${s.id}.webp`, w: 720, h: 1280 };
  const byId = new Map(d.articles.map((a) => [a.id, a]));
  const pick = (ids: string[]) => ids.map((id) => byId.get(id)).filter(Boolean) as Item[];
  const lead = pick(c.lead);
  const coll = pick(c.coll.ids);
  const used = new Set([...c.lead, ...c.coll.ids, ...c.skip]);
  const rest = d.articles.filter((a) => !used.has(a.id));
  const top = [...lead];
  const feed = [...rest];
  const eps = c.eps.map((id) => d.episodes.find((e) => e.id === id)).filter(Boolean) as Item[];
  const shorts = c.shorts.map((id) => d.shorts.find((s) => s.id === id)).filter(Boolean) as Item[];
  let ago = 0;

  // the hosts' faces the frame already carries (an author without one gets the DW mark)
  const faces: Record<string, string> = {};
  for (const h of findAll(f.tree, (x) => x.cs === 'Host Image')) {
    const m = /(?:Host|Background)=([^,]+)/.exec(h.cv || '');
    const img = h.bg?.find((p) => p.k === 'img') as { h: string } | undefined;
    if (m && img) faces[m[1]] = img.h;
  }
  const face = (by: string) => faces[by] || (HEADS[by] ? `op:${HEADS[by]}` : faces['DW Logo']);

  const story = (u: FNode, p: Item) => {
    const head = first(u, (x) => x.cs === 'Heading-Article-Content');
    const title = head ? first(head, (x) => !!x.tx) : first(u, (x) => !!x.tx && /^(Body Text|Headline|Title)$/.test(x.n));
    if (title) setText(title, p.t, !!p.op);
    const dek = first(u, (x) => !!x.tx && x.n === 'Description');
    if (dek) { if (p.dek) setText(dek, p.dek); else remove(u, dek); }
    const byline = first(u, (x) => x.cs === 'Byline');
    const by = byline && first(byline, (x) => !!x.tx);
    if (by) setText(by, p.by);
    const author = first(u, (x) => !!x.tx && x.n === 'Author');
    if (author) setText(author, p.by);
    for (const rt of findAll(u, (x) => !!x.tx && (x.n === 'ReadTime' || x.n === 'Read time'))) if (p.mins) setText(rt, `${p.mins} min`);
    for (const t of findAll(u, (x) => !!x.tx && x.n === 'Publish Date')) setText(t, 'Nov 20, 2026');
    const when = first(u, (x) => !!x.tx && x.n === '3 min ago');
    if (when) setText(when, AGO[Math.min(ago++, AGO.length - 1)]);
    const kind = first(u, (x) => !!x.tx && /^(Article|Short)$/.test(textOf(x)));
    if (kind && p.op) setText(kind, 'Opinion');
    const pic = first(u, (x) => !!x.bg?.some((q) => q.k === 'img'), isFace);
    if (pic) setImg(pic, key(p.id, Math.abs(pic.w / pic.h - 1) < 0.25));
    const host = first(u, (x) => x.cs === 'Host Image');
    if (host && face(p.by)) setImg(host, face(p.by));
    const ini = first(u, (x) => x.cs === 'Avatar' && !first(x, (y) => y.cs === 'Host Image') && !!first(x, (y) => !!y.tx));
    if (ini) setText(first(ini, (y) => !!y.tx)!, initials(p.by));
  };
  const media = (u: FNode, p: Item) => {
    const title = first(u, (x) => !!x.tx && /^(Title|Body Text|Headline|Caption)$/.test(x.n));
    if (title) setText(title, p.t);
    // the Figma title is 16 wider than its Episode Card: it fills the card instead
    if (title && u.cs === 'Episode Card') title.sh = 'f';
    const lb = first(u, (x) => x.cs === 'Link Button');
    const lbt = lb && first(lb, (x) => !!x.tx);
    if (lbt && p.by) setText(lbt, p.by);
    for (const r of findAll(u, (x) => !!x.tx && x.n === 'Reads')) if (p.dur) setText(r, p.dur);
    for (const t of findAll(u, (x) => !!x.tx && x.n === 'Publish Date' && /\d{4}/.test(textOf(x)))) setText(t, 'Nov 19, 2026');
    const when = first(u, (x) => !!x.tx && x.n === '3 min ago');
    if (when) setText(when, AGO[Math.min(ago++, AGO.length - 1)]);
    const pic = first(u, (x) => !!x.bg?.some((q) => q.k === 'img'), isFace);
    if (pic) setImg(pic, key(p.id));
    const host = first(u, (x) => x.cs === 'Host Image');
    if (host && face(p.by)) setImg(host, face(p.by));
    const ini = first(u, (x) => x.cs === 'Avatar' && !first(x, (y) => y.cs === 'Host Image') && !!first(x, (y) => !!y.tx));
    if (ini && p.by) setText(first(ini, (y) => !!y.tx)!, initials(p.by));
  };
  // fill the cards of a kind in order; the ones left without a story leave the row
  const fillAll = (root: FNode, test: (x: FNode) => boolean, items: Item[], fn: (u: FNode, p: Item) => void, reuse = false) => {
    const cards = findAll(root, test, test);
    cards.forEach((u, i) => {
      const p = reuse ? items[i % Math.max(1, items.length)] : items.shift();
      if (p) fn(u, p); else remove(root, u);
    });
  };

  const root = f.tree;
  const kids = (root.k || []).slice().sort((a, b) => a.y - b.y);
  // where every block of the frame ended, the ones that leave included (for the gaps when restacking)
  const spans = kids.map((k) => [k.y, k.y + k.h] as const);
  const endBefore = (y: number) => Math.max(0, ...spans.filter(([a, b]) => a < y - 0.5 && b <= y + 8).map(([, b]) => b));
  const live = (n: string, kind: string, y: number, h = 0): FNode => ({ n, t: 'Fra', x: 0, y, w: f.w, h, live: kind });
  const out: FNode[] = [];
  for (const k of kids) {
    if (k.cs === 'Live Updates block') { out.push({ ...live('Category', 'catname', k.y), ...{ end: k.y + k.h } }); continue; }
    if (k.n === 'Top stories' && first(k, (x) => x.cs === 'Live Updates block')) {
      // desktop: the title row, then "Presented by" 16 under it (the Title is a vertical stack, 16 apart)
      k.k = (k.k || []).filter((x) => x.cs !== 'Live Updates block');
      const title = first(k, (x) => x.n === 'Title');
      const t = title && first(title, (x) => !!x.tx);
      if (title && t) {
        setText(t, c.name);
        title.k = [t, { n: 'Presented', t: 'Fra', x: 0, y: t.h + 16, w: 420, h: 18, live: 'presented', sh: 'x', sv: 'x' }];
        title.w = 420; title.h = t.h + 16 + 18;
      }
      // the rule under it comes 48 below "Presented by" (the block's 48 + the next one's 24 left a 72 gap)
      if (k.L) k.L = { ...k.L, p: [k.L.p[0], k.L.p[1], 24, k.L.p[3]] };
      out.push(k);
      continue;
    }
    const isShorts = k.n === 'Shorts About Politics' || k.n === 'Happening Now';
    if (isShorts && shorts.length < 3) continue; // a section that can't be filled leaves
    out.push(k);
    const isTop = (surface === 'web' && k.n === 'Top stories') || (surface !== 'web' && k.n === 'Frame 1010105255');
    if (isTop) {
      // desktop: a side story is an article.card (its square picture sits beside the ArticleBlock)
      const isUnit = (x: FNode) => x.n === 'article.card' || x.cs === 'Top story / Lead' || x.cs === 'Article Card' || x.cs === 'ArticleBlock';
      const units = findAll(k, isUnit, isUnit);
      const slide = surface === 'app' ? first(k, (x) => /^Slide 16:9/.test(x.n)) : undefined;
      units.forEach((u, i) => {
        const p = top.shift() || feed.shift();
        if (!p) return;
        story(u, p);
        if (i === 0 && slide) { const pic = first(slide, (x) => !!x.bg?.some((q) => q.k === 'img')); if (pic) setImg(pic, key(p.id)); }
      });
      out.push(live('Sponsor feature', 'sponsor-feature', k.y + k.h));
    }
    if (k.n === 'Related Episodes' || k.n === 'Topics') fillAll(k, (x) => x.cs === 'Episode Card' || x.cs === 'Podcast Spotlight Card', eps, media);
    if (/^Billboard/.test(k.n)) { const slot = first(k, (x) => x.n === 'Banner Slot'); if (slot) Object.assign(slot, { k: [], bg: undefined, L: undefined, sh: 'x', sv: 'x', live: 'billboard' }); }
    // every ad unit on a sold category is the partner's: the native card in the feed too
    for (const ad of findAll(k, (x) => x.cs === 'Card Feed Ad')) {
      const av = first(ad, (x) => x.cs === 'Avatar');
      if (av) Object.assign(av, { k: [], bg: undefined, live: 'admark' });
      const body = first(ad, (x) => !!x.tx && x.n === 'Body Text');
      if (body) setText(body, COPY_HEAD[idea]);
      const desc = first(ad, (x) => !!x.tx && x.n === 'Description');
      if (desc) setText(desc, `Paid for by ${c.brand.name}.`);
      const th = first(ad, (x) => x.cs === 'Thumbnail');
      if (th) Object.assign(th, { k: [], bg: undefined, live: 'adart' });
      const cap = first(ad, (x) => x.n === 'Frame 1618875552');
      const ct = cap ? findAll(cap, (x) => !!x.tx) : [];
      if (ct[0]) setText(ct[0], c.brand.name.toUpperCase());
      if (ct[1]) setText(ct[1], c.brand.kind);
      const lab = first(ad, (x) => !!x.tx && x.n === 'LABEL');
      if (lab) setText(lab, COPY_CTA[idea].toUpperCase());
    }
    if (isShorts) fillAll(k, (x) => x.cs === 'Shorts Card ', shorts.slice(), media);
    if (k.n === 'The Hegseth Impeachment' || k.n === 'article-container') fillAll(k, (x) => x.cs === 'Article Card', coll, story);
    if (k.n === 'More on Politics' || k.n === 'Container') {
      // desktop: the left rail is the partner's; Trending is the category's most read
      const rails = findAll(k, (x) => x.n === 'Rail');
      const left = rails.find((r) => !!first(r, (x) => x.n === 'Opinion & Commentary'));
      if (left) { left.k = [{ n: 'Sponsor rail', t: 'Fra', x: 0, y: 0, w: left.w, h: 560, live: 'sponsor-rail', sh: 'x', sv: 'h' }]; left.h = 560; }
      // most read: some of the top stories and the collection's first, in another order
      const trending = pick([c.lead[2], c.lead[0], c.lead[4], c.coll.ids[0], c.lead[1]]);
      fillAll(k, (x) => x.n === 'Trending row', trending, story, true);
      // the feed takes the episodes the row above left, or the row's again from the other end; shorts likewise
      const feedEps = eps.length ? eps : (c.eps.map((id) => d.episodes.find((e) => e.id === id)).filter(Boolean) as Item[]).reverse();
      const feedShorts = shorts.slice().reverse();
      for (const card of findAll(k, (x) => x.cs === 'Card Feed')) {
        const cv = card.cv || '';
        const p = /Content=Article/.test(cv) ? feed.shift() : /Content=Episode/.test(cv) ? feedEps.shift() : /Content=Shorts/.test(cv) ? feedShorts.shift() : undefined;
        if (!p) { remove(k, card); continue; }
        if (/Content=Article/.test(cv)) story(card, p); else media(card, p);
      }
    }
    if (surface !== 'web' && k.n === 'The Hegseth Impeachment') out.push(live('Sponsor rail', 'sponsor-rail', k.y + k.h));
    if (surface === 'app' && k.n === 'article-container') out.push(live('Sponsor rail', 'sponsor-rail', k.y + k.h));
  }
  // section names
  for (const k of out) {
    for (const t of findAll(k, (x) => !!x.tx)) {
      const s = textOf(t);
      if (s === 'Shorts About Politics') setText(t, `Shorts About ${c.name}`);
      if (s === 'The Hegseth Impeachment') setText(t, c.coll.name);
      if (s === 'More on Politics') setText(t, `More on ${c.name}`);
    }
  }
  // restack: blocks keep the gap they had to the block above them in the frame (one that left included); the live
  // blocks bring their own spacing
  let cursor = 0, prevLive = false;
  for (const k of out) {
    const gap = k.live || prevLive ? 0 : Math.max(0, k.y - endBefore(k.y));
    k.y = cursor + gap;
    cursor = k.y + k.h; prevLive = !!k.live;
  }
  root.k = out;
  // the category is the selected tab (desktop and mobile web; the app's tabs are live)
  const sel = findAll(root, (n) => !!n.cs && /^Tab Element/.test(n.cs) && /Selected/.test(n.cv || ''))[0];
  const st = sel && first(sel, (x) => !!x.tx);
  if (st) setText(st, c.name);
  return f;
}
