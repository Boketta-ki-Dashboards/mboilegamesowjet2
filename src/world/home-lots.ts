import type { LotCfg } from './builder';
/**
 * Fluchtwege der Wohnungen je Stadt und Haus, in Baureihenfolge. Die Fassade muss ihre Oeffnungen kennen, bevor die Wohnungen
 * entstehen; deshalb stehen sie hier fest. r und l nennen Fensterachsen, vor denen draussen Platz ist (f = Strasse, b = Hof); das
 * Haus nimmt die erste, zu der ein Grundriss passt. Ob jeder Weg wirklich begehbar ist, prueft tests/unit/homes.test.ts.
 */
export const LOTS: Record<number, LotCfg[]> = {
  1: [
    { r: ['b12', 'b11'], l: ['f7'], link: true, steps: 'l', pass: [0] },
    { r: ['b7', 'b6'], l: ['f1', 'f2', 'f0'], link: true, steps: 'l' },
  ],
  2: [
    { r: ['f12', 'f11', 'f10'], l: ['b6', 'b7', 'f8'], link: true, steps: 'r' },
    { r: ['b13', 'f13', 'f12'], l: ['f7', 'f8', 'f6'], link: true, steps: 'l', pass: [0] },
  ],
  3: [{ r: ['f12', 'f11', 'f10'], l: ['b6', 'b7', 'f8'], link: true, steps: 'r', pass: [0] }],
  4: [{ r: ['f7', 'f6', 'f8'] }],
  5: [{ r: ['f12', 'f11', 'f10'], l: ['b6', 'b7', 'f8'], link: true, steps: 'r', pass: [0] }],
  6: [{ r: ['f8', 'f7', 'f6'], l: ['f3', 'f4'], link: true, steps: 'r' }],
  7: [
    { r: ['b14', 'b13'], l: ['f8', 'f9', 'f7'], link: true, steps: 'l' },
    { r: ['f7', 'f6'], l: ['f2'], link: true, steps: 'l', pass: [0] },
  ],
  8: [{ r: ['b7', 'b6', 'f6'], l: ['f2', 'f1'], link: true, steps: 'l', pass: [0] }],
  9: [
    { r: ['f14', 'f13'], l: ['f9', 'b8', 'b7'], link: true, steps: 'r' },
    { r: ['f7', 'f6'], l: ['f4'], link: true, steps: 'l', pass: [0] },
  ],
  10: [{ r: ['f12', 'f11', 'f10'], l: ['f7', 'b7', 'b6', 'f8'], pass: [0, 1] }],
  11: [{ r: ['f3'], l: ['f0', 'f1'], pass: [1] }],
  12: [
    { r: ['f7'], l: ['f1', 'f2', 'f0'], pass: [1] },
    { r: ['f6'], l: ['f1', 'f2', 'f4'], pass: [1] },
    { r: ['f5', 'f4'], l: ['f2'], pass: [1] },
  ],
  13: [{ r: ['f4', 'f3', 'f2'] }, { r: ['f3', 'f2'] }],
  14: [{ r: ['f6', 'f5', 'f7', 'f4'], l: ['f1', 'f0', 'f2'], pass: [1] }],
  15: [
    { r: ['f6'], l: ['f0', 'f1'], link: true },
    { r: ['f7', 'f8'], l: ['f3'], link: true, pass: [0] },
  ],
  16: [
    { r: ['f7'], l: ['f1', 'f2', 'f0'], pass: [1] },
    { r: ['f5', 'f4'], l: ['f2'], pass: [1] },
    { r: ['f6'], l: ['f1', 'f2', 'f4'], pass: [1] },
  ],
  17: [
    { r: ['f7'], l: ['f1', 'f2', 'f0'], pass: [1] },
    { r: ['f7'], l: ['f1', 'f2', 'f0'], pass: [1] },
    { r: ['f5', 'f4'], l: ['f2'], pass: [1] },
    { r: ['f6'], l: ['f1', 'f2', 'f4'], pass: [1] },
  ],
  18: [
    { r: ['f7'], l: ['f1', 'f2', 'f0'], pass: [1] },
    { r: ['f7', 'f6'], l: ['f2', 'f1'], pass: [1] },
    { r: ['f6'], l: ['f1', 'f2', 'f4'], pass: [1] },
  ],
  19: [{ r: ['b10', 'b9', 'f9'], l: ['f1', 'f2', 'b2', 'b1'], link: true, steps: 'l', pass: [0] }],
  20: [
    { r: ['b8', 'b7', 'f7'], l: ['f1', 'f2', 'b1'], link: true, steps: 'r', pass: [0] },
    { r: ['f9', 'f8', 'b8'], l: ['f2', 'f3'], link: true, steps: 'l' },
  ],
  21: [{ r: ['b9', 'b8', 'f8'], l: ['f2', 'f1'], link: true, steps: 'r', pass: [0] }],
};
