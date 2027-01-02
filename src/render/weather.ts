import * as THREE from 'three';
import type { EnvDef } from '../levels/types';
import type { WorldBuilder } from '../world/builder';

/** Draufsicht der Dachhoehen: verhindert Niederschlag in Innenraeumen und unter Vordaechern. */
export function roofMask(b: WorldBuilder, size = 512, low = 1e6): { tex: THREE.DataTexture; half: number } {
  const H = b.terrain.half + 30,
    d = new Float32Array(size * size).fill(-50);
  for (const r of b.roofs) {
    // low: nur Vordaecher bis zu dieser Hoehe ueber dem Boden
    if (r.y - b.baseH(r.x, r.z) > low) continue;
    const R = Math.hypot(r.hx, r.hz);
    for (let j = Math.max(0, Math.floor(((r.z - R + H) / (2 * H)) * size)); j <= Math.min(size - 1, ((r.z + R + H) / (2 * H)) * size); j++)
      for (
        let i = Math.max(0, Math.floor(((r.x - R + H) / (2 * H)) * size));
        i <= Math.min(size - 1, ((r.x + R + H) / (2 * H)) * size);
        i++
      ) {
        const x = ((i + 0.5) / size) * 2 * H - H - r.x,
          z = ((j + 0.5) / size) * 2 * H - H - r.z;
        if (Math.abs(x * r.c - z * r.s) <= r.hx && Math.abs(x * r.s + z * r.c) <= r.hz) d[j * size + i] = Math.max(d[j * size + i], r.y);
      }
  }
  const tex = new THREE.DataTexture(d, size, size, THREE.RedFormat, THREE.FloatType);
  tex.needsUpdate = true;
  return { tex, half: H };
}
/** GPU-Partikel in einer mitwandernden, umlaufenden Box. Kein Nachladen, konstante Anzahl. */
export class Precipitation {
  readonly obj: THREE.Object3D;
  private u: Record<string, THREE.IUniform>;
  constructor(e: EnvDef, count: number, mask: { tex: THREE.Texture; half: number }) {
    const rain = e.weather === 'rain',
      sleet = e.weather === 'sleet',
      mist = e.weather === 'mist';
    const n = Math.max(64, Math.round(count * e.precip * (rain ? 0.75 : 1))),
      box = new THREE.Vector3(rain ? 26 : 34, 15, rain ? 26 : 34);
    const fall = rain ? 11 : sleet ? 5.5 : e.weather === 'blizzard' ? 2.6 : mist ? 0.12 : 1.25;
    this.u = {
      t: { value: 0 },
      box: { value: box },
      wind: { value: new THREE.Vector3(e.wind[0], -fall, e.wind[1]) },
      mask: { value: mask.tex },
      half: { value: mask.half },
      col: { value: new THREE.Color(...e.fog).lerp(new THREE.Color(0.75, 0.82, 0.95), rain ? 0.22 : 0.42) },
      fp: { value: new THREE.Vector3() },
      fd: { value: new THREE.Vector3(0, 0, -1) },
      fi: { value: 0 },
      lp: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -99, 0, 0)) },
      lc: { value: Array.from({ length: 6 }, () => new THREE.Color()) },
      ps: { value: 600 },
      kind: { value: rain ? 1 : 0 },
      dens: { value: 1 },
    };
    const g = new THREE.BufferGeometry(),
      a = new Float32Array(n * (rain ? 6 : 3)),
      s = new Float32Array(n * (rain ? 2 : 1)),
      en = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const x = Math.random(),
        y = Math.random(),
        z = Math.random(),
        q = Math.random();
      if (rain) {
        a.set([x, y, z, x, y, z], i * 6);
        s.set([q, q], i * 2);
        en.set([0, 1], i * 2);
      } else {
        a.set([x, y, z], i * 3);
        s[i] = q;
      }
    }
    g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    g.setAttribute('seed', new THREE.BufferAttribute(s, 1));
    if (rain) g.setAttribute('en', new THREE.BufferAttribute(en, 1));
    const vs =
      `uniform float t, half_, ps, dens; uniform vec3 box, wind, fp, fd, col; uniform float fi; uniform sampler2D mask; uniform vec4 lp[6]; uniform vec3 lc[6]; attribute float seed; ${rain ? 'attribute float en;' : ''} varying vec3 vc; varying float va;
void main(){ float k = 0.7 + seed * 0.6; vec3 p = position * box + wind * t * k; ${rain ? '' : 'p.x += sin(t * (0.6 + seed) + seed * 40.0) * 0.35; p.z += cos(t * (0.5 + seed * 0.7) + seed * 27.0) * 0.35;'} vec3 c = cameraPosition; p = mod(p - c + box * 0.5, box) - box * 0.5 + c; p.y += 1.5; ${rain ? 'p -= normalize(wind) * en * 0.38;' : ''}
vec2 uv = p.xz / (2.0 * half_) + 0.5; float roof = texture2D(mask, uv).r; vec4 mv = viewMatrix * vec4(p, 1.0); float d = -mv.z; gl_Position = projectionMatrix * mv; va = (1.0 - smoothstep(box.x * 0.3, box.x * 0.52, length(p - c))) * smoothstep(0.25, 0.9, d); if (p.y < roof || fract(seed * 17.31) > dens) { va = 0.0; gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }
vec3 l = col; vec3 q = p - fp; float dq = length(q); float co = dot(q / max(dq, 0.01), fd); l += vec3(1.0, 0.88, 0.66) * fi * smoothstep(0.86, 0.97, co) / (1.0 + dq * dq * 0.10); for (int i = 0; i < 6; i++) { float e = distance(p, lp[i].xyz); l += lc[i] * lp[i].w / (1.5 + e * e); } vc = l; ${rain ? '' : `float sz = ps * (${sleet ? '0.010' : mist ? '0.02' : '0.016'} + seed * 0.016) / max(d, 0.3); gl_PointSize = clamp(sz, 1.0, max(8.0, 0.026 * ps)); va *= min(1.0, sz * sz);`} }`.replace(
        /half_/g,
        'halfW',
      );
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { ...this.u, halfW: { value: mask.half } },
      vertexShader: vs,
      fragmentShader: rain
        ? 'varying vec3 vc; varying float va; void main(){ gl_FragColor = vec4(vc, va * 0.32); }'
        : `varying vec3 vc; varying float va; void main(){ float r = length(gl_PointCoord - 0.5); float a = (1.0 - smoothstep(0.12, 0.5, r)); if (a * va < 0.01) discard; gl_FragColor = vec4(vc, a * va * ${mist ? '0.10' : '0.85'}); }`,
    });
    this.obj = rain ? new THREE.LineSegments(g, mat) : new THREE.Points(g, mat);
    this.obj.frustumCulled = false;
    this.obj.renderOrder = 5;
  }
  /** So viele Sekunden haengt jede Flocke in der Luft */ hold = 0;
  private own = 0;
  private last = 0;
  /** Wetterphasen (Omsk): Anteil der Flocken und Tempo der Uhr */
  gale(dens: number, rate: number): void {
    this.u.dens.value = dens;
    this.rate = rate;
  }
  private rate = 1;
  update(
    t: number,
    h: number,
    flash: { p: THREE.Vector3; d: THREE.Vector3; i: number },
    lights: readonly { x: number; y: number; z: number; v: number; c: THREE.Color }[],
  ): void {
    // Steht der Schnee, laeuft seine Uhr nicht weiter; danach faellt er von derselben Stelle an weiter
    const dt = Math.min(0.1, Math.max(0, t - this.last));
    this.last = t;
    if (this.hold > 0) this.hold -= dt;
    else this.own += dt * this.rate;
    this.u.t.value = this.own;
    this.u.ps.value = h;
    this.u.fp.value.copy(flash.p);
    this.u.fd.value.copy(flash.d);
    this.u.fi.value = flash.i;
    for (let i = 0; i < 6; i++) {
      const l = lights[i],
        v = this.u.lp.value[i] as THREE.Vector4;
      if (l) {
        v.set(l.x, l.y, l.z, l.v * 0.11);
        (this.u.lc.value[i] as THREE.Color).copy(l.c);
      } else v.w = 0;
    }
  }
}
