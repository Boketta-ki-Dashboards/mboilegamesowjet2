import type { App } from '../app';
import { lang, t } from '../i18n/strings';
import { entry } from '../levels';
import { owns } from '../gameplay/save';
import { PIECES, type Piece, type PieceKind } from '../story/collection';
import { charmGeo } from '../render/charmkit';
import { handShape } from '../render/hands';
import { h } from './dom';
import { paint, solid, type Solid } from './paint3d';

const shapes = new Map<string, Solid>();
/** Koerper eines Stuecks, erst gebaut, wenn es jemand ansieht */
function shape(id: string): Solid {
  let s = shapes.get(id);
  if (!s) {
    const g = charmGeo(id);
    shapes.set(id, (s = solid(g ?? handShape(id))));
  }
  return s;
}
/** Bild eines Stuecks; Handschuhe zeigen den Handruecken, Anhaenger die Schauseite */
export function drawPiece(c: HTMLCanvasElement, p: Piece, turn = 0, tilt = 0): void {
  const g = p.kind === 'glove';
  paint(c, shape(p.id), (g ? 0.35 : 0.45) + turn, (g ? 0.12 : 0.18) + tilt, g ? 1.08 : 1.12, !g);
}
export const rarity = (p: Piece): string => t(('col.' + p.rarity) as 'col.free');
/** Wo man es findet: bekannt, sobald man es hat; vorher nur die Gegend */
export function origin(p: Piece, own: boolean): string {
  const city = p.city ? (entry(p.city)?.city[lang()] ?? '') : '';
  if (p.rarity === 'free') return t('col.from.free');
  if (p.rarity === 'mission') return t('col.from.mission', { c: city });
  if (!p.city) return t('col.from.any');
  return t(own ? 'col.from.known' : 'col.from.hint', { c: city });
}
/** Sammlung: zwei Faecher, drehbare Vorschau, Fortschritt. */
export function collectionView(a: App): HTMLElement {
  const l = lang();
  let kind: PieceKind = 'charm',
    cur: Piece = PIECES[0],
    yaw = 0,
    pitch = 0,
    grab: { x: number; y: number } | null = null,
    idle = 0;
  const C = (): typeof a.save.data.collection => a.save.data.collection,
    grid = h('div', { class: 'cgrid', lang: l }),
    big = h('canvas', { width: 420, height: 420, class: 'cbig' }),
    info = h('div', { class: 'cinfo' }),
    tabs = h('div', { class: 'row ctabs' }),
    root = h('div', { class: 'coll' }, h('div', {}, tabs, grid), h('div', { class: 'cside' }, big, info));
  const own = (p: Piece): boolean => owns(a.save.data, p.id),
    draw = (): void => {
      tabs.replaceChildren(
        ...(['charm', 'glove'] as const).map((k) => {
          const L = PIECES.filter((p) => p.kind === k),
            n = L.filter(own).length;
          return h(
            'button',
            {
              class: 'tab' + (k === kind ? ' on' : ''),
              onclick: () => {
                kind = k;
                cur = PIECES.find((p) => p.id === C()[k]) ?? PIECES.find((p) => p.kind === k)!;
                yaw = pitch = 0;
                draw();
              },
            },
            `${t(('col.' + k) as 'col.charm')} ${n}/${L.length}`,
            C().fresh.some((id) => id[0] === (k === 'charm' ? 'c' : 'g')) ? h('sup', {}, t('col.new')) : null,
          );
        }),
      );
      const none = h(
        'button',
        {
          class: 'piece' + (C()[kind] ? '' : ' on'),
          'data-p': 'none',
          onclick: () => {
            a.save.wear(kind, '');
            a.worn();
            draw();
          },
        },
        h('i', { class: 'nil' }, '–'),
        h('span', {}, t(kind === 'charm' ? 'col.noCharm' : 'col.noGlove')),
      );
      grid.replaceChildren(
        none,
        ...PIECES.filter((p) => p.kind === kind).map((p) => {
          const has = own(p),
            c = h('canvas', { width: 96, height: 96 });
          if (has) later.push(() => drawPiece(c, p));
          const pick = (): void => {
            if (cur === p) return;
            cur = p;
            yaw = pitch = 0;
            show();
          };
          return h(
            'button',
            {
              class: `piece ${p.rarity}${has ? '' : ' no'}${C()[kind] === p.id ? ' on' : ''}`,
              'data-p': p.id,
              onfocus: pick,
              onmouseenter: pick,
              onclick: () => {
                pick();
                if (has) equip(p);
              },
            },
            c,
            h('span', {}, has ? p.name[l] : '· · ·'),
            C().fresh.includes(p.id) ? h('sup', {}, t('col.new')) : null,
          );
        }),
      );
      show();
    },
    equip = (p: Piece): void => {
      a.save.wear(p.kind, C()[p.kind] === p.id ? '' : p.id);
      a.worn();
      a.audio.play(p.kind === 'charm' ? 'keys' : 'rustle_1', { gain: 0.4, dry: true });
      draw();
    },
    show = (): void => {
      const p = cur,
        has = own(p),
        on = C()[p.kind] === p.id;
      if (has) a.save.seen(p.id);
      idle = 0;
      info.replaceChildren(
        h('h3', {}, has ? p.name[l] : t('col.unknown')),
        h('small', { class: p.rarity }, rarity(p)),
        h('p', {}, has ? p.text[l] : ''),
        h('p', { class: 'k' }, origin(p, has)),
        has
          ? h('button', { class: 'btn' + (on ? '' : ' main'), onclick: () => equip(p) }, t(on ? 'col.off' : 'col.on'))
          : h('p', { class: 'k' }, t('col.locked')),
      );
      grid.querySelectorAll('.piece').forEach((e) => e.classList.toggle('cur', (e as HTMLElement).dataset.p === p.id));
    },
    later: (() => void)[] = [];
  big.addEventListener('pointerdown', (e) => {
    grab = { x: e.clientX, y: e.clientY };
    big.setPointerCapture(e.pointerId);
  });
  big.addEventListener('pointermove', (e) => {
    if (!grab) return;
    yaw += (e.clientX - grab.x) * 0.012;
    pitch = Math.max(-1.1, Math.min(1.1, pitch + (e.clientY - grab.y) * 0.01));
    grab = { x: e.clientX, y: e.clientY };
    idle = -3;
  });
  const up = (): void => void (grab = null);
  big.addEventListener('pointerup', up);
  big.addEventListener('pointercancel', up);
  // Gemalt wird nur, solange die Seite zu sehen ist; die kleinen Bilder entstehen nach und nach
  let last = performance.now(),
    started = false;
  const still = a.settings.reducedMotion,
    step = (now: number): void => {
      if (!root.isConnected) {
        if (started) return;
      } else started = true;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      for (let i = 0; i < 2; i++) later.shift()?.();
      if (!grab && (idle += dt) > 0 && !still) yaw += dt * 0.5;
      const g = big.getContext('2d')!;
      if (own(cur)) drawPiece(big, cur, yaw, pitch);
      else {
        // Noch nicht gefunden: nur der Umriss
        drawPiece(big, cur, yaw, pitch);
        g.globalCompositeOperation = 'source-atop';
        g.fillStyle = 'rgba(20,18,14,.93)';
        g.fillRect(0, 0, big.width, big.height);
        g.globalCompositeOperation = 'source-over';
      }
      requestAnimationFrame(step);
    };
  const w = PIECES.find((p) => p.id === C().charm);
  if (w) cur = w;
  draw();
  requestAnimationFrame(step);
  return root;
}
/** Kurzer Auftritt eines neuen Fundes */
export function trophy(p: Piece): { el: HTMLElement; draw: (t: number) => void } {
  const c = h('canvas', { width: 220, height: 220 }),
    l = lang();
  return {
    el: h(
      'div',
      { class: 'trophy', role: 'status' },
      c,
      h('div', {}, h('small', {}, t('col.found')), h('b', {}, p.name[l]), h('span', {}, p.text[l]), h('em', {}, rarity(p))),
    ),
    draw: (s) => drawPiece(c, p, s * 1.6 - 0.8),
  };
}
