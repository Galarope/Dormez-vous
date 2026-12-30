// Chargement des ressources incorporées (textures, modèles, sons) depuis des URL data:.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const texUrl = import.meta.glob('./assets/tex/*.png', { eager: true, query: '?inline', import: 'default' }) as Record<string, string>;
const mdlUrl = import.meta.glob('./assets/mdl/*.glb', { eager: true, query: '?inline', import: 'default' }) as Record<string, string>;
const sndUrl = import.meta.glob('./assets/snd/*.{ogg,wav}', { eager: true, query: '?inline', import: 'default' }) as Record<string, string>;
const base = (p: string) => p.split('/').pop()!.replace(/\.\w+$/, '');

export const TEX: Record<string, THREE.Texture> = {};
export interface Model { geo: THREE.BufferGeometry; tex: THREE.Texture; key: string }
export const MDL: Record<string, Model> = {};
export const SND: Record<string, ArrayBuffer> = {};

const bytes = (u: string) => {
  const s = atob(u.slice(u.indexOf(',') + 1)), a = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
  return a.buffer;
};

export function setupTex(t: THREE.Texture) {
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 4;
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

export async function loadAll(progress: (k: number) => void) {
  const jobs: Promise<unknown>[] = []; let done = 0;
  const job = (p: Promise<unknown>) => jobs.push(p.then(() => progress(++done / jobs.length)));
  for (const k in texUrl) job(new Promise<void>((ok, ko) => {
    const im = new Image(); im.onload = () => { TEX[base(k)] = setupTex(new THREE.Texture(im)); ok(); }; im.onerror = ko; im.src = texUrl[k];
  }));
  const gl = new GLTFLoader();
  let atlas: THREE.Texture | null = null;
  for (const k in mdlUrl) job(new Promise<void>((ok, ko) => {
    gl.parse(bytes(mdlUrl[k]), '', (g) => {
      const name = base(k); let mesh: THREE.Mesh | null = null;
      g.scene.updateMatrixWorld(true);
      g.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) mesh = o as THREE.Mesh; });
      const m = mesh! as THREE.Mesh, geo = (m.geometry as THREE.BufferGeometry).clone().applyMatrix4(m.matrixWorld);
      const isHosp = /_01$/.test(name);
      let tex = setupTex((m.material as THREE.MeshStandardMaterial).map!);
      if (!isHosp) { atlas ??= tex; tex = atlas; } // le pack partage un seul atlas
      MDL[name] = { geo: geo.index ? geo.toNonIndexed() : geo, tex, key: isHosp ? name : 'atlas' };
      ok();
    }, ko);
  }));
  for (const k in sndUrl) SND[base(k)] = bytes(sndUrl[k]);
  await Promise.all(jobs);
}
