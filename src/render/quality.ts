export type QualityName = 'low' | 'medium' | 'high' | 'ultra';
/** Nur Darstellung. Sichtweite, Nebel und KI sind auf allen Profilen identisch. */
export interface Quality {
  name: QualityName;
  lights: number;
  detail: 0 | 1 | 2;
  shadow: number;
  moonShadow: number;
  particles: number;
  msaa: number;
  bloom: boolean;
  tex: number;
  scale: number;
  aniso: number;
  footprints: number;
}
export const QUALITY: Record<QualityName, Quality> = {
  low: {
    name: 'low',
    lights: 4,
    detail: 0,
    shadow: 512,
    moonShadow: 0,
    particles: 3500,
    msaa: 0,
    bloom: false,
    tex: 0.6,
    scale: 0.75,
    aniso: 1,
    footprints: 40,
  },
  medium: {
    name: 'medium',
    lights: 6,
    detail: 1,
    shadow: 1024,
    moonShadow: 1024,
    particles: 7000,
    msaa: 2,
    bloom: true,
    tex: 0.8,
    scale: 1,
    aniso: 4,
    footprints: 100,
  },
  high: {
    name: 'high',
    lights: 9,
    detail: 2,
    shadow: 1024,
    moonShadow: 2048,
    particles: 11000,
    msaa: 4,
    bloom: true,
    tex: 1,
    scale: 1,
    aniso: 8,
    footprints: 160,
  },
  ultra: {
    name: 'ultra',
    lights: 12,
    detail: 2,
    shadow: 2048,
    moonShadow: 2048,
    particles: 16000,
    msaa: 4,
    bloom: true,
    tex: 1,
    scale: 1.35,
    aniso: 16,
    footprints: 200,
  },
};
