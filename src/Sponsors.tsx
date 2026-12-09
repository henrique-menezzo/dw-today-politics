// What each partner brings to its category page. The rule of the category kit: the reader gets something to use
// (it is why they stop), the partner's message sits beside it in the partner's colors, and everything outside the
// creative stays on DW tokens and DW type. Every module names who paid for it; partner links are rel="sponsored".
// Offers, prices and lines here are made up for the pitch; the readings and the food-safety numbers are real.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { CATS, type Brand, type Idea } from './Ideas';

const stop = (e: React.MouseEvent) => e.preventDefault();
const paint = (b: Brand) => ({ '--b-bg': b.bg, '--b-ink': b.ink, '--b-ac': b.accent, '--b-on': b.on } as CSSProperties);

/* ---------- small icons, drawn in currentColor ---------- */
const I = {
  play: <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" fill="currentColor" />,
  pause: <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" />,
  check: <path d="m5 12.5 4.2 4.2L19 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />,
  out: <path d="M14 5h5v5M19 5l-8 8M17 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />,
  minus: <path d="M6 12h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />,
  plus: <path d="M12 6v12M6 12h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />,
  up: <path d="m7 14 5-5 5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />,
  down: <path d="m7 10 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />,
};
const Ic = ({ n, s = 20 }: { n: keyof typeof I; s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">{I[n]}</svg>;

/* ---------- the header pieces ---------- */
export function Presented({ idea }: { idea: Idea }) {
  const b = CATS[idea].brand;
  return (
    <a href="#" className="sp-pres" rel="sponsored" onClick={stop} aria-label={`Presented by ${b.name}`}>
      <span className="sp-pres-l">Presented by</span><b>{b.name}</b>
    </a>
  );
}
// phones: the category name where the first block starts, with the sponsor under it
export function CatName({ idea }: { idea: Idea }) {
  return (
    <header className="sp-name">
      <h1>{CATS[idea].name}</h1>
      <Presented idea={idea} />
    </header>
  );
}

function Section({ idea, title, phone, rail, children }: { idea: Idea; title: string; phone: boolean; rail?: boolean; children: ReactNode }) {
  const b = CATS[idea].brand;
  return (
    <section className={'sp' + (phone ? ' ph' : '') + (rail ? ' rail' : '')} aria-label={`${title}, sponsored by ${b.name}`}>
      {!phone && !rail && <i className="sp-div" aria-hidden="true" />}
      <div className="sp-head">
        <h2>{title}</h2>
        <span className="sp-paid">Sponsored by {b.name}</span>
      </div>
      {children}
    </section>
  );
}

// the partner's own space: its colors, its message, one button
function Creative({ idea, head, body, cta, legal }: { idea: Idea; head: string; body: string; cta: string; legal?: string }) {
  const b = CATS[idea].brand;
  return (
    <aside className="sp-cr" style={paint(b)} aria-label={`Advertisement from ${b.name}`}>
      <p className="sp-cr-brand"><b>{b.name}</b><span>{b.kind}</span></p>
      <div className="sp-cr-txt">
        <h3>{head}</h3>
        <p>{body}</p>
      </div>
      <div className="sp-cr-foot">
        <a href="#" className="sp-cta" rel="sponsored" onClick={stop}>{cta}<Ic n="out" s={16} /></a>
        {legal && <p className="sp-legal">{legal}</p>}
      </div>
    </aside>
  );
}

/* ============ Faith x Hallow ============ */
const MYSTERIES = ['The Agony in the Garden', 'The Scourging at the Pillar', 'The Crowning with Thorns', 'The Carrying of the Cross', 'The Crucifixion'];
function Gospel() {
  const LEN = 600;
  const [on, setOn] = useState(false);
  const [t, setT] = useState(0);
  const [done, setDone] = useState<number[]>([]);
  useEffect(() => {
    if (!on) return;
    const id = setInterval(() => setT((x) => (x + 1 >= LEN ? (setOn(false), LEN) : x + 1)), 1000);
    return () => clearInterval(id);
  }, [on]);
  const mm = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  return (
    <div className="sp-use sp-gospel">
      <div className="g-read">
        <p className="sp-over">Friday, November 20 · Gospel of the day</p>
        <blockquote className="g-verse">“It is written, My house is the house of prayer: but ye have made it a den of thieves.”</blockquote>
        <p className="g-ref">Luke 19:46 · read Luke 19:45–48</p>
        <div className="g-play">
          <button className="g-btn" aria-label={on ? 'Pause the reflection' : 'Play the reflection'} onClick={() => { if (t >= LEN) setT(0); setOn(!on); }}>
            <Ic n={on ? 'pause' : 'play'} s={22} />
          </button>
          <div className="g-meta">
            <p><b>Reflect on today’s Gospel</b><span>{mm(t)} / {mm(LEN)}</span></p>
            <i className="g-bar" aria-hidden="true"><i style={{ width: `${(t / LEN) * 100}%` }} /></i>
          </div>
        </div>
      </div>
      <div className="g-rosary">
        <p className="sp-over">Today’s Rosary · The Sorrowful Mysteries</p>
        <ol>
          {MYSTERIES.map((m, i) => {
            const d = done.includes(i);
            return (
              <li key={m}>
                <button aria-pressed={d} onClick={() => setDone((x) => (d ? x.filter((y) => y !== i) : [...x, i]))}>
                  <span className="g-n">{d ? <Ic n="check" s={16} /> : i + 1}</span>{m}
                </button>
              </li>
            );
          })}
        </ol>
        <p className="g-count" aria-live="polite">{done.length === 5 ? 'All five prayed today' : `${done.length} of 5 prayed`}</p>
      </div>
    </div>
  );
}
const INTENTIONS: [string, number][] = [['For our nation and its leaders', 18204], ['For the sick and those who care for them', 11930], ['For peace in the Holy Land', 9876], ['For families this Thanksgiving', 7412]];
function Intentions() {
  const [mine, setMine] = useState<number[]>([]);
  return (
    <div className="sp-list">
      {INTENTIONS.map(([t, n], i) => {
        const on = mine.includes(i);
        return (
          <div className="pi" key={t}>
            <div><p className="pi-t">{t}</p><p className="pi-n">{(n + (on ? 1 : 0)).toLocaleString('en-US')} praying</p></div>
            <button className="pi-b" aria-pressed={on} onClick={() => setMine((x) => (on ? x.filter((y) => y !== i) : [...x, i]))}>{on ? <><Ic n="check" s={16} />Prayed</> : 'Pray'}</button>
          </div>
        );
      })}
    </div>
  );
}

/* ============ Economy x Birch Gold ============ */
// CPI-U, annual averages (BLS, 1982-84 = 100); 2025 estimated
const CPI: Record<number, number> = {
  1971: 40.5, 1972: 41.8, 1973: 44.4, 1974: 49.3, 1975: 53.8, 1976: 56.9, 1977: 60.6, 1978: 65.2, 1979: 72.6, 1980: 82.4,
  1981: 90.9, 1982: 96.5, 1983: 99.6, 1984: 103.9, 1985: 107.6, 1986: 109.6, 1987: 113.6, 1988: 118.3, 1989: 124.0, 1990: 130.7,
  1991: 136.2, 1992: 140.3, 1993: 144.5, 1994: 148.2, 1995: 152.4, 1996: 156.9, 1997: 160.5, 1998: 163.0, 1999: 166.6, 2000: 172.2,
  2001: 177.1, 2002: 179.9, 2003: 184.0, 2004: 188.9, 2005: 195.3, 2006: 201.6, 2007: 207.3, 2008: 215.3, 2009: 214.5, 2010: 218.1,
  2011: 224.9, 2012: 229.6, 2013: 233.0, 2014: 236.7, 2015: 237.0, 2016: 240.0, 2017: 245.1, 2018: 251.1, 2019: 255.7, 2020: 258.8,
  2021: 271.0, 2022: 292.7, 2023: 304.7, 2024: 313.7, 2025: 322.2,
};
const Y0 = 1971, Y1 = 2025;
const money = (v: number) => '$' + Math.round(v).toLocaleString('en-US');
function Dollar({ phone }: { phone: boolean }) {
  const [year, setYear] = useState(2000);
  const [amt, setAmt] = useState(100);
  const today = amt * (CPI[Y1] / CPI[year]);
  const lost = 1 - CPI[year] / CPI[Y1];
  // the chart: what $100 from each year takes today
  const W = phone ? 289 : 380, H = phone ? 132 : 168, P = { l: 40, r: 8, t: 8, b: 22 };
  const xs = (y: number) => P.l + ((y - Y0) / (Y1 - Y0)) * (W - P.l - P.r);
  const max = 800;
  const ys = (v: number) => P.t + (1 - v / max) * (H - P.t - P.b);
  const pts = useMemo(() => Object.keys(CPI).map(Number).map((y) => [xs(y), ys(100 * (CPI[Y1] / CPI[y]))] as const), [phone]); // eslint-disable-line react-hooks/exhaustive-deps
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const area = `${line} L${xs(Y1).toFixed(1)} ${ys(0)} L${xs(Y0)} ${ys(0)} Z`;
  const svg = useRef<SVGSVGElement>(null);
  const fromPointer = (e: React.PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    setYear(Math.max(Y0, Math.min(Y1 - 1, Math.round(Y0 + ((x - P.l) / (W - P.l - P.r)) * (Y1 - Y0)))));
  };
  const mx = xs(year), my = ys(100 * (CPI[Y1] / CPI[year]));
  return (
    <div className="sp-use sp-dollar">
      <div className="d-calc">
        <p className="sp-over">Inflation calculator</p>
        <div className="d-in">
          <label className="d-amt"><span>$</span><input type="number" min={1} max={1000000} value={amt} aria-label="Amount in dollars" onChange={(e) => setAmt(Math.max(1, Math.min(1000000, Number(e.target.value) || 1)))} /></label>
          <span className="d-in-t">in</span>
          <output className="d-year" aria-live="polite">{year}</output>
        </div>
        <input className="d-range" type="range" min={Y0} max={Y1 - 1} value={year} aria-label="Year" onChange={(e) => setYear(Number(e.target.value))} />
        <p className="d-big"><b>{money(today)}</b></p>
        <p className="d-say">is what it takes today to buy what {money(amt)} bought in {year}.</p>
        <p className="d-lost">The dollar lost <b>{Math.round(lost * 100)}%</b> of its buying power since then.</p>
      </div>
      <figure className="d-chart">
        <figcaption className="sp-over">What $100 from each year takes today</figcaption>
        <svg ref={svg} viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={`$100 from ${Y0} takes ${money(100 * CPI[Y1] / CPI[Y0])} today; $100 from ${year} takes ${money(100 * CPI[Y1] / CPI[year])}`}
          onPointerDown={(e) => { (e.currentTarget as Element).setPointerCapture(e.pointerId); fromPointer(e); }} onPointerMove={(e) => { if (e.buttons || e.pointerType === 'mouse') fromPointer(e); }}>
          {[200, 400, 600, 800].map((v) => (
            <g key={v}><line x1={P.l} x2={W - P.r} y1={ys(v)} y2={ys(v)} className="d-grid" /><text x={P.l - 8} y={ys(v) + 4} textAnchor="end" className="d-ax">${v}</text></g>
          ))}
          <line x1={P.l} x2={W - P.r} y1={ys(0)} y2={ys(0)} className="d-base" />
          <path d={area} className="d-area" />
          <path d={line} className="d-line" />
          <line x1={mx} x2={mx} y1={P.t} y2={ys(0)} className="d-cross" />
          <circle cx={mx} cy={my} r={5} className="d-dot" />
          {[Y0, 2000, Y1].map((y) => <text key={y} x={xs(y)} y={H - 6} textAnchor={y === Y0 ? 'start' : y === Y1 ? 'end' : 'middle'} className="d-ax">{y}</text>)}
        </svg>
        <p className="sp-src">Consumer Price Index (CPI-U), annual averages, Bureau of Labor Statistics. 2025 estimated.</p>
      </figure>
    </div>
  );
}
const METALS: [string, number, number][] = [['Gold', 4182.4, 24.1], ['Silver', 51.92, 0.61], ['Platinum', 1588.0, -6.4], ['Palladium', 1402.5, 3.2]];
function Metals() {
  return (
    <div className="sp-list">
      {METALS.map(([m, p, c]) => {
        const pct = (c / (p - c)) * 100;
        const up = c >= 0;
        return (
          <div className="mt" key={m}>
            <p className="mt-n">{m}<span>per ounce</span></p>
            <p className="mt-p">${p.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              <span className={up ? 'up' : 'dn'}><Ic n={up ? 'up' : 'down'} s={14} />{up ? '+' : '−'}{Math.abs(pct).toFixed(2)}%</span></p>
          </div>
        );
      })}
      <p className="sp-src">Spot prices, Nov 20, 2026, 10:30 AM ET</p>
    </div>
  );
}

/* ============ Sports x DraftKings ============ */
type Game = { a: string; an: string; h: string; hn: string; when: string; spread: number; total: number; mla: number; mlh: number; share: number; tilt?: string };
// NFL Week 11; the spread is the away team's
const GAMES: Game[] = [
  { a: 'PHI', an: 'Eagles', h: 'DAL', hn: 'Cowboys', when: 'Sun 4:25 PM ET', spread: -3.5, total: 47.5, mla: -180, mlh: 150, share: 0.58 },
  { a: 'DET', an: 'Lions', h: 'GB', hn: 'Packers', when: 'Sun 1:00 PM ET', spread: -2.5, total: 49.5, mla: -135, mlh: 115, share: 0.64 },
  { a: 'KC', an: 'Chiefs', h: 'DEN', hn: 'Broncos', when: 'Sun 4:05 PM ET', spread: -1.5, total: 44.5, mla: -120, mlh: 100, share: 0.55 },
  { a: 'BAL', an: 'Ravens', h: 'LAC', hn: 'Chargers', when: 'Mon 8:15 PM ET', spread: -3, total: 46.5, mla: -160, mlh: 135, share: 0.47, tilt: 'LAC +3' },
];
const sg = (v: number) => (v > 0 ? '+' + v : v < 0 ? '−' + Math.abs(v) : 'PK');
function Lines({ phone }: { phone: boolean }) {
  const [picks, setPicks] = useState<Record<number, 'a' | 'h'>>({});
  return (
    <div className="sp-use sp-lines">
      {!phone && (
        <div className="l-row l-hd" aria-hidden="true">
          <span>Game</span><span>Spread</span><span>Total</span><span>Moneyline</span><span>Who covers?</span>
        </div>
      )}
      {GAMES.map((g, i) => {
        const p = picks[i];
        const share = p ? Math.min(0.95, Math.max(0.05, g.share + (p === 'a' ? 0.01 : -0.01))) : g.share;
        return (
          <div className="l-row" key={g.a}>
            <div className="l-game">
              <p><b>{g.an}</b> at <b>{g.hn}</b></p>
              <span>{g.when}</span>
              {g.tilt && <a href="#" className="l-tilt" onClick={stop}>On Tilt’s pick: {g.tilt}</a>}
            </div>
            <div className="l-cell"><span className="l-k">Spread</span><p>{g.a} {sg(g.spread)}</p><p>{g.h} {sg(-g.spread)}</p></div>
            <div className="l-cell"><span className="l-k">Total</span><p>O {g.total}</p><p>U {g.total}</p></div>
            <div className="l-cell"><span className="l-k">Moneyline</span><p>{g.a} {sg(g.mla)}</p><p>{g.h} {sg(g.mlh)}</p></div>
            <div className="l-pick">
              {p ? (
                <div className="l-split" aria-live="polite">
                  <p><span>{p === 'a' && <Ic n="check" s={14} />}{g.a} {Math.round(share * 100)}%</span><span>{p === 'h' && <Ic n="check" s={14} />}{g.h} {100 - Math.round(share * 100)}%</span></p>
                  <i className="l-bar" aria-hidden="true"><i style={{ width: `${share * 100}%` }} /><i /></i>
                  <button className="l-undo" onClick={() => setPicks((x) => { const y = { ...x }; delete y[i]; return y; })}>Your pick is checked · change it</button>
                </div>
              ) : (
                <div className="l-btns" role="group" aria-label={`Who covers, ${g.an} or ${g.hn}?`}>
                  <button onClick={() => setPicks((x) => ({ ...x, [i]: 'a' }))}>{g.a} {sg(g.spread)}</button>
                  <button onClick={() => setPicks((x) => ({ ...x, [i]: 'h' }))}>{g.h} {sg(-g.spread)}</button>
                </div>
              )}
            </div>
          </div>
        );
      })}
      <p className="sp-src">Odds by DraftKings Sportsbook, subject to change. Picks are readers’, not advice.</p>
    </div>
  );
}
const MOVES: [string, string, string, string][] = [['Eagles at Cowboys', 'PHI', '−2.5', '−3.5'], ['Lions at Packers', 'GB', '+1.5', '+2.5'], ['Ravens at Chargers', 'LAC', '+4', '+3'], ['Chiefs at Broncos', 'DEN', '+2.5', '+1.5']];
function Moved() {
  return (
    <div className="sp-list">
      {MOVES.map(([g, t, o, n]) => {
        const toward = parseFloat(n.replace('−', '-')) < parseFloat(o.replace('−', '-'));
        return (
          <div className="mv" key={g}>
            <div><p className="mv-g">{g}</p><p className="mv-s">{t} opened {o}</p></div>
            <p className="mv-n"><Ic n={toward ? 'down' : 'up'} s={14} />{t} {n}</p>
          </div>
        );
      })}
      <p className="sp-src">Since Monday’s open. 21+. Gambling problem? Call 1-800-GAMBLER.</p>
    </div>
  );
}

/* ============ Lifestyle x Good Ranchers ============ */
// USDA: about 1½ lb a guest; thaw in the fridge a day for every 4 lb (cold water: 30 min a lb); roast unstuffed at
// 325°F; done at 165°F
const ROAST: [number, string][] = [[8, '1½ to 3¼ hours'], [12, '2¾ to 3 hours'], [14, '3 to 3¾ hours'], [18, '3¾ to 4¼ hours'], [20, '4¼ to 4½ hours'], [24, '4½ to 5 hours'], [30, '5 to 5¼ hours']];
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
function Turkey() {
  const [g, setG] = useState(8);
  const lb = Math.ceil(g * 1.5);
  const breast = lb < 8;
  const roast = breast ? '1½ to 2¼ hours' : ROAST.find(([m]) => lb <= m)![1];
  const days = breast ? 1 : Math.ceil(lb / 4);
  const thanks = new Date(2026, 10, 26), today = new Date(2026, 10, 20);
  const start = new Date(thanks.getTime() - days * 864e5);
  const late = start < today;
  const fmt = (d: Date) => `${DAY[d.getDay()]}, Nov ${d.getDate()}`;
  return (
    <div className="sp-use sp-turkey">
      <div className="t-guests">
        <p className="sp-over"><span>Thanksgiving is Thursday, November 26</span>How many at the table?</p>
        <div className="t-step">
          <button aria-label="One guest fewer" disabled={g <= 2} onClick={() => setG(g - 1)}><Ic n="minus" /></button>
          <output aria-live="polite"><b>{g}</b><span>guests</span></output>
          <button aria-label="One guest more" disabled={g >= 20} onClick={() => setG(g + 1)}><Ic n="plus" /></button>
        </div>
      </div>
      <dl className="t-plan">
        <div><dt>Buy</dt><dd>{breast ? 'A 4 to 6 lb breast' : `A ${lb} lb turkey`}</dd><p>1½ lb a guest, leftovers included</p></div>
        <div><dt>Start thawing</dt><dd>{late ? 'Today' : fmt(start)}</dd><p>{late ? `In cold water, about ${Math.round(lb / 2)} hours` : 'In the fridge, a day for every 4 lb'}</p></div>
        <div><dt>Roast at 325°F</dt><dd>{roast}</dd><p>Unstuffed. Done at 165°F in the thickest part of the breast and thigh</p></div>
      </dl>
    </div>
  );
}
const TEMPS: [string, string, string?][] = [['Turkey and chicken', '165°F', 'whole, parts or ground'], ['Ground beef and pork', '160°F'], ['Steaks, roasts and chops', '145°F', 'then rest 3 minutes'], ['Fish', '145°F'], ['Leftovers and casseroles', '165°F']];
function Temps() {
  return (
    <div className="sp-list">
      {TEMPS.map(([m, t, n]) => (
        <div className="tp" key={m}><div><p className="tp-m">{m}</p>{n && <p className="tp-n">{n}</p>}</div><p className="tp-t">{t}</p></div>
      ))}
      <p className="sp-src">Safe minimum internal temperatures, USDA</p>
    </div>
  );
}

/* ---------- what each partner says ---------- */
const COPY: Record<Idea, { head: string; body: string; cta: string; legal?: string; rcta: string }> = {
  faith: { head: 'Ten minutes a day with God.', body: 'The Daily Gospel, the Rosary and Lectio Divina, read for you every morning. Daily Wire readers get three months free.', cta: 'Try Hallow free', rcta: 'Open Hallow' },
  economy: { head: 'Own something they can’t print.', body: 'Move part of your IRA or 401(k) into physical gold and silver. Ask for the free info kit, no obligation.', cta: 'Get the free kit', legal: 'Past performance does not guarantee future results.', rcta: 'Talk to a specialist' },
  sports: { head: 'Bet $5, get $200 in bonus bets.', body: 'For new customers, win or lose, on any game this week.', cta: 'Claim the offer', legal: '21+ and present in an eligible state. Gambling problem? Call 1-800-GAMBLER.', rcta: 'See every line' },
  lifestyle: { head: 'Thanksgiving, from American ranches.', body: 'Heritage turkey, prime rib and ham, packed on dry ice. Order by Saturday, Nov 21 to have it on your table.', cta: 'Shop the holiday box', rcta: 'Shop the holiday box' },
};

export function SponsorFeature({ idea, phone }: { idea: Idea; phone: boolean }) {
  const c = CATS[idea], k = COPY[idea];
  const use = idea === 'faith' ? <Gospel /> : idea === 'economy' ? <Dollar phone={phone} /> : idea === 'sports' ? <Lines phone={phone} /> : <Turkey />;
  return (
    <Section idea={idea} title={c.feature} phone={phone}>
      <div className={'sp-body ' + idea}>
        {use}
        <Creative idea={idea} head={k.head} body={k.body} cta={k.cta} legal={k.legal} />
      </div>
    </Section>
  );
}

export function SponsorRail({ idea, phone }: { idea: Idea; phone: boolean }) {
  const c = CATS[idea], k = COPY[idea];
  const list = idea === 'faith' ? <Intentions /> : idea === 'economy' ? <Metals /> : idea === 'sports' ? <Moved /> : <Temps />;
  return (
    <Section idea={idea} title={c.rail} phone={phone} rail>
      {list}
      <a href="#" className="sp-btn" rel="sponsored" onClick={stop}>{k.rcta}<Ic n="out" s={16} /></a>
    </Section>
  );
}

// the native card in the feed: the partner's mark and a 16:9 creative
export function AdMark({ idea }: { idea: Idea }) {
  const b = CATS[idea].brand;
  return <span className="sp-mark" style={paint(b)} aria-hidden="true">{b.name[0]}</span>;
}
export function AdArt({ idea }: { idea: Idea }) {
  const b = CATS[idea].brand;
  return (
    <span className="sp-art" style={paint(b)} aria-hidden="true">
      <span className="sp-art-k">{b.kind}</span>
      <span className="sp-art-n">{b.name}</span>
    </span>
  );
}

// the desktop billboard, 970 x 250, sold with the category
export function Billboard({ idea }: { idea: Idea }) {
  const b = CATS[idea].brand, k = COPY[idea];
  return (
    <a href="#" className="sp-bb" rel="sponsored" onClick={stop} style={paint(b)} aria-label={`Advertisement from ${b.name}: ${k.head}`}>
      <p className="sp-cr-brand"><b>{b.name}</b><span>{b.kind}</span></p>
      <div className="sp-bb-txt"><h3>{k.head}</h3><p>{k.body}</p></div>
      <span className="sp-cta">{k.cta}<Ic n="out" s={16} /></span>
      {k.legal && <p className="sp-legal">{k.legal}</p>}
    </a>
  );
}
