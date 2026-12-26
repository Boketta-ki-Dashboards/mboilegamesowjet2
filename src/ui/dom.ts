import type { Nav } from '../engine/input';
type Child = Node | string | null | undefined | false;
type Attrs = Record<string, unknown>;
/** Winziger DOM-Helfer; Text landet immer als Textknoten (kein HTML aus Daten). */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, a: Attrs = {}, ...ch: (Child | Child[])[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(a)) {
    if (v === undefined || v === false || v === null) continue;
    if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'class') e.className = String(v);
    else if (k === 'style') e.style.cssText = String(v);
    else if (k in e && k !== 'list') (e as unknown as Attrs)[k] = v;
    else e.setAttribute(k, String(v));
  }
  for (const c of ch.flat()) if (c) e.append(c);
  return e;
}
const FOCUS = 'button:not(:disabled),input';
/** Raeumliche Fokussteuerung fuer Tastatur und Gamepad: naechstes Element in Blickrichtung. */
export function moveFocus(root: HTMLElement, n: Nav): HTMLElement | null {
  const all = [...root.querySelectorAll<HTMLElement>(FOCUS)].filter((e) => e.offsetParent !== null);
  if (!all.length) return null;
  const cur = root.contains(document.activeElement) ? (document.activeElement as HTMLElement) : null;
  if (!cur || !all.includes(cur)) {
    set(root, all[0]);
    return all[0];
  }
  if (cur instanceof HTMLInputElement && cur.type === 'range' && (n === 'left' || n === 'right')) {
    cur.value = String(Number(cur.value) + (n === 'left' ? -1 : 1) * Number(cur.step || 1));
    cur.dispatchEvent(new Event('input', { bubbles: true }));
    return cur;
  }
  const a = cur.getBoundingClientRect(),
    ax = a.left + a.width / 2,
    ay = a.top + a.height / 2,
    v = n === 'up' || n === 'down',
    s = n === 'up' || n === 'left' ? -1 : 1;
  let best: HTMLElement | null = null,
    bd = 1e9;
  for (const e of all) {
    if (e === cur) continue;
    const r = e.getBoundingClientRect(),
      x = r.left + r.width / 2,
      y = r.top + r.height / 2,
      m = v ? (s > 0 ? r.top - a.top : a.top - r.top) : s > 0 ? r.left - a.left : a.left - r.left;
    if (m < 4) continue;
    const o = v ? Math.max(0, Math.abs(x - ax) - (r.width + a.width) / 2.2) : Math.max(0, Math.abs(y - ay) - (r.height + a.height) / 2.6),
      d = Math.abs(v ? y - ay : x - ax) + o * 3.2 + (v ? Math.abs(x - ax) * 0.08 : Math.abs(y - ay) * 0.3);
    if (d < bd) {
      bd = d;
      best = e;
    }
  }
  if (!best && v) best = s > 0 ? all[0] : all[all.length - 1];
  if (best) set(root, best);
  return best;
}
export function set(root: HTMLElement, e: HTMLElement | null): void {
  root.querySelectorAll('.f').forEach((q) => q.classList.remove('f'));
  if (!e) return;
  e.classList.add('f');
  e.focus({ preventScroll: true });
  e.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
export const time = (s: number): string => {
  const m = Math.floor(s / 60),
    q = Math.floor(s % 60);
  return `${String(m).padStart(2, '0')}:${String(q).padStart(2, '0')}`;
};
