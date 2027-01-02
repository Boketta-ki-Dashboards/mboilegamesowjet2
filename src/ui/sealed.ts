import type { App } from '../app';
import { lang, t } from '../i18n/strings';
import { entry, LEVELS, native } from '../levels';
import { SECRET } from '../levels/order';
import { BASE } from '../render/assets';
import { h } from './dom';

/**
 * Die versiegelte Akte (Nachtrag 0.17, §4.1): Kapitel 11 liegt vor dem Abschluss der Kampagne als verschnuerte Mappe ohne Namen und
 * ohne Bild im Archiv. Sind alle zehn Kapitel geschafft, bricht das Siegel einmal sichtbar auf.
 */
/** Zahl der abgeschlossenen Kapitel, von denen die Akte abhaengt */
export const progress = (a: App): number => LEVELS.filter((q) => a.save.data.completed.includes(q.num)).length;
/** Mappe: Pappe, Schnur ueber Kreuz, Lacksiegel, Archivstempel. Gezeichnet, damit kein Bild der Stadt verraten wird. */
export function folder(): HTMLElement {
  const e = h('div', { class: 'mappe', 'aria-hidden': 'true' });
  e.innerHTML =
    '<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="mp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4b3b29"/><stop offset=".55" stop-color="#38291b"/><stop offset="1" stop-color="#281d13"/></linearGradient><radialGradient id="ws" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#d1463a"/><stop offset=".5" stop-color="#8f1a16"/><stop offset="1" stop-color="#4f0b0b"/></radialGradient><filter id="pn" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .5 -.12"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs><rect width="320" height="200" fill="url(#mp)"/><path d="M0 0h118l12 17h190v6H0z" fill="#5a4833"/><rect width="320" height="200" fill="#000" filter="url(#pn)"/><g class="schnur" stroke="#b79f74" stroke-width="2.6" fill="none"><path d="M0 104C90 99 230 109 320 102"/><path d="M161 0C156 60 166 140 160 200"/><path d="M0 107C90 102 230 112 320 105" stroke="#5f4d30" stroke-width="1.2"/></g><g fill="#0b0a09"><rect x="26" y="40" width="96" height="13"/><rect x="26" y="59" width="64" height="9"/><rect x="200" y="160" width="92" height="9"/><rect x="226" y="175" width="66" height="7"/></g><g class="siegel"><path d="M160 74c9-2 13 4 19 7s11 9 10 17 3 13-3 19-9 12-18 12-15 3-22-3-14-9-14-18-2-14 4-20 13-12 24-14z" fill="url(#ws)"/><circle cx="160" cy="103" r="17" fill="none" stroke="#4a0a0a" stroke-width="2"/><path d="M160 90l3.6 8.6 9.3.7-7.1 6 2.2 9-8-4.9-8 4.9 2.2-9-7.1-6 9.3-.7z" fill="#5d0f0e"/></g></svg>';
  e.append(h('b', { lang: 'ru' }, 'НЕ ВЫДАВАТЬ'));
  return e;
}
/** Geschwaerzte Zeile; `n` Zeichen breit */
const bar = (n: number): HTMLElement => h('span', { class: 'zensur', style: `width:${n}em` });
/** Kapitelkarte, solange die Akte geschlossen ist */
export function sealedCard(a: App): HTMLElement {
  const n = progress(a);
  return h(
    'button',
    {
      class: 'card sealed',
      'aria-label': `11 · ${t('kz.locked')}`,
      onclick: () => {
        a.audio.play('ui_err', { dry: true });
        a.toast(t('kz.hint', { n, m: LEVELS.length }));
      },
    },
    folder(),
    h('b', {}, '11. ', bar(4.6)),
    h('i', {}, bar(3.4)),
    h('em', {}, t('kz.need')),
    h('div', { class: 'st' }, h('span', {}, `${n}/${LEVELS.length}`), h('span', {}, t('ch.locked'))),
  );
}
/** Inhalt der Missionsakte im Atlas, solange sie geschlossen ist */
export function sealedFile(a: App): Node[] {
  const n = progress(a);
  return [
    h('div', { class: 'tab' }, `${t('at.case')} 11`),
    folder(),
    h('h3', {}, bar(5)),
    h('h4', {}, bar(7)),
    h('p', {}, t('kz.about')),
    h(
      'div',
      { class: 'zehn', role: 'img', 'aria-label': `${n}/${LEVELS.length}` },
      ...LEVELS.map((q) => h('i', { class: a.save.data.completed.includes(q.num) ? 'on' : '' })),
    ),
    h(
      'div',
      { class: 'act' },
      h(
        'button',
        { class: 'btn go shut', onclick: () => (a.audio.play('ui_err', { dry: true }), a.toast(t('kz.hint', { n, m: LEVELS.length }))) },
        t('ch.locked'),
      ),
    ),
  ];
}
/** Ist die Freischaltung faellig und noch nicht gezeigt? */
export const ripe = (a: App): boolean => a.save.open(SECRET) && !a.save.data.kazan;
/**
 * Die Freischaltung: Siegel bricht, Schnur faellt, Balken fahren weg, der Name steht da. Laeuft einmal, ist jederzeit abzubrechen und
 * zeigt ohne Bewegung gleich das Ende.
 */
export function unseal(a: App, done: () => void): HTMLElement {
  const L = entry(SECRET)!,
    still = a.settings.reducedMotion,
    l = lang(),
    name = h('div', { class: 'wort' }, h('b', { lang: 'ru' }, native(L).toUpperCase()), h('i', {})),
    sub = h('div', { class: 'wort k' }, h('span', {}, l === 'ru' ? '1976' : `${L.city[l].toUpperCase()} · 1976`), h('i', {})),
    motto = h('div', { class: 'wort k' }, h('em', {}, t('kz.title')), h('i', {})),
    go = h('button', { class: 'btn main' }, t('kz.open')),
    e = h(
      'div',
      { class: 'unseal' + (still ? ' end' : ''), role: 'dialog', 'aria-label': t('kz.new') },
      h(
        'div',
        { class: 'akte11' },
        h('div', { class: 'foto', style: `background-image:url(${BASE}ui/ch${SECRET}.webp)` }),
        h('small', {}, `${t('at.case')} 11`),
        name,
        sub,
        motto,
        h('p', {}, t('kz.new')),
        h('div', { class: 'stempel', lang: 'ru' }, 'РАССЕКРЕЧЕНО'),
        h('div', { class: 'deckel' }, folder()),
      ),
      go,
    );
  let gone = false,
    ready = still;
  const close = (): void => {
    if (gone) return;
    gone = true;
    clearTimeout(T);
    e.classList.add('bye');
    setTimeout(() => (e.remove(), done()), still ? 0 : 320);
  };
  const T = window.setTimeout(() => ((ready = true), e.classList.add('end')), 4600);
  a.save.unsealed();
  a.audio.play('unseal', { gain: 0.95, dry: true });
  // Erster Druck ueberspringt die Bewegung, der zweite schliesst
  e.addEventListener('click', (v) => {
    v.stopPropagation();
    if (!ready) {
      ready = true;
      e.classList.add('end');
    } else close();
  });
  queueMicrotask(() => go.focus());
  return e;
}
