import * as THREE from 'three';
import { SAFE } from './glsl';
import type { Quality } from './quality';
export interface PostParams {
  grain: number;
  vignette: number;
  bloom: number;
  chroma: number;
  glitch: number;
  /** Stoerung an einem Bildrand: Vorzeichen = Seite (rechts positiv), Betrag = Staerke */ edge: number;
  gamma: number;
  sat: number;
  gain: number;
  tint: THREE.Color;
  fade: number;
  danger: number;
  retro: number;
  t: number;
  black: number;
  /** Filmabriss beim Geisterschreck: positiv deckt er die Mitte (1 = fast alles) und gibt von den Raendern her frei, negativ frisst er sich von aussen herein */ rip: number;
  /** Versetzte Bildspuren, 0..1 */ trace: number;
  /** Unschaerfe am Bildrand nach einem Geisterschreck, 0..1; die Mitte bleibt klar */ blur: number;
}
/** Zeilen des Rasters im PS1-Modus */ export const RASTER = 270;
const VS = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
/** Eigene, schlanke Nachbearbeitung: HDR-Ziel, Bloom, ACES, Farblook, Korn, Vignette, kontrollierte Bildstoerung. */
export class Pipeline {
  private hdr!: THREE.WebGLRenderTarget;
  private b: THREE.WebGLRenderTarget[] = [];
  private scene = new THREE.Scene();
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private quad: THREE.Mesh;
  private down: THREE.ShaderMaterial;
  private up: THREE.ShaderMaterial;
  private fin: THREE.ShaderMaterial;
  w = 2;
  h = 2;
  /** Groesse des gezeichneten Bildes; im Raster kleiner als die Ausgabe */ sw = 0;
  sh = 0;
  /** Anteil der vollen Aufloesung, siehe app.ts (anpassbare Aufloesung) */ scale = 1;
  private glow = 1;
  readonly p: PostParams = {
    grain: 1,
    vignette: 1,
    bloom: 1,
    chroma: 0.5,
    glitch: 0,
    edge: 0,
    gamma: 1,
    sat: 1,
    gain: 1,
    tint: new THREE.Color(1, 1, 1),
    fade: 0,
    danger: 0,
    retro: 0,
    t: 0,
    black: 0,
    blur: 0,
    rip: 0,
    trace: 0,
  };
  constructor(
    private r: THREE.WebGLRenderer,
    public q: Quality,
  ) {
    const S = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>): THREE.ShaderMaterial =>
      new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, depthTest: false, depthWrite: false });
    this.down = S(
      SAFE +
        // Ungueltige Pixel duerfen nie in die Bloom-Kette gelangen, sonst werden sie zu grossen Flaechen
        'varying vec2 u; uniform sampler2D s; uniform vec2 px; uniform float th; void main(){ vec3 c = fin(texture2D(s, u + px * vec2(-1,-1)).rgb) + fin(texture2D(s, u + px * vec2(1,-1)).rgb) + fin(texture2D(s, u + px * vec2(-1,1)).rgb) + fin(texture2D(s, u + px).rgb); c *= 0.25; c = min(c, vec3(12.0)); if (th > 0.0) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(th * 0.6, th * 2.2, l); } gl_FragColor = vec4(c, 1.0); }',
      { s: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0 } },
    );
    this.up = S(
      'varying vec2 u; uniform sampler2D s; uniform vec2 px; void main(){ vec3 c = texture2D(s, u).rgb * 4.0; c += (texture2D(s, u + px * vec2(-1,0)).rgb + texture2D(s, u + px * vec2(1,0)).rgb + texture2D(s, u + px * vec2(0,-1)).rgb + texture2D(s, u + px * vec2(0,1)).rgb) * 2.0; c += texture2D(s, u - px).rgb + texture2D(s, u + px).rgb + texture2D(s, u + px * vec2(1,-1)).rgb + texture2D(s, u + px * vec2(-1,1)).rgb; gl_FragColor = vec4(c / 16.0, 1.0); }',
      { s: { value: null }, px: { value: new THREE.Vector2() } },
    );
    this.up.blending = THREE.AdditiveBlending;
    this.up.transparent = true;
    this.fin = S(
      `${SAFE}varying vec2 u; uniform sampler2D s, bl; uniform vec2 res; uniform float grain, vig, bloom, chroma, glitch, edge, gamma, sat, gain, fade, danger, retro, t, black, blur, rip, trace, pick; uniform vec3 tint;
float h(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
float rn(float x){ float i = floor(x), f = fract(x); return mix(h(vec2(i, 3.7)), h(vec2(i + 1.0, 3.7)), f * f * (3.0 - 2.0 * f)); }
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
void main(){ vec2 q = u; if (retro > 0.5) { vec2 g = vec2(floor(res.x / res.y * 270.0), 270.0); q = (floor(q * g) + 0.5 + pick) / g; } float b1 = floor(q.y * 26.0 + t * 7.0); float tear = step(1.0 - glitch * 0.35, h(vec2(b1, floor(t * 14.0)))); q.x += (h(vec2(b1, floor(t * 20.0))) - 0.5) * 0.055 * tear * glitch + sin(q.y * 90.0 + t * 30.0) * 0.0011 * glitch; float ew = abs(edge) * smoothstep(0.24, 0.5, (q.x - 0.5) * sign(edge)); q.x += (h(vec2(floor(q.y * 64.0), floor(t * 16.0))) - 0.5) * 0.045 * ew; vec2 d = q - 0.5; float r2 = dot(d, d); float ca = (chroma * 0.0022 + glitch * 0.007 + danger * 0.0022) * (0.25 + r2 * 3.0); vec3 c; c.r = texture2D(s, q - d * ca).r; c.g = texture2D(s, q).g; c.b = texture2D(s, q + d * ca).b; c = fin(c); float eb = blur * smoothstep(0.06, 0.34, r2); if (eb > 0.01) { vec3 bs = c; for (int i = 1; i < 13; i++) { float fi = float(i); bs += fin(texture2D(s, q + vec2(cos(fi * 2.4), sin(fi * 2.4) * res.x / res.y) * sqrt(fi / 12.0) * 0.013 * eb).rgb); } c = bs / 13.0; } if (trace > 0.01) { float hb = floor(q.y * 9.0); float sx = (h(vec2(hb, 3.0)) - 0.5) * 0.09 * trace; vec3 e1 = fin(texture2D(s, q + vec2(0.045 * trace + sx, 0.012 * trace)).rgb), e2 = fin(texture2D(s, q - vec2(0.06 * trace - sx, 0.02 * trace)).rgb); c = mix(c, max(c * 0.75, max(e1 * vec3(0.75, 0.5, 0.45), e2 * vec3(0.4, 0.55, 0.62))), min(1.0, trace)); } c += fin(texture2D(bl, q).rgb) * bloom * 0.11; c *= gain * 1.18; float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, sat * (1.0 - danger * 0.35)) * tint; c = aces(c); c = pow(c, vec3(1.0 / (2.2 * gamma))); float v = 1.0 - smoothstep(0.22, 0.95, r2 * (1.65 + danger * 0.6)); c *= mix(1.0, v, vig * 0.82); c.r += danger * 0.05 * smoothstep(0.12, 0.6, r2); float n = h(q * res * 0.5 + fract(t * 13.7) * 91.0) - 0.5; float lum = dot(c, vec3(0.33)); c += n * grain * 0.075 * (1.0 - lum * 0.65); c += glitch * 0.05 * (h(vec2(floor(q.y * res.y * 0.5), t)) - 0.5); if (retro > 0.5) c = floor(c * 31.0 + h(gl_FragCoord.xy) * 0.9) / 31.0; c = mix(c, vec3(0.0), clamp(fade, 0.0, 1.0)); c = mix(c, vec3(0.0), black); if (abs(rip) > 0.001) { vec2 e = abs(u - 0.5) * 2.0; vec2 sd = sign(u - 0.5) * 7.0; float nx = rn(u.y * 11.0 + sd.x) * 0.16 + rn(u.y * 47.0 + sd.x) * 0.05 + rn(u.y * 210.0) * 0.018, ny = rn(u.x * 9.0 + sd.y) * 0.12 + rn(u.x * 60.0 + sd.y) * 0.03; float dist = max(e.x + nx, e.y + ny); float gap = rip > 0.0 ? rip - dist : dist - (1.0 + rip); float m = smoothstep(0.0, 0.018, gap), rim = smoothstep(0.055, 0.0, abs(gap)) * (1.0 - m); float hair = step(0.985, h(vec2(floor(u.x * 420.0), 5.0))); c = mix(c * (1.0 - rim * 0.7) + rim * vec3(0.10, 0.045, 0.02), vec3(0.012, 0.010, 0.009) + hair * 0.07 * (1.0 - e.y), m); } gl_FragColor = vec4(c, 1.0); }`,
      {
        s: { value: null },
        bl: { value: null },
        res: { value: new THREE.Vector2() },
        grain: { value: 1 },
        vig: { value: 1 },
        bloom: { value: 1 },
        chroma: { value: 0 },
        glitch: { value: 0 },
        edge: { value: 0 },
        gamma: { value: 1 },
        sat: { value: 1 },
        gain: { value: 1 },
        fade: { value: 0 },
        danger: { value: 0 },
        retro: { value: 0 },
        t: { value: 0 },
        black: { value: 0 },
        blur: { value: 0 },
        rip: { value: 0 },
        trace: { value: 0 },
        pick: { value: 0 },
        tint: { value: this.p.tint },
      },
    );
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.fin);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
  }
  resize(w: number, h: number): void {
    w = Math.max(2, Math.floor(w));
    h = Math.max(2, Math.floor(h));
    if (this.w === w && this.h === h && this.hdr) return;
    this.w = w;
    this.h = h;
    this.fit();
  }
  /**
   * Zielgroesse des Bildes. Das Raster (PS1) zeigt 270 Zeilen und greift je Kaestchen genau einen Bildpunkt heraus. Mehr als zwei
   * Bildpunkte je Kaestchen zu berechnen aendert am Ergebnis nichts, kostet aber ein Vielfaches.
   */
  private fit(): void {
    let w: number, h: number;
    if (this.p.retro > 0.5) {
      const k = this.scale < 0.75 ? 1 : 2,
        n = RASTER * k;
      h = Math.min(this.h, n);
      w = this.h > n ? Math.floor((this.w / this.h) * RASTER) * k : this.w;
    } else {
      w = Math.max(2, Math.round(this.w * this.scale));
      h = Math.max(2, Math.round(this.h * this.scale));
    }
    if (this.hdr && this.sw === w && this.sh === h) return;
    this.sw = w;
    this.sh = h;
    this.disposeTargets();
    this.hdr = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: this.q.msaa, depthBuffer: true });
    if (!this.q.bloom) return;
    // Die groebste Stufe hat immer rund 30 Zeilen, damit der Schein bei jeder Aufloesung gleich weit reicht
    const n = Math.max(3, Math.min(6, Math.round(Math.log2(h / 31))));
    this.glow = 5 / n;
    for (let i = 1; i <= n; i++)
      this.b.push(new THREE.WebGLRenderTarget(Math.max(2, w >> i), Math.max(2, h >> i), { type: THREE.HalfFloatType, depthBuffer: false }));
  }
  private pass(m: THREE.ShaderMaterial, t: THREE.WebGLRenderTarget | null, clear = true): void {
    this.quad.material = m;
    this.r.setRenderTarget(t);
    const a = this.r.autoClear;
    this.r.autoClear = clear;
    this.r.render(this.scene, this.cam);
    this.r.autoClear = a;
  }
  render(scene: THREE.Scene, cam: THREE.Camera): void {
    const r = this.r;
    this.fit();
    r.setRenderTarget(this.hdr);
    r.render(scene, cam);
    let src: THREE.Texture = this.hdr.texture;
    if (this.q.bloom && this.p.bloom > 0) {
      this.b.forEach((t, i) => {
        const s = i ? this.b[i - 1] : this.hdr;
        this.down.uniforms.s.value = src;
        (this.down.uniforms.px.value as THREE.Vector2).set(0.5 / s.width, 0.5 / s.height);
        this.down.uniforms.th.value = i ? 0 : 0.62;
        this.pass(this.down, t);
        src = t.texture;
      });
      for (let i = this.b.length - 1; i > 0; i--) {
        this.up.uniforms.s.value = this.b[i].texture;
        (this.up.uniforms.px.value as THREE.Vector2).set(1 / this.b[i].width, 1 / this.b[i].height);
        this.pass(this.up, this.b[i - 1], false);
      }
    }
    const u = this.fin.uniforms,
      p = this.p;
    u.s.value = this.hdr.texture;
    u.bl.value = this.q.bloom ? this.b[0].texture : null;
    (u.res.value as THREE.Vector2).set(this.w, this.h);
    u.grain.value = p.grain;
    u.vig.value = p.vignette;
    u.bloom.value = this.q.bloom ? p.bloom * this.glow : 0;
    // Bei zwei Bildpunkten je Kaestchen liegt die Mitte genau zwischen ihnen: einen herausgreifen, sonst wird das Bild weich
    u.pick.value = p.retro > 0.5 && this.sh < this.h && this.sh === RASTER * 2 ? 0.25 : 0;
    u.chroma.value = p.chroma;
    u.glitch.value = p.glitch;
    u.edge.value = p.edge;
    u.gamma.value = p.gamma;
    u.sat.value = p.sat;
    u.gain.value = p.gain;
    u.fade.value = p.fade;
    u.danger.value = p.danger;
    u.retro.value = p.retro;
    u.t.value = p.t % 1000;
    u.black.value = p.black;
    u.blur.value = p.blur;
    u.rip.value = p.rip;
    u.trace.value = p.trace;
    this.pass(this.fin, null);
  }
  private disposeTargets(): void {
    this.hdr?.dispose();
    this.b.forEach((t) => t.dispose());
    this.b = [];
  }
  dispose(): void {
    this.disposeTargets();
    this.down.dispose();
    this.up.dispose();
    this.fin.dispose();
    this.quad.geometry.dispose();
  }
}
