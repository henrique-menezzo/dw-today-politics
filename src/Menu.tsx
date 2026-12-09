// The app's category menu, as Henrique drew it in Figma (DW WIP Q4 › [CO] › "Sub-nav personalization · App"):
// the tab row ends with a round "+" that opens "Edit your menu". There Today stays first (locked), the other
// categories can be removed (−), dragged into a new order (grip) or added back from the chips; Save applies the
// order to the tabs and confirms with a toast (Undo), the back arrow leaves without saving, Reset topics goes back
// to the default menu. Sizes come from his frames; colors are the DS tokens of each theme (see styles.css .mn-*).
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { CSSProperties, ReactNode } from 'react';

export const DEFAULT_MENU = ['Politics', 'Upstream', 'Punch', 'Finance', 'Business', 'Tech'];
export const DEFAULT_MORE = ['Elections', 'Immigration', 'Culture', 'Faith', 'Sports', 'Entertainment', 'Health', 'Education', 'World', 'Crime', 'Media', 'Science'];
export type MenuState = { menu: string[]; more: string[] };

// a tiny store, kept in this viewer's browser so the menu survives a reload (a convenience; it may come back empty)
const KEY = 'dw-menu-v1';
const read = (): MenuState => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    // a menu saved before Opinion became Punch
    const fix = (a: string[]) => a.map((c) => (c === 'Opinion' ? 'Punch' : c));
    if (s && Array.isArray(s.menu) && Array.isArray(s.more)) return { menu: fix(s.menu), more: fix(s.more) };
  } catch { /* private window, blocked storage */ }
  return { menu: DEFAULT_MENU, more: DEFAULT_MORE };
};
let state = read();
const subs = new Set<() => void>();
export function setMenu(next: MenuState) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ }
  subs.forEach((f) => f());
}
export const useMenu = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => state);

// icons exported from his frames, drawn in the theme color with a mask
const ICON = { lock: '2123e5cdaefb84a6', minus: '695bffd8b76470ab', grip: '51e34abca2d873cf', plus: '0842daf3415ba988', back: '70a1e56dde6b0123', check: '8aaa8707887339f7', x: '65d4bde422983226' };
export function Ico({ base, name, size, cls }: { base: string; name: keyof typeof ICON; size: number; cls?: string }) {
  const url = `url("${base}svg/${ICON[name]}.svg")`;
  return <i className={'mn-ico' + (cls ? ' ' + cls : '')} aria-hidden="true" style={{ width: size, height: size, WebkitMaskImage: url, maskImage: url }} />;
}

/* ---------- the tab row: Tab Element md (50 tall, 14/14, 22 apart, 12 from the edges) + Icon Button outline xsm ---------- */
export function AppTabs({ current, go, onEdit }: { current: string; go: (c: string) => void; onEdit: () => void }) {
  const { menu } = useMenu();
  const row = useRef<HTMLDivElement>(null);
  // keep the selected tab in view when the order changes
  useEffect(() => {
    const el = row.current?.querySelector<HTMLElement>('[aria-current="page"]');
    if (el && row.current) row.current.scrollLeft = Math.max(0, el.offsetLeft - 12);
  }, [menu, current]);
  return (
    <nav className="mn-tabs fsc" ref={row} aria-label="Categories">
      <div className="mn-tabs-in">
        {(menu.includes(current) || current === 'Today' ? ['Today', ...menu] : ['Today', current, ...menu]).map((c) => (
          <button key={c} className="mn-tab" aria-current={c === current ? 'page' : undefined} onClick={() => go(c)}>{c}</button>
        ))}
        <button className="mn-plus" aria-label="Edit your menu" onClick={onEdit}>
          <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
            <circle cx="16" cy="16" r="15.5" fill="none" className="mn-plus-ring" />
            <path className="mn-plus-ink" d="M15.5 20.67V16.5H11.33a.5.5 0 0 1 0-1h4.17v-4.17a.5.5 0 0 1 1 0v4.17h4.17a.5.5 0 0 1 0 1H16.5v4.17a.5.5 0 0 1-1 0Z" />
          </svg>
        </button>
      </div>
    </nav>
  );
}

/* ---------- Edit your menu ---------- */
const ROW = 56;
export function MenuEditor({ base, open, onClose, onSaved, status, vh }: {
  base: string; open: boolean; onClose: () => void; onSaved: (prev: MenuState) => void; status: ReactNode; vh: number;
}) {
  const saved = useMenu();
  const [draft, setDraft] = useState<MenuState>(saved);
  const [drag, setDrag] = useState<{ cat: string; from: number; y0: number; dy: number } | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => { if (open) { setDraft(saved); setDrag(null); scroller.current?.scrollTo(0, 0); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const remove = (c: string) => setDraft((d) => ({ menu: d.menu.filter((x) => x !== c), more: [c, ...d.more.filter((x) => x !== c)] }));
  const add = (c: string) => setDraft((d) => ({ menu: [...d.menu, c], more: d.more.filter((x) => x !== c) }));

  // the order while dragging: the dragged row moves to the slot under the finger, the others make room
  const target = drag ? Math.max(0, Math.min(draft.menu.length - 1, Math.round(drag.from + drag.dy / ROW))) : -1;
  const order = drag ? (() => { const o = draft.menu.filter((x) => x !== drag.cat); o.splice(target, 0, drag.cat); return o; })() : draft.menu;

  const onGrip = (e: React.PointerEvent, cat: string) => {
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDrag({ cat, from: draft.menu.indexOf(cat), y0: e.clientY, dy: 0 });
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag) return;
    const z = Number(getComputedStyle(document.querySelector('.zoom')!).zoom) || 1;
    setDrag({ ...drag, dy: (e.clientY - drag.y0) / z });
  };
  const onUp = () => { if (drag) { setDraft((d) => ({ ...d, menu: order })); setDrag(null); } };

  const save = () => { const prev = saved; setMenu(draft); onSaved(prev); };
  const reset = () => setDraft({ menu: DEFAULT_MENU, more: DEFAULT_MORE });

  const n = order.length;
  return (
    <div className={'mn-sheet' + (open ? ' on' : '')} style={{ height: vh }} aria-hidden={!open} role="dialog" aria-label="Edit your menu">
      <div className="mn-scroll" ref={scroller}>
        <header className="mn-head">
          {status}
          <div className="mn-nav">
            <button className="mn-back" aria-label="Close without saving" onClick={onClose}><Ico base={base} name="x" size={24} /></button>
            <h2 className="mn-title">Edit your menu</h2>
          </div>
        </header>
        <div className="mn-body">
          <p className="mn-intro">Pick the categories you see at the top of the app and drag them into the order you like. Today always comes first.</p>
          <section className="mn-group" aria-label="In your menu">
            <h3 className="mn-h">In your menu</h3>
            <div className="mn-rows" style={{ height: (n + 1) * ROW }} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
              {Array.from({ length: n }, (_, i) => <i key={'d' + i} className="mn-div" style={{ top: (i + 1) * ROW }} />)}
              <div className="mn-row fixed" style={{ top: 0 }}>
                <Ico base={base} name="lock" size={24} cls="dis" /><span className="mn-t dis">Today</span>
              </div>
              {draft.menu.map((c) => {
                const i = order.indexOf(c);
                const lifted = drag?.cat === c;
                const style: CSSProperties = { top: lifted ? (drag!.from + 1) * ROW + drag!.dy : (i + 1) * ROW };
                return (
                  <div key={c} className={'mn-row' + (lifted ? ' lifted' : '')} style={style}>
                    <button className="mn-rm" aria-label={'Remove ' + c} onClick={() => remove(c)}><Ico base={base} name="minus" size={20} cls="danger" /></button>
                    <span className="mn-t">{c}</span>
                    <button className="mn-grip" aria-label={'Reorder ' + c} onPointerDown={(e) => onGrip(e, c)}
                      onKeyDown={(e) => {
                        if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
                        e.preventDefault();
                        setDraft((d) => {
                          const m = [...d.menu]; const at = m.indexOf(c); const to = at + (e.key === 'ArrowUp' ? -1 : 1);
                          if (to < 0 || to >= m.length) return d;
                          m.splice(at, 1); m.splice(to, 0, c); return { ...d, menu: m };
                        });
                      }}>
                      <Ico base={base} name="grip" size={24} cls="sub" />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
          {draft.more.length > 0 && (
            <section className="mn-group" aria-label="Add to your menu">
              <h3 className="mn-h">Add to your menu</h3>
              <div className="mn-chips">
                {draft.more.map((c) => (
                  <button key={c} className="mn-chip" onClick={() => add(c)}><Ico base={base} name="plus" size={20} /><span>{c}</span></button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
      <footer className="mn-foot">
        <button className="mn-save" onClick={save}>Save</button>
        <button className="mn-reset" onClick={reset}>Reset topics</button>
        <i className="mn-home" aria-hidden="true" />
      </footer>
    </div>
  );
}

/* ---------- the toast after saving: Toast Notification, check · text · Undo · close ---------- */
export function MenuToast({ base, show, onUndo, onClose, bottom }: { base: string; show: boolean; onUndo: () => void; onClose: () => void; bottom: number }) {
  return (
    <div className={'mn-toast' + (show ? ' on' : '')} style={{ bottom }} role="status" aria-live="polite">
      {show && (
        <>
          <Ico base={base} name="check" size={24} />
          <span className="mn-toast-t">Your menu is updated</span>
          <button className="mn-undo" onClick={onUndo}>Undo</button>
          <button className="mn-x" aria-label="Close" onClick={onClose}><Ico base={base} name="x" size={24} /></button>
        </>
      )}
    </div>
  );
}
