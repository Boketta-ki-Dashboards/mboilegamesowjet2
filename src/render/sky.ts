import * as THREE from 'three';
import type { EnvDef } from '../levels/types';
/** Himmelskuppel: Verlauf, ziehende Wolken, bei klarem Wetter Sterne und Mondhof. */
export function makeSky(e: EnvDef): THREE.Mesh {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      t: { value: 0 },
      top: { value: new THREE.Color(...e.skyTop) },
      low: { value: new THREE.Color(...e.skyLow) },
      fog: { value: new THREE.Color(...e.fog) },
      moon: { value: new THREE.Vector3(...e.moonDir).normalize() },
      clear: { value: e.weather === 'clear' ? 1 : e.weather === 'flurry' ? 0.3 : 0 },
      mc: { value: new THREE.Color(...e.moon) },
    },
    vertexShader:
      'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 d; uniform float t, clear; uniform vec3 top, low, fog, moon, mc;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); } float fb(vec2 p){ float a = 0.5, s = 0.0; for(int i=0;i<5;i++){ s += a*n(p); p = p*2.03+7.1; a *= 0.5; } return s; }
void main(){ vec3 v = normalize(d); float y = max(v.y, 0.0); vec3 c = mix(low, top, pow(y, 0.55)); vec2 q = v.xz / (y + 0.12); float cl = fb(q * 0.7 + t * 0.008); c += (low - top) * 0.75 * smoothstep(0.42, 0.85, cl) * smoothstep(0.0, 0.25, y); float md = max(dot(v, moon), 0.0); c += mc * (pow(md, 900.0) * 3.0 * clear + pow(md, 24.0) * 0.10 + pow(md, 5.0) * 0.035); vec2 g = floor(v.xz / (abs(v.y) + 0.25) * 130.0); float s = step(0.9965, h(g)) * h(g + 3.1); c += s * clear * smoothstep(0.1, 0.4, y) * (1.0 - smoothstep(0.4, 0.6, cl)) * vec3(0.8, 0.9, 1.0) * 0.8; c = mix(fog, c, smoothstep(0.0, 0.42, y)); gl_FragColor = vec4(c, 1.0); }`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 20), m);
  s.frustumCulled = false;
  // Zuletzt unter den undurchsichtigen Flaechen: Wolken werden nur gerechnet, wo wirklich Himmel zu sehen ist
  s.renderOrder = 50;
  return s;
}
