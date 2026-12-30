// Rendu « vieille console » : sommets qui tremblent, lumière précalculée, image tramée.
import * as THREE from 'three';

export const U = {
  uG0: { value: 1 }, uG1: { value: 1 }, uG2: { value: 1 },
  uSnap: { value: new THREE.Vector2(240, 135) }, uTime: { value: 0 },
};

export function patch(m: THREE.MeshLambertMaterial, probe?: { value: THREE.Color }, jitter?: { value: number }, baked = true) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { uProbe: probe ?? { value: new THREE.Color(0) }, uJit: jitter ?? { value: 0 } });
    s.vertexShader = (baked ? 'attribute vec3 aL0; attribute vec3 aL1; attribute vec3 aL2;\n' : '') + `varying vec3 vL0; varying vec3 vL1; varying vec3 vL2; uniform vec2 uSnap; uniform float uJit; uniform float uTime;\n` + s.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        if (uJit > 0.0) { vec3 q = floor(position * 9.0) + floor(uTime * 11.0); transformed += uJit * (fract(sin(vec3(dot(q, vec3(12.98, 78.2, 37.7)), dot(q, vec3(39.3, 11.1, 83.1)), dot(q, vec3(73.1, 52.2, 9.1)))) * 43758.5) - 0.5); }`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        ${baked ? 'vL0 = aL0; vL1 = aL1; vL2 = aL2;' : 'vL0 = vL1 = vL2 = vec3(0.0);'}
        if (gl_Position.w > 0.05) { vec3 sp = gl_Position.xyz / gl_Position.w; sp.xy = floor(sp.xy * uSnap + 0.5) / uSnap; gl_Position.xyz = sp * gl_Position.w; }`);
    s.fragmentShader = 'varying vec3 vL0; varying vec3 vL1; varying vec3 vL2; uniform float uG0; uniform float uG1; uniform float uG2; uniform vec3 uProbe;\n' + s.fragmentShader
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.indirectDiffuse += diffuseColor.rgb * (vL0 * uG0 + vL1 * uG1 + vL2 * uG2 + uProbe);`);
  };
  m.customProgramCacheKey = () => 'psx' + (baked ? 1 : 0);
  return m;
}

const matCache = new Map<string, THREE.MeshLambertMaterial>();
export function worldMat(key: string, tex: THREE.Texture | null, o: THREE.MeshLambertMaterialParameters = {}) {
  let m = matCache.get(key);
  if (!m) { m = patch(new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, ...o })); matCache.set(key, m); }
  return m;
}

const POST_FRAG = `
precision highp float;
uniform sampler2D tScene; uniform vec2 uRes; uniform float uT, uBright, uSeen, uNear, uWear, uFade, uFlash, uGrain, uCine; uniform vec3 uTint; uniform float uSat;
varying vec2 vUv;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float bayer(vec2 p){ ivec2 i = ivec2(mod(p, 4.0)); int k = i.x + i.y * 4;
  float m[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.); return (m[k] + 0.5) / 16.0 - 0.5; }
void main(){
  vec2 uv = vUv; vec2 px = floor(vUv * uRes);
  float tk = floor(uT * 18.0);
  // déchirures de bande : plus un autre veilleur est proche, plus l'image se brouille
  float line = floor(px.y / 3.0);
  float n1 = h21(vec2(line, tk)); float band = smoothstep(0.35, 0.0, abs(fract(uT * 0.13 + 0.2 * uWear) * 1.4 - 0.2 - vUv.y));
  float tear = step(1.0 - 0.10 * uNear - 0.55 * uSeen - 0.02 * uWear * band, n1) * (h21(vec2(line * 1.7, tk + 3.0)) - 0.5);
  uv.x += tear * (0.02 + 0.10 * uSeen + 0.03 * uNear);
  uv.x += sin(vUv.y * 40.0 + uT * 9.0) * 0.0025 * (uSeen * 2.0 + uNear);
  uv.y += uSeen * uSeen * (h21(vec2(tk, 1.0)) - 0.5) * 0.02;
  float ca = (0.3 + 3.5 * uSeen + 1.4 * uNear) / uRes.x;
  vec3 c = vec3(texture2D(tScene, uv + vec2(ca, 0.0)).r, texture2D(tScene, uv).g, texture2D(tScene, uv - vec2(ca, 0.0)).b);
  c *= uBright;
  c = c / (c + 0.55) * 1.32;            // écrase les hautes lumières
  c = pow(max(c, 0.0), vec3(1.0 / 2.2));
  float l = dot(c, vec3(0.3, 0.59, 0.11));
  c = mix(vec3(l), c, uSat);
  c = mix(c * uTint, c, smoothstep(0.25, 0.95, l));
  c += (1.0 - smoothstep(0.0, 0.35, l)) * 0.018 * uTint;
  vec2 q = vUv - 0.5; float vig = 1.0 - dot(q, q) * (0.95 + uSeen * 0.9);
  c *= vig;
  float g = h21(px + fract(uT * 7.31) * 91.7) - 0.5;
  c += g * (0.035 * uGrain + 0.09 * uNear + 0.2 * uSeen);
  c = mix(c, vec3(1.0) - c.gbr, step(0.985, uSeen) * step(0.5, h21(vec2(tk, 9.0))));
  c = mix(c, vec3(1.0, 0.98, 0.92), uFlash);
  c *= 1.0 - uFade;
  if (uCine > 0.0) c *= step(uCine * 0.115, vUv.y) * step(uCine * 0.115, 1.0 - vUv.y);
  float lv = 26.0; c = floor(c * lv + bayer(px) * 0.95 + 0.5) / lv;
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

export class Gfx {
  r: THREE.WebGLRenderer; rt: THREE.WebGLRenderTarget; quadScene = new THREE.Scene(); quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  post: THREE.ShaderMaterial; w = 480; h = 270; target = 270;
  constructor(public canvas: HTMLCanvasElement) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.BasicShadowMap; this.r.autoClear = true;
    this.rt = new THREE.WebGLRenderTarget(480, 270, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.post = new THREE.ShaderMaterial({
      uniforms: { tScene: { value: this.rt.texture }, uRes: { value: new THREE.Vector2() }, uT: { value: 0 }, uBright: { value: 1 }, uSeen: { value: 0 }, uNear: { value: 0 }, uWear: { value: 0 }, uFade: { value: 0 }, uFlash: { value: 0 }, uGrain: { value: 1 }, uTint: { value: new THREE.Color(0.8, 1, 0.92) }, uSat: { value: 1 }, uCine: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: POST_FRAG, depthTest: false, depthWrite: false,
    });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.post); q.frustumCulled = false; this.quadScene.add(q);
  }
  resize(cam: THREE.PerspectiveCamera) {
    const W = Math.max(320, innerWidth * devicePixelRatio), H = Math.max(200, innerHeight * devicePixelRatio), k = Math.max(1, Math.round(H / this.target));
    this.w = Math.ceil(W / k); this.h = Math.ceil(H / k);
    this.r.setPixelRatio(1); this.r.setSize(this.w, this.h, false); this.rt.setSize(this.w, this.h);
    this.post.uniforms.uRes.value.set(this.w, this.h); U.uSnap.value.set(this.w / 2, this.h / 2);
    cam.aspect = this.w / this.h; cam.updateProjectionMatrix();
  }
  render(scene: THREE.Scene, cam: THREE.Camera) {
    this.r.setRenderTarget(this.rt); this.r.render(scene, cam);
    this.r.setRenderTarget(null); this.r.render(this.quadScene, this.quadCam);
  }
}
