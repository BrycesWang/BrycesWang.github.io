/**
 * Apple Studio Three-Point Lighting Rig, ACES Filmic Tone Mapping,
 * Responsive View-Offset Framing, Damped Inertia Rotation, and
 * Real-Time 3D-to-2D Exploded Layer Anchor Projection.
 */

import { createGalleryWorkshop } from './instruments';
import type {
  ExhibitHandle,
  GalleryLightMood,
  GalleryView,
  ProjectedLayerAnchor,
  ThreeNamespace,
  ThreeTextureLike,
} from './types';

export interface CameraViewState {
  vault: HTMLElement;
  worldHost: HTMLElement;
  isReducedMotion(): boolean;
  isSmall(): boolean;
  clock(): number;
  getIndex(): number;
  getSplit(): boolean;
  getInDetail(): boolean;
  getChangeAt(): number;
  getPointer(): { px: number; py: number };
  isDragging(): boolean;
  getTurn(): number;
  setTurn(next: number): void;
  getSpin(): number;
  setSpin(next: number): void;
  isDirty(): boolean;
  clearDirty(): void;
  onAnchorsUpdate?: (anchors: ProjectedLayerAnchor[], explodeAmount: number) => void;
}

interface MoodLightingConfig {
  env: ThreeTextureLike;
  exp: number;
  key: [number, number, number, number, number];
  rim: [number, number, number, number, number];
  fill: [number, number, number, number, number];
  hemi: [number, number, number];
}

const sat = (x: number): number => Math.max(0, Math.min(1, x));

export function createThreeView(T: ThreeNamespace, state: CameraViewState): GalleryView | null {
  const c = document.createElement('canvas');
  const opts: WebGLContextAttributes = {
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  };
  const ctx = c.getContext('webgl2', opts) || c.getContext('webgl', opts);
  if (!ctx) return null;

  const r = new T.WebGLRenderer({ canvas: c, context: ctx, ...opts });
  r.toneMapping = T.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.12;
  if ('SRGBColorSpace' in T && 'outputColorSpace' in r) {
    r.outputColorSpace = T.SRGBColorSpace;
  }

  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(30, 1, 0.08, 55);
  const k = createGalleryWorkshop(T, r);
  scene.environment = k.envDay;

  // Apple Hardware Studio Three-Point Rig:
  // 1. Key Light: crisp 5600K cool-neutral studio top-front softbox
  // 2. Rim Light: clean ice-white / cool-silver silhouette edge light
  // 3. Fill Light: restrained warm walnut-desk bounce so sculpture sits naturally on the desk
  const keyLight = new T.DirectionalLight(0xf6f9ff, 3.25);
  const rimLight = new T.DirectionalLight(0xd9ebff, 2.7);
  const fillLight = new T.DirectionalLight(0xc99c6e, 0.82);
  const hemi = new T.HemisphereLight(0xedf4fc, 0x573923, 1.08);
  keyLight.position.set(-4.2, 5.8, 4.6);
  rimLight.position.set(4.1, 4.4, -4.8);
  fillLight.position.set(2.8, -1.8, 3.4);
  scene.add(keyLight, rimLight, fillLight, hemi);

  const MOODS: Record<GalleryLightMood, MoodLightingConfig> = {
    day: {
      env: k.envDay,
      exp: 1.12,
      key: [0xf6f9ff, 3.25, -4.2, 5.8, 4.6],
      rim: [0xd9ebff, 2.7, 4.1, 4.4, -4.8],
      fill: [0xc99c6e, 0.82, 2.8, -1.8, 3.4],
      hemi: [0xedf4fc, 0x573923, 1.08],
    },
    dusk: {
      env: k.envDay,
      exp: 1.08,
      key: [0xf2f0eb, 3.1, -4.8, 4.4, 4.2],
      rim: [0xcce2fa, 2.65, 4.2, 4.2, -4.6],
      fill: [0xc78952, 0.92, 2.6, -1.9, 3.2],
      hemi: [0xdce6f2, 0x4b2f1c, 0.96],
    },
    night: {
      env: k.envNight,
      exp: 1.14,
      key: [0xe8f1ff, 3.15, -2.4, 6.2, 4.2],
      rim: [0xa6d2f8, 2.95, 4.4, 4.6, -4.6],
      fill: [0xb97c46, 0.88, 2.2, -2.0, 2.8],
      hemi: [0xc4d8f0, 0x3b2414, 0.86],
    },
  };

  const pivot = k.group(scene);
  const table = k.group(pivot);
  const gallery = k.group(table);
  const plinth = k.base(table);
  const objects: Array<ExhibitHandle | undefined> = [];
  let ex = 0;
  let zoom = 0;
  let renders = 0;
  let activeMood = '';
  const tmpCol = new T.Color();
  const tmpWorld = new T.Vector3();

  function applyLight(moodKey: string, f: number): void {
    const normalized: GalleryLightMood =
      moodKey === 'night' ? 'night' : moodKey === 'dusk' || moodKey === 'sunset' ? 'dusk' : 'day';
    const target = MOODS[normalized];
    if (activeMood !== normalized) {
      scene.environment = target.env;
      activeMood = normalized;
    }

    const { px, py } = state.getPointer();
    r.toneMappingExposure += (target.exp - r.toneMappingExposure) * f;
    keyLight.color.lerp(tmpCol.setHex(target.key[0]), f);
    keyLight.intensity += (target.key[1] - keyLight.intensity) * f;
    keyLight.position.x += (target.key[2] + px * 1.25 - keyLight.position.x) * f;
    keyLight.position.y += (target.key[3] - py * 0.95 - keyLight.position.y) * f;
    keyLight.position.z += (target.key[4] - keyLight.position.z) * f;

    rimLight.color.lerp(tmpCol.setHex(target.rim[0]), f);
    rimLight.intensity += (target.rim[1] - rimLight.intensity) * f;
    rimLight.position.x += (target.rim[2] - rimLight.position.x) * f;
    rimLight.position.y += (target.rim[3] - rimLight.position.y) * f;
    rimLight.position.z += (target.rim[4] - rimLight.position.z) * f;

    fillLight.color.lerp(tmpCol.setHex(target.fill[0]), f);
    fillLight.intensity += (target.fill[1] - fillLight.intensity) * f;
    fillLight.position.x += (target.fill[2] - fillLight.position.x) * f;
    fillLight.position.y += (target.fill[3] - fillLight.position.y) * f;
    fillLight.position.z += (target.fill[4] - fillLight.position.z) * f;

    hemi.color.lerp(tmpCol.setHex(target.hemi[0]), f);
    hemi.groundColor?.lerp(tmpCol.setHex(target.hemi[1]), f);
    hemi.intensity += (target.hemi[2] - hemi.intensity) * f;
  }

  function sizeNow(): void {
    const rect = state.worldHost.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width || window.innerWidth));
    const h = Math.max(1, Math.round(rect.height || window.innerHeight));
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8, Math.sqrt(2304000 / (w * h))));
    r.setSize(w, h, false);
    cam.aspect = w / h;
    const mobile = state.isSmall();
    // Center sculpture gracefully on right 2/3 desk spotlight on desktop, upper half on mobile portrait
    const xOff = mobile ? 0 : -w * 0.165;
    const yOff = mobile ? h * 0.22 : h * 0.032;
    cam.setViewOffset(w, h, xOff, yOff, w, h);
    cam.updateProjectionMatrix();
    state.clearDirty();
  }

  function period(): number {
    const split = state.getSplit();
    const animating =
      state.getInDetail() ||
      Math.abs(ex - (split ? 1 : 0)) > 0.006 ||
      Math.abs(state.getSpin()) > 0.03 ||
      state.clock() - state.getChangeAt() < 1.1;
    return animating ? 0.014 : 0.022;
  }

  function draw(t = 0.45, dt = 0.016): void {
    if (state.isDirty()) sizeNow();
    const reduced = state.isReducedMotion();
    const mix = (a: number, b: number, f: number) =>
      reduced ? b : a + (b - a) * (1 - Math.exp(-dt * f));
    const lightMix = reduced ? 1 : 1 - Math.exp(-dt * 4.5);
    const time = reduced ? 0.45 : t;
    applyLight(state.vault.dataset.galleryLight || 'day', lightMix);

    zoom = mix(zoom, state.getInDetail() ? 1 : 0, 6.4);
    // Smooth Expo-like settle for architectural explode / reassemble
    ex = mix(ex, state.getSplit() ? 1 : 0, 5.2);

    if (!state.isDragging()) {
      const nextTurn = state.getTurn() + state.getSpin() * dt;
      state.setTurn(nextTurn);
      state.setSpin(state.getSpin() * Math.exp(-4.8 * dt));
    }

    const mobile = state.isSmall();
    const aspect = Math.max(
      0.42,
      (state.worldHost.clientWidth || window.innerWidth) /
        Math.max(1, state.worldHost.clientHeight || window.innerHeight)
    );
    pivot.scale.setScalar(mobile ? Math.min(0.42, aspect * 0.9) : Math.min(0.72, aspect * 0.54));
    cam.position.set(0, 0.16, 8.35 - zoom * 2.35);

    const index = state.getIndex();
    const lift = reduced ? 1 : 1 - Math.pow(1 - sat((t - state.getChangeAt()) / 0.82), 4);
    let activeObj = objects[index];
    if (!activeObj) {
      activeObj = k.exhibit(gallery, index);
      objects[index] = activeObj;
    }
    objects.forEach((b) => {
      if (b) b.root.visible = b === activeObj;
    });
    activeObj.pose(time, ex);

    const { px, py } = state.getPointer();
    table.rotation.y =
      state.getTurn() -
      0.24 +
      (reduced ? 0 : 0.075 * Math.sin(time * 0.38)) +
      0.075 * px +
      (1 - lift) * 1.15;
    table.rotation.x = 0.16 + 0.036 * py + 0.055 * ex;

    // Keep plinth grounded on the walnut desk while gently framing the tall exploded column
    activeObj.root.position.y =
      0.04 - 0.14 * ex + (reduced ? 0 : Math.sin(time * 1.2) * 0.012);
    activeObj.root.scale.setScalar(1.02 - 0.17 * ex - 0.18 * (1 - lift));
    gallery.position.y = (1 - lift) * 0.55;
    plinth.rotation.y = reduced ? 0 : time * 0.025;

    r.render(scene, cam);
    renders++;

    // Project 3D world anchor points for exploded architectural layer callout labels
    if (state.onAnchorsUpdate) {
      if (ex > 0.02) {
        scene.updateMatrixWorld(true);
        const projected: ProjectedLayerAnchor[] = activeObj.anchors.map((a) => {
          a.node.getWorldPosition(tmpWorld);
          // Offset cleanly toward the camera-right side in world space so callouts align neatly
          tmpWorld.y += a.localOffset[1] * pivot.scale.x * activeObj!.root.scale.x;
          tmpWorld.project(cam);
          const xPct = (tmpWorld.x * 0.5 + 0.5) * 100;
          const yPct = (-tmpWorld.y * 0.5 + 0.5) * 100;
          return { id: a.id, xPct, yPct };
        });
        state.onAnchorsUpdate(projected, ex);
      } else {
        state.onAnchorsUpdate([], 0);
      }
    }
  }

  sizeNow();
  return {
    c,
    live: true,
    period,
    draw,
    stats: () => ({
      renders,
      index: state.getIndex(),
      split: state.getSplit(),
      turn: state.getTurn(),
      ex,
      mood: activeMood,
      triangles: r.info.render.triangles,
    }),
  };
}
