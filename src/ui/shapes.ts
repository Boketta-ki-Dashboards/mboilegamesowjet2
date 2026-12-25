/** Muster und Frachtzeichen: Form und Farbe gehoeren zusammen, die Form allein genuegt immer. */
export const SHAPES = ['raute', 'zacke', 'kreis', 'mond'] as const;
export type Shape = (typeof SHAPES)[number];
export const SHAPE_COLOR: Record<Shape, string> = { raute: '#a3271d', zacke: '#27518a', kreis: '#b98a1e', mond: '#2d6b4f' };
