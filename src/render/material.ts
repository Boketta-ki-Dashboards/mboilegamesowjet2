import * as THREE from 'three';
import type { Assets } from './assets';
import { MATS, type Mat, type MatDef } from '../world/materials';
import type { EnvDef } from '../levels/types';
import { patternTexture } from './patterns';

/** Gemeinsame Uniforms aller Weltmaterialien. */
export interface Shared {
  uTime: { value: number };
  uSnow: { value: number };
  uWet: { value: number };
  uFogC: { value: THREE.Color };
  uFogD: { value: number };
  /** 0..1: Schneesturm verdeckt die Fernkulisse */ uHide: { value: number };
  uFogH: { value: number };
  uSnowCol: { value: THREE.Color };
  uLZ: { value: number[] };
  /** Hoehe von Vordaechern in der Draufsicht: darunter liegt kein Schnee */ tDry: { value: THREE.Texture };
  uDryK: { value: number };
}
const NODRY = new THREE.DataTexture(new Float32Array([-50]), 1, 1, THREE.RedFormat, THREE.FloatType);
NODRY.needsUpdate = true;
export const makeShared = (): Shared => ({
  uTime: { value: 0 },
  uSnow: { value: 0 },
  uWet: { value: 0 },
  uFogC: { value: new THREE.Color() },
  uFogD: { value: 0.02 },
  uHide: { value: 0 },
  uFogH: { value: 0 },
  uSnowCol: { value: new THREE.Color(0.8, 0.86, 0.95) },
  uLZ: { value: new Array(16).fill(0) },
  tDry: { value: NODRY },
  uDryK: { value: 0 },
});
const FOGFN = `
uniform vec3 uFogC; uniform float uFogD; uniform float uFogH; varying vec3 vWp;
float fogAmt(float d, float k){ float h = exp(-max(vWp.y - uFogH, 0.0) * 0.035); float f = d * uFogD * mix(0.55, 1.0, h) * k; return 1.0 - exp(-f * f * 1.15); }`;
/**
 * Punktlichter in einer echten Schleife. three rollt sie aus, bei zwoelf Leuchten wird daraus ein sehr grosser Shader. Hier endet
 * die Rechnung sofort, wenn die Leuchte nicht bis zu diesem Bildpunkt reicht oder in einem anderen Raum haengt.
 */
const LIGHTS = ((): string => {
  const C = THREE.ShaderChunk.lights_fragment_begin,
    a = C.indexOf('#if ( NUM_POINT_LIGHTS > 0 )'),
    b = C.indexOf('#if ( NUM_SPOT_LIGHTS > 0 )');
  return (
    C.slice(0, a) +
    `#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
  for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
    vec3 toLight = pointLights[ i ].position - geometryPosition;
    float reach = pointLights[ i ].distance;
    if ( dot( toLight, toLight ) >= reach * reach ) continue;
    PointLight pointLight = pointLights[ i ];
    getPointLightInfo( pointLight, geometryPosition, directLight );
    directLight.color *= ZONE;
    if ( directLight.color.r + directLight.color.g + directLight.color.b > 0.0 )
      RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  }
#endif
` +
    // Lampe und Mond: ausserhalb des Kegels oder im Schatten entfaellt der Rest ebenso
    C.slice(b).replaceAll(
      '\tRE_Direct( directLight,',
      '\tif ( directLight.color.r + directLight.color.g + directLight.color.b > 0.0 ) RE_Direct( directLight,',
    )
  );
})();
/** Weltmaterial: Dachschnee auf Flaechen, Naesse, Hoehennebel. `k` daempft Nebel fuer Leuchtendes. */
export function patch(
  m: THREE.Material,
  S: Shared,
  o: {
    snow?: number;
    fogK?: number;
    indoor?: boolean;
    wet?: boolean;
    /** Figuren gehen ein und aus: 0 = draussen, 1 = im Raum. Danach richtet sich, welche Lampen sie treffen */ room?: { value: number };
  } = {},
): void {
  const snow = o.indoor ? 0 : (o.snow ?? 1);
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, S);
    if (o.room) sh.uniforms.uIn = o.room;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vWn;')
      .replace(
        '#include <fog_vertex>',
        'vec4 wpp = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n wpp = instanceMatrix * wpp;\n#endif\n vWp = (modelMatrix * wpp).xyz;',
      );
    // Bei Figuren zaehlt die Normale der tatsaechlichen Pose, nicht die der Ruhehaltung
    sh.vertexShader = sh.vertexShader.replace(
      '#include <skinnormal_vertex>',
      '#include <skinnormal_vertex>\n#ifdef USE_SKINNING\n vWn = normalize(mat3(modelMatrix) * objectNormal);\n#endif',
    );
    sh.vertexShader = sh.vertexShader.includes('#include <beginnormal_vertex>')
      ? sh.vertexShader.replace(
          '#include <beginnormal_vertex>',
          '#include <beginnormal_vertex>\n vec3 wn0 = objectNormal;\n#ifdef USE_INSTANCING\n wn0 = mat3(instanceMatrix) * wn0;\n#endif\n vWn = normalize(mat3(modelMatrix) * wn0);',
        )
      : sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWn = vec3(0.0, 0.0, 1.0);');
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\n${FOGFN}\nvarying vec3 vWn; uniform float uSnow; uniform float uWet; uniform vec3 uSnowCol; uniform sampler2D tDry; uniform float uDryK; float snowK = 0.0;\nfloat h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }\nfloat vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y); }`,
      )
      .replace(
        '#include <fog_fragment>',
        `float fd = length(vWp - cameraPosition); gl_FragColor.rgb = mix(gl_FragColor.rgb, uFogC, ${o.indoor ? '0.55 * ' : ''}fogAmt(fd, ${(o.fogK ?? 1).toFixed(2)}));`,
      );
    if (snow > 0)
      sh.fragmentShader = sh.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>\n { float up = smoothstep(0.45, 0.82, vWn.y + (vn(vWp.xz * 3.1) - 0.5) * 0.35); float dust = smoothstep(0.62, 0.95, vn(vWp.xz * 0.9 + vWp.y * 0.7)) * 0.10 + (1.0 - smoothstep(0.0, 0.75, vWp.y - uFogH)) * 0.0; snowK = clamp((up + dust * step(0.0, vWn.y)) * uSnow * ${snow.toFixed(2)}, 0.0, 1.0) * step(texture2D(tDry, (vWp.xz + (vn(vWp.xz * 4.0) - 0.5) * 0.4) * uDryK + 0.5).r - 0.14, vWp.y); diffuseColor.rgb = mix(diffuseColor.rgb, uSnowCol * (0.82 + 0.18 * vn(vWp.xz * 7.0)), snowK); diffuseColor.rgb *= 1.0 - 0.34 * uWet * (1.0 - snowK); }`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.92, snowK); roughnessFactor = mix(roughnessFactor, roughnessFactor * mix(0.62, 0.34, smoothstep(0.5, 0.95, vWn.y)), uWet * (1.0 - snowK));',
        )
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor *= 1.0 - snowK;');
    // Lichttrennung: Innenleuchten erhellen kein Aussen und umgekehrt (kein Durchscheinen durch Waende/Daecher)
    const zone = o.room ? 'mix( 1.0 - uLZ[ i ], uLZ[ i ], uIn )' : o.indoor ? 'uLZ[ i ]' : '(1.0 - uLZ[ i ])';
    let L = LIGHTS.replace('ZONE', zone);
    if (o.indoor)
      L = L.replace(
        'getDirectionalLightInfo( directionalLight, directLight );',
        'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= 0.0;',
      ).replace(
        /getHemisphereLightIrradiance\( hemisphereLights\[ i \], (\w+) \)/g,
        '0.34 * getHemisphereLightIrradiance( hemisphereLights[ i ], $1 )',
      );
    if (o.room)
      L = L.replace(
        'getDirectionalLightInfo( directionalLight, directLight );',
        'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= 1.0 - uIn;',
      ).replace(
        /getHemisphereLightIrradiance\( hemisphereLights\[ i \], (\w+) \)/g,
        'mix( 1.0, 0.45, uIn ) * getHemisphereLightIrradiance( hemisphereLights[ i ], $1 )',
      );
    if (sh.fragmentShader.includes('#include <lights_fragment_begin>'))
      sh.fragmentShader = sh.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>\n${o.room ? 'uniform float uIn;\n' : ''}#if NUM_POINT_LIGHTS > 0\nuniform float uLZ[ 16 ];\n#endif`,
        )
        .replace('#include <lights_fragment_begin>', L);
  };
  m.customProgramCacheKey = () => `w${snow.toFixed(2)}${o.indoor ? 'i' : ''}${o.room ? 'r' : ''}${(o.fogK ?? 1).toFixed(2)}`;
}
export class Materials {
  private map = new Map<string, THREE.Material>();
  private pats = new Map<string, THREE.Texture>();
  atlas!: { lit: THREE.Texture; dark: THREE.Texture };
  constructor(
    readonly S: Shared,
    private A: Assets,
    readonly env: EnvDef,
    readonly detail: 0 | 1 | 2,
  ) {}
  /** Alle benoetigten Materialien vorab laden (fuer ehrlichen Ladefortschritt). */
  async load(keys: Iterable<string>): Promise<void> {
    await Promise.all(
      [...keys].map(async (k) => {
        if (!this.map.has(k)) this.map.set(k, await this.make(k));
      }),
    );
  }
  get(mat: Mat, indoor: boolean): THREE.Material {
    return this.map.get(mat + (indoor ? '@' : ''))!;
  }
  private async make(k: string): Promise<THREE.Material> {
    const indoor = k.endsWith('@'),
      d: MatDef = MATS[(indoor ? k.slice(0, -1) : k) as Mat];
    let m: THREE.Material;
    if (d.kind === 'glow') {
      m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
      (m as THREE.MeshBasicMaterial).color.setScalar(2.6);
      patch(m, this.S, { snow: 0, fogK: 0.42 });
      return m;
    }
    if (d.kind === 'far') {
      // Silhouetten vor dem Horizont: dunkel bis nebelfarben, unabhaengig von Lampen und Bildnebel
      const g = this.env.fog,
        s = Math.max(0.0001, (g[0] + g[1] + g[2]) / 3),
        k = s > 0.16 ? 0.42 : 0.2;
      return new THREE.ShaderMaterial({
        vertexColors: true,
        uniforms: {
          fog0: { value: new THREE.Color(...g) },
          uHide: this.S.uHide,
          dark: { value: new THREE.Color(g[0] * k * 0.86, g[1] * k * 0.92, g[2] * k * 1.12) },
        },
        // Zum Boden hin geht jede Silhouette in den Dunst ueber. Sonst schneidet ein naher, schon im Nebel verschwundener
        // Dachrand sie hart ab, und der Rest scheint in der Luft zu schweben.
        vertexShader:
          'varying vec3 q; varying float y; void main(){ q = color; y = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader:
          'varying vec3 q; varying float y; uniform vec3 fog0, dark; uniform float uHide; void main(){ float z = clamp(q.r, 0.0, 1.0), low = 1.0 - smoothstep(6.0, 34.0, y); vec3 c = mix(dark, fog0, mix(z, 1.0, low * 0.82)); vec3 l = q.b < 0.0 ? vec3(0.9, 0.07, 0.04) : mix(vec3(0.5, 0.57, 0.66), vec3(1.0, 0.6, 0.26), q.b); c += l * q.g * (1.0 - q.r * 0.55) * (1.0 - low * 0.35); c = mix(c, fog0, uHide); gl_FragColor = vec4(c, 1.0); }',
      });
    }
    if (d.kind === 'glassLit') {
      m = new THREE.MeshBasicMaterial({ map: this.atlas.lit, vertexColors: true });
      (m as THREE.MeshBasicMaterial).color.setScalar(1.15);
      patch(m, this.S, { snow: 0, fogK: 0.55 });
      return m;
    }
    if (d.kind === 'glassDark') {
      m = new THREE.MeshStandardMaterial({
        map: this.atlas.dark,
        vertexColors: true,
        roughness: 0.12,
        metalness: 0.35,
        envMapIntensity: 1,
      });
      patch(m, this.S, { snow: 0, indoor });
      return m;
    }
    if (d.kind === 'glass') {
      m = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.08,
        metalness: 0.1,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      });
      patch(m, this.S, { snow: 0, indoor });
      return m;
    }
    if (d.kind === 'water') {
      m = new THREE.MeshStandardMaterial({ color: 0x0a1016, roughness: 0.12, metalness: 0.55 });
      patch(m, this.S, { snow: 0 });
      return m;
    }
    const s = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: d.rough ?? 0.92, metalness: d.metal ?? 0 });
    if (d.pat) {
      s.map = this.pats.get(d.pat) ?? patternTexture(d.pat);
      this.pats.set(d.pat, s.map);
      if (d.pat === 'lace') {
        s.alphaTest = 0.4;
        s.side = THREE.DoubleSide;
      }
    }
    if (d.tex) {
      const [a, n, r] = await Promise.all([
        this.A.texture(d.tex + '_diff', true),
        this.detail > 0 ? this.A.texture(d.tex + '_nor', false) : null,
        this.detail > 1 ? this.A.texture(d.tex + '_arm', false) : null,
      ]);
      s.map = a;
      if (n) {
        s.normalMap = n;
        s.normalScale.setScalar(d.nor ?? 1);
      }
      if (r) {
        s.roughnessMap = r;
        s.roughness = d.rough ? Math.min(1, d.rough * 1.3) : 1;
        if (d.metal) {
          s.metalnessMap = null;
        }
      }
    }
    patch(s, this.S, { snow: d.snow ?? 1, indoor });
    return s;
  }
  dispose(): void {
    this.map.forEach((m) => m.dispose());
    this.map.clear();
    this.pats.forEach((t) => t.dispose());
    this.pats.clear();
    this.atlas?.lit.dispose();
    this.atlas?.dark.dispose();
  }
}
