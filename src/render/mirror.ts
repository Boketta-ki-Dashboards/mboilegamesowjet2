import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import type { NightDef } from '../gameplay/night';
import type { Quality } from './quality';
import { patch, type Shared } from './material';

/**
 * Feste Spiegel in Innenraeumen. Das Bild ist klein, zeigt nur den Innenraum und die Figuren und wird auf kleinen Stufen
 * seltener erneuert. Die Spielregel (gameplay: glimpse) rechnet unabhaengig davon mit derselben Flaeche.
 */
export class Mirrors {
  readonly root = new THREE.Group();
  private list: { m: Reflector; at: THREE.Vector3; n: THREE.Vector3; seen: boolean }[] = [];
  /** Welcher Spiegel in diesem Bild an der Reihe ist: nie zwei zugleich, jeder kostet fast ein ganzes Bild */ private turn = -1;
  private res: { dispose(): void }[] = [];
  private n = 0;
  private every = 1;
  /** Steht man vor einem Spiegel? Dann zaehlen auch Figuren hinter dem Ruecken. */ any = false;
  constructor(
    defs: NonNullable<NightDef['mirrors']>,
    S: Shared,
    q: Quality,
    /** Aussenwelt fuer die Dauer des Spiegelbilds ausblenden und den eigenen Kopf zeigen */ hooks: { before(): void; after(): void },
  ) {
    this.every = q.particles > 5000 ? 1 : q.shadow > 512 ? 2 : 4;
    const px = q.particles > 5000 ? 384 : q.shadow > 512 ? 256 : 144,
      wood = new THREE.MeshStandardMaterial({ color: 0x4a3322, roughness: 0.6 });
    patch(wood, S, { snow: 0 });
    this.res.push(wood);
    defs.forEach((d, i) => {
      const g = new THREE.PlaneGeometry(d.w * 2, d.h * 2),
        m = new Reflector(g, {
          textureWidth: Math.round(px * Math.min(1.4, d.w / d.h)),
          textureHeight: px,
          multisample: q.msaa ? 2 : 0,
          clipBias: 0.004,
          shader: {
            name: 'Spiegel',
            uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
            vertexShader:
              'uniform mat4 textureMatrix; varying vec4 vU; varying vec2 u; void main(){ vU = textureMatrix * vec4(position, 1.0); u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
            // Altes Glas: leicht gruen, am Rand blind
            fragmentShader:
              'uniform sampler2D tDiffuse; varying vec4 vU; varying vec2 u; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } void main(){ vec3 c = texture2DProj(tDiffuse, vU).rgb; vec2 e = min(u, 1.0 - u); float r = smoothstep(0.0, 0.1, min(e.x, e.y) + (h(floor(u * 60.0)) - 0.5) * 0.02); gl_FragColor = vec4(min(c, vec3(8.0)) * vec3(0.78, 0.86, 0.82) * mix(0.35, 1.0, r) + vec3(0.004, 0.006, 0.006), 1.0); }',
          },
        });
      m.position.set(d.x + d.nx * 0.03, d.y, d.z + d.nz * 0.03);
      m.rotation.y = Math.atan2(d.nx, d.nz);
      const draw = m.onBeforeRender.bind(m);
      let busy = false;
      m.onBeforeRender = (r, s, c, ...rest): void => {
        if (busy || this.turn !== i || this.n % this.every) return;
        busy = true;
        hooks.before();
        // Andere Spiegel im Spiegelbild bleiben dunkel, sonst rechnet er endlos
        this.list.forEach((o) => o.m !== m && (o.m.visible = false));
        try {
          draw(r, s, c, ...rest);
        } finally {
          this.list.forEach((o) => (o.m.visible = o.seen));
          hooks.after();
          busy = false;
        }
      };
      const f = new THREE.Group();
      f.position.copy(m.position);
      f.rotation.copy(m.rotation);
      for (const [x, y, w, h] of [
        [0, d.h + 0.04, d.w * 2 + 0.16, 0.08],
        [0, -d.h - 0.04, d.w * 2 + 0.16, 0.08],
        [d.w + 0.04, 0, 0.08, d.h * 2],
        [-d.w - 0.04, 0, 0.08, d.h * 2],
      ]) {
        const bg = new THREE.BoxGeometry(w, h, 0.06),
          b = new THREE.Mesh(bg, wood);
        b.position.set(x, y, 0);
        f.add(b);
        this.res.push(bg);
      }
      this.root.add(m, f);
      this.res.push(g, m);
      this.list.push({ m, at: new THREE.Vector3(d.x, d.y, d.z), n: new THREE.Vector3(d.nx, 0, d.nz), seen: false });
    });
  }
  /** `shows`: liegt die Stelle in einem Raum, den die Kamera gerade sehen kann? */
  update(cam: THREE.Vector3, shows: (x: number, y: number, z: number) => boolean): void {
    this.n++;
    // Aus der Ferne bleibt das letzte Bild stehen; gezeichnet wird nur, wovor man wirklich steht
    for (const o of this.list) {
      const near = o.at.distanceToSquared(cam) < 20 * 20 && Math.abs(o.at.y - cam.y) < 2.2;
      o.seen = o.m.visible = near && (cam.x - o.at.x) * o.n.x + (cam.z - o.at.z) * o.n.z > 0 && shows(o.at.x, o.at.y - 1, o.at.z);
    }
    this.any = this.list.some((o) => o.seen);
    // Reihum: in jedem Zeichenbild ist der naechste sichtbare Spiegel dran
    if (this.n % this.every) return;
    for (let k = 1; k <= this.list.length; k++) {
      const i = (Math.max(0, this.turn) + k) % this.list.length;
      if (!this.list[i].seen) continue;
      this.turn = i;
      return;
    }
    this.turn = -1;
  }
  dispose(): void {
    this.res.forEach((r) => r.dispose());
    this.root.removeFromParent();
  }
}
