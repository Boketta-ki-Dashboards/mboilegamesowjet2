/**
 * Sichere Grundfunktionen fuer eigene Shader.
 *
 * Hintergrund (Fehler in 0.9.0): Mit Kantenglaettung rechnet die GPU Randpixel ausserhalb des Dreiecks weiter. Ein Wert, der
 * an den Ecken genau 0 bis 1 ist, wird dort minimal groesser als 1, `pow(1.0 - h, 1.7)` bekommt eine negative Basis und liefert
 * auf echten Grafikchips NaN. Bloom verteilt ein einziges NaN ueber grosse Flaechen: helle Ringe mit gestrichelter Kante.
 * Regel: pow() nie ohne clamp(), normalize() nie ohne Schutz vor dem Nullvektor, additive Farben immer durch fin().
 */
export const SAFE =
  'vec3 dir(vec3 d){ float l = dot(d, d); return l > 1e-8 ? d * inversesqrt(l) : vec3(0.0, 1.0, 0.0); }\n' +
  'float fin1(float x){ return x > 0.0 && x < 64.0 ? x : (x >= 64.0 ? 64.0 : 0.0); }\n' +
  'vec3 fin(vec3 c){ return vec3(fin1(c.r), fin1(c.g), fin1(c.b)); }\n';
