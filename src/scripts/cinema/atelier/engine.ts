/**
 * 01 Atelier — Core Rendering & Spatial Simulation Engine:
 * - CameraSystem (dolly, spring parallax, mobile pan, rack-focus DoF, worldToScreen/screenToWorld)
 * - CharacterController (perspective floor trapezoid walk, facing flip, stride bob, contact shadow)
 * - AtelierRenderer (3-pass WebGL GLSL Baked-GI + God Rays + Bokeh DoF + Dust Motes, with Canvas2D fallback)
 */

import type {
  AtelierConfig,
  AtelierMood,
  DofFocusRect,
  HotspotConfig,
  Vec2,
} from '../../../data/atelier';
import { getFinEdition } from '../runtime';
import type { AtelierAudioEngine } from './bus';

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function pointInPolygon(pt: Vec2, poly: Vec2[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect =
      yi > pt.y !== yj > pt.y && pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function closestPointOnSegment(p: Vec2, a: Vec2, b: Vec2): Vec2 {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 1e-9) return { x: a.x, y: a.y };
  const t = clamp(((p.x - a.x) * abx + (p.y - a.y) * aby) / lenSq, 0, 1);
  return { x: a.x + abx * t, y: a.y + aby * t };
}

export class AtelierCameraSystem {
  config: AtelierConfig;
  imgW: number;
  imgH: number;
  vw: number;
  vh: number;
  overscan = 1.022;

  bootTarget = 0;
  bootProgress = 0;

  targetX = 0.5;
  targetY = 0.45;
  targetZoom = 1.0;

  camX = 0.5;
  camY = 0.45;
  camZoom = 1.0;

  mobilePanX = 0.52063;

  ptrTargetX = 0;
  ptrTargetY = 0;
  ptrX = 0;
  ptrY = 0;

  dofTargetStrength = 0;
  dofStrength = 0;
  focusRect: DofFocusRect = { x: 0.5, y: 0.5, rx: 0.2, ry: 0.2 };
  targetFocusRect: DofFocusRect = { x: 0.5, y: 0.5, rx: 0.2, ry: 0.2 };

  reducedMotion = false;
  isFocused = false;

  centerX = 0.5;
  centerY = 0.5;
  visSpanW = 1.0;
  visSpanH = 1.0;
  pixelScale = 1.0;

  constructor(config: AtelierConfig) {
    this.config = config;
    this.imgW = config.scene.naturalWidth || 1672;
    this.imgH = config.scene.naturalHeight || 941;
    this.vw = window.innerWidth || 1440;
    this.vh = window.innerHeight || 900;
    this.resize(this.vw, this.vh);
  }

  setReducedMotion(flag: boolean): void {
    this.reducedMotion = Boolean(flag);
  }

  resize(vw: number, vh: number): void {
    this.vw = Math.max(1, vw);
    this.vh = Math.max(1, vh);
    this._recomputeProjection();
  }

  isMobileViewport(): boolean {
    return this.vw <= 768;
  }

  setBootTarget(val: number): void {
    this.bootTarget = clamp(val, 0, 1);
  }

  setPointerNormalized(nx: number, ny: number): void {
    this.ptrTargetX = clamp(nx, -1, 1);
    this.ptrTargetY = clamp(ny, -1, 1);
  }

  panMobileByDeltaPx(dxPx: number): void {
    if (this.isFocused || this.bootProgress < 0.85) return;
    const deltaWorld = -dxPx / Math.max(1, this.imgW * this.pixelScale);
    const maxSpan = Math.max(0, 0.5 - this.visSpanW * 0.5);
    this.mobilePanX = clamp(this.mobilePanX + deltaWorld, 0.5 - maxSpan, 0.5 + maxSpan);
    this.targetX = this.mobilePanX;
  }

  focusHotspot(hotspot: HotspotConfig | null | undefined): void {
    if (!hotspot) {
      this.resetOverview();
      return;
    }
    this.isFocused = true;
    this.targetX = hotspot.cameraTarget.x;
    this.targetY = hotspot.cameraTarget.y;
    const mobileMul = this.isMobileViewport() ? 0.72 : 1.0;
    this.targetZoom = Math.max(1.18, (hotspot.cameraZoom || 1.68) * mobileMul);
    this.dofTargetStrength = 1.0;
    this.targetFocusRect = hotspot.dofFocus
      ? { ...hotspot.dofFocus }
      : { x: hotspot.cameraTarget.x, y: hotspot.cameraTarget.y, rx: 0.16, ry: 0.18 };
  }

  resetOverview(): void {
    this.isFocused = false;
    this.targetX = this.isMobileViewport() ? this.mobilePanX : 0.5;
    this.targetY = 0.45;
    this.targetZoom = 1.0;
    this.dofTargetStrength = 0.0;
  }

  snapToTargets(): void {
    this.bootProgress = this.bootTarget;
    this.camX = this.targetX;
    this.camY = this.targetY;
    this.camZoom = this.targetZoom;
    this.dofStrength = this.dofTargetStrength;
    this.focusRect = { ...this.targetFocusRect };
    this._recomputeProjection();
  }

  update(dt: number): void {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    const smoothFast = this.reducedMotion ? 1 : 1 - Math.exp(-safeDt * 8.5);
    const smoothCam = this.reducedMotion ? 1 : 1 - Math.exp(-safeDt * 5.8);
    const smoothPtr = this.reducedMotion ? 1 : 1 - Math.exp(-safeDt * 4.5);

    this.bootProgress = lerp(this.bootProgress, this.bootTarget, smoothFast);
    if (Math.abs(this.bootProgress - this.bootTarget) < 0.0008) {
      this.bootProgress = this.bootTarget;
    }

    const bootEase = 1 - Math.pow(1 - this.bootProgress, 3);
    const bootZoomBonus = (1 - bootEase) * 0.16;
    const bootYShift = (1 - bootEase) * -0.035;

    const goalX = this.isFocused
      ? this.targetX
      : this.isMobileViewport()
        ? this.mobilePanX
        : 0.5;
    const goalY = this.isFocused ? this.targetY : 0.45 + bootYShift;
    const goalZoom = (this.isFocused ? this.targetZoom : 1.0) + bootZoomBonus;

    this.camX = lerp(this.camX, goalX, smoothCam);
    this.camY = lerp(this.camY, goalY, smoothCam);
    this.camZoom = lerp(this.camZoom, goalZoom, smoothCam);

    const bootBokeh = (1 - bootEase) * 0.72;
    const goalDof = Math.max(this.dofTargetStrength, bootBokeh);
    this.dofStrength = lerp(this.dofStrength, goalDof, smoothCam);

    this.focusRect.x = lerp(this.focusRect.x, this.targetFocusRect.x, smoothCam);
    this.focusRect.y = lerp(this.focusRect.y, this.targetFocusRect.y, smoothCam);
    this.focusRect.rx = lerp(this.focusRect.rx, this.targetFocusRect.rx, smoothCam);
    this.focusRect.ry = lerp(this.focusRect.ry, this.targetFocusRect.ry, smoothCam);

    const parScale =
      this.reducedMotion || this.isMobileViewport() ? 0 : this.isFocused ? 0.35 : 1.0;
    this.ptrX = lerp(this.ptrX, this.ptrTargetX * parScale, smoothPtr);
    this.ptrY = lerp(this.ptrY, this.ptrTargetY * parScale, smoothPtr);

    this._recomputeProjection();
  }

  isSettled(): boolean {
    const bootEase = 1 - Math.pow(1 - this.bootProgress, 3);
    const bootZoomBonus = (1 - bootEase) * 0.16;
    const bootYShift = (1 - bootEase) * -0.035;
    const goalX = this.isFocused
      ? this.targetX
      : this.isMobileViewport()
        ? this.mobilePanX
        : 0.5;
    const goalY = this.isFocused ? this.targetY : 0.45 + bootYShift;
    const goalZoom = (this.isFocused ? this.targetZoom : 1.0) + bootZoomBonus;
    const goalDof = Math.max(this.dofTargetStrength, (1 - bootEase) * 0.72);
    return (
      Math.abs(this.bootProgress - this.bootTarget) < 0.001 &&
      Math.abs(this.camX - goalX) < 0.0008 &&
      Math.abs(this.camY - goalY) < 0.0008 &&
      Math.abs(this.camZoom - goalZoom) < 0.0015 &&
      Math.abs(this.dofStrength - goalDof) < 0.004
    );
  }

  private _recomputeProjection(): void {
    const baseScale = Math.max(this.vw / this.imgW, this.vh / this.imgH);
    const effZoom = this.camZoom * this.overscan;
    this.pixelScale = baseScale * effZoom;

    this.visSpanW = clamp(this.vw / (this.imgW * this.pixelScale), 0.05, 1.0);
    this.visSpanH = clamp(this.vh / (this.imgH * this.pixelScale), 0.05, 1.0);

    const pxStrength = this.config.scene.parallaxStrength?.x ?? 0.015;
    const pyStrength = this.config.scene.parallaxStrength?.y ?? 0.01;

    const halfW = this.visSpanW * 0.5;
    const halfH = this.visSpanH * 0.5;

    this.centerX = clamp(this.camX + this.ptrX * pxStrength, halfW, 1 - halfW);
    this.centerY = clamp(this.camY + this.ptrY * pyStrength, halfH, 1 - halfH);
  }

  worldToScreen(nx: number, ny: number): Vec2 {
    return {
      x: ((nx - this.centerX) / this.visSpanW + 0.5) * this.vw,
      y: ((ny - this.centerY) / this.visSpanH + 0.5) * this.vh,
    };
  }

  worldToScreenUv(nx: number, ny: number): { u: number; v: number } {
    return {
      u: (nx - this.centerX) / this.visSpanW + 0.5,
      v: (ny - this.centerY) / this.visSpanH + 0.5,
    };
  }

  screenToWorld(sx: number, sy: number): Vec2 {
    const nx = this.centerX + (sx / this.vw - 0.5) * this.visSpanW;
    const ny = this.centerY + (sy / this.vh - 0.5) * this.visSpanH;
    return { x: clamp(nx, 0, 1), y: clamp(ny, 0, 1) };
  }

  getFocusScreenEllipse(): { cx: number; cy: number; rx: number; ry: number } {
    if (!this.isFocused && this.bootProgress < 0.99) {
      return { cx: 0.5, cy: 0.48, rx: 0.08, ry: 0.08 };
    }
    const center = this.worldToScreenUv(this.focusRect.x, this.focusRect.y);
    return {
      cx: center.u,
      cy: center.v,
      rx: this.focusRect.rx / this.visSpanW,
      ry: this.focusRect.ry / this.visSpanH,
    };
  }
}

export interface CharacterDomNodes {
  wrap: HTMLElement | null;
  spriteIdle: HTMLImageElement | null;
  spriteWalk: HTMLImageElement | null;
  shadow: HTMLElement | null;
  ripple: HTMLElement | null;
}

export interface WalkOptions {
  fast?: boolean;
  showRipple?: boolean;
  camera?: AtelierCameraSystem;
  onArrive?: () => void;
}

export interface CharacterStateSnapshot {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  walking: boolean;
  facing: number;
  scale: number;
}

export class AtelierCharacterController {
  config: AtelierConfig;
  quad: Vec2[];
  charCfg: AtelierConfig['character'];
  audio: AtelierAudioEngine;

  wrapEl: HTMLElement | null;
  spriteIdleEl: HTMLImageElement | null;
  spriteWalkEl: HTMLImageElement | null;
  shadowEl: HTMLElement | null;
  rippleEl: HTMLElement | null;

  x: number;
  y: number;
  targetX: number;
  targetY: number;
  facing = 1;
  walking = false;
  stridePhase = 0;
  lastStepIndex = -1;
  idleTime = 0;
  onArrive: (() => void) | null = null;
  walkDurationScale = 1.0;
  mood: AtelierMood;
  reducedMotion = false;

  minY: number;
  maxY: number;

  constructor(config: AtelierConfig, domNodes: CharacterDomNodes, audioEngine: AtelierAudioEngine) {
    this.config = config;
    this.quad = config.floorQuad;
    this.charCfg = config.character;
    this.audio = audioEngine;

    this.wrapEl = domNodes.wrap;
    this.spriteIdleEl = domNodes.spriteIdle;
    this.spriteWalkEl = domNodes.spriteWalk;
    this.shadowEl = domNodes.shadow;
    this.rippleEl = domNodes.ripple;

    this.x = this.charCfg.startPos.x;
    this.y = this.charCfg.startPos.y;
    this.targetX = this.x;
    this.targetY = this.y;
    this.mood = config.scene.defaultMood || 'day';

    this.minY = Math.min(...this.quad.map((p) => p.y));
    this.maxY = Math.max(...this.quad.map((p) => p.y));
  }

  setMood(mood: AtelierMood): void {
    this.mood = mood;
    if (this.wrapEl) {
      this.wrapEl.dataset.mood = mood;
    }
  }

  setReducedMotion(flag: boolean): void {
    this.reducedMotion = Boolean(flag);
  }

  clampToFloor(worldPt: Vec2): { x: number; y: number; inside: boolean } {
    if (pointInPolygon(worldPt, this.quad)) {
      return { x: worldPt.x, y: worldPt.y, inside: true };
    }
    let best = this.quad[0];
    let bestDist = Infinity;
    for (let i = 0; i < this.quad.length; i++) {
      const a = this.quad[i];
      const b = this.quad[(i + 1) % this.quad.length];
      const cand = closestPointOnSegment(worldPt, a, b);
      const dx = cand.x - worldPt.x;
      const dy = cand.y - worldPt.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDist) {
        bestDist = d2;
        best = cand;
      }
    }
    const cx = (this.quad[0].x + this.quad[1].x + this.quad[2].x + this.quad[3].x) * 0.25;
    const cy = (this.quad[0].y + this.quad[1].y + this.quad[2].y + this.quad[3].y) * 0.25;
    return {
      x: lerp(best.x, cx, 0.015),
      y: lerp(best.y, cy, 0.015),
      inside: false,
    };
  }

  walkTo(worldPt: Vec2, options: WalkOptions = {}): { x: number; y: number; inside: boolean } {
    const clamped = this.clampToFloor(worldPt);
    const dx = clamped.x - this.x;
    const dy = clamped.y - this.y;
    const dist = Math.hypot(dx, dy);

    this.targetX = clamped.x;
    this.targetY = clamped.y;
    this.onArrive = typeof options.onArrive === 'function' ? options.onArrive : null;
    this.walkDurationScale = options.fast ? 1.65 : 1.0;

    if (Math.abs(dx) > 0.004) {
      this.facing = dx >= 0 ? 1 : -1;
    }

    if (options.showRipple && this.rippleEl) {
      this._triggerRipple(clamped.x, clamped.y, options.camera);
    }

    if (dist < 0.008 || this.reducedMotion) {
      this.x = clamped.x;
      this.y = clamped.y;
      this.walking = false;
      const cb = this.onArrive;
      this.onArrive = null;
      if (cb) cb();
      return clamped;
    }

    this.walking = true;
    return clamped;
  }

  private _triggerRipple(wx: number, wy: number, camera?: AtelierCameraSystem): void {
    if (!this.rippleEl || !camera) return;
    const scr = camera.worldToScreen(wx, wy);
    this.rippleEl.style.left = `${scr.x.toFixed(1)}px`;
    this.rippleEl.style.top = `${scr.y.toFixed(1)}px`;
    this.rippleEl.classList.remove('active');
    void this.rippleEl.offsetWidth;
    this.rippleEl.classList.add('active');
  }

  getPerspectiveScale(): number {
    const depthT = clamp((this.y - this.minY) / Math.max(0.001, this.maxY - this.minY), 0, 1);
    return lerp(this.charCfg.scaleFar, this.charCfg.scaleNear, depthT);
  }

  update(dt: number, camera: AtelierCameraSystem): void {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    this.idleTime += safeDt;

    if (this.walking) {
      const dx = this.targetX - this.x;
      const dy = this.targetY - this.y;
      const dist = Math.hypot(dx, dy);
      const depthScale = this.getPerspectiveScale();
      const speed = (this.charCfg.walkSpeed || 0.22) * this.walkDurationScale * (0.85 + depthScale * 0.2);
      const step = speed * safeDt;

      if (dist <= step) {
        this.x = this.targetX;
        this.y = this.targetY;
        this.walking = false;
        this.stridePhase = 0;
        this.lastStepIndex = -1;
        const cb = this.onArrive;
        this.onArrive = null;
        if (cb) cb();
      } else {
        this.x += (dx / dist) * step;
        this.y += (dy / dist) * step;
        this.stridePhase += safeDt * 11.2 * (this.walkDurationScale > 1.2 ? 1.25 : 1.0);
        const stepIdx = Math.floor(this.stridePhase / Math.PI);
        if (stepIdx !== this.lastStepIndex) {
          this.lastStepIndex = stepIdx;
          this.audio.playSoftStep();
        }
      }
    }

    this.render(camera);
  }

  render(camera: AtelierCameraSystem): void {
    if (!this.wrapEl || !camera) return;

    const scr = camera.worldToScreen(this.x, this.y);
    const perspScale = this.getPerspectiveScale();
    const baseHeightPx =
      this.config.scene.naturalHeight * camera.pixelScale * this.charCfg.baseHeightRatio;
    const heightPx = baseHeightPx * perspScale;

    const bobPx =
      this.walking && !this.reducedMotion
        ? -Math.abs(Math.sin(this.stridePhase)) * (this.charCfg.gaitAmplitudePx || 5.5) * perspScale
        : 0;
    const leanDeg =
      this.walking && !this.reducedMotion ? this.facing * (this.charCfg.leanDegrees || 2.2) : 0;
    const breatheScaleY =
      !this.walking && !this.reducedMotion ? 1 + Math.sin(this.idleTime * 2.1) * 0.0065 : 1;

    const footAnchorY = this.charCfg.footAnchorIdle?.y || this.charCfg.footAnchorY || 0.9748;
    const idleAnchorX =
      this.charCfg.torsoCenterIdleX != null ? this.charCfg.torsoCenterIdleX : 0.5;
    const walkTorsoX =
      this.charCfg.torsoCenterWalkRightX != null ? this.charCfg.torsoCenterWalkRightX : idleAnchorX;
    const walkTorsoCompPct = (idleAnchorX - walkTorsoX) * 100;

    this.wrapEl.style.height = `${heightPx.toFixed(1)}px`;
    this.wrapEl.style.transform = `translate3d(${scr.x.toFixed(1)}px, ${scr.y.toFixed(1)}px, 0) translate(${(-idleAnchorX * 100).toFixed(2)}%, ${(-footAnchorY * 100).toFixed(2)}%)`;

    const idleTransform = `translate3d(0, ${bobPx.toFixed(1)}px, 0) rotate(${leanDeg.toFixed(2)}deg) scaleX(${this.facing}) scaleY(${breatheScaleY.toFixed(4)})`;
    const walkTransform = `translate3d(0, ${bobPx.toFixed(1)}px, 0) rotate(${leanDeg.toFixed(2)}deg) scaleX(${this.facing}) translateX(${walkTorsoCompPct.toFixed(2)}%) scaleY(${breatheScaleY.toFixed(4)})`;

    if (this.spriteIdleEl && this.spriteWalkEl) {
      this.spriteIdleEl.style.transform = idleTransform;
      this.spriteWalkEl.style.transform = walkTransform;
      this.spriteIdleEl.style.opacity = this.walking ? '0' : '1';
      this.spriteWalkEl.style.opacity = this.walking ? '1' : '0';
    }

    if (this.shadowEl) {
      const moodOff = this.charCfg.shadowOffsetByMood?.[this.mood] || {
        x: 0.008,
        y: 0.0025,
        alpha: 0.4,
      };
      const strideForwardShift = this.walking ? this.facing * 0.009 * perspScale : 0;
      const shPos = camera.worldToScreen(
        this.x + moodOff.x + strideForwardShift,
        this.y + moodOff.y
      );
      const rx =
        this.config.scene.naturalWidth *
        camera.pixelScale *
        (this.charCfg.shadowRadiusX || 0.032) *
        perspScale;
      const ry =
        this.config.scene.naturalHeight *
        camera.pixelScale *
        (this.charCfg.shadowRadiusY || 0.0115) *
        perspScale;
      const strideWiden = this.walking ? 1.28 : 1.0;
      const airSoften = this.walking ? 1 - Math.abs(Math.sin(this.stridePhase)) * 0.1 : 1;
      this.shadowEl.style.width = `${(rx * 2.35 * strideWiden * airSoften).toFixed(1)}px`;
      this.shadowEl.style.height = `${(ry * 2.15 * airSoften).toFixed(1)}px`;
      this.shadowEl.style.opacity = String(moodOff.alpha);
      this.shadowEl.style.transform = `translate3d(${shPos.x.toFixed(1)}px, ${shPos.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }
  }

  getState(): CharacterStateSnapshot {
    return {
      x: Number(this.x.toFixed(4)),
      y: Number(this.y.toFixed(4)),
      targetX: Number(this.targetX.toFixed(4)),
      targetY: Number(this.targetY.toFixed(4)),
      walking: this.walking,
      facing: this.facing,
      scale: Number(this.getPerspectiveScale().toFixed(3)),
    };
  }
}

const QUAD_VERT = `
  attribute vec2 aPos;
  varying vec2 vUv;
  void main() {
    vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
    gl_Position = vec4(aPos, 0.0, 1.0);
  }
`;

const ROOM_FRAG = `
  precision highp float;
  varying vec2 vUv;

  uniform sampler2D uTexDay;
  uniform sampler2D uTexNight;
  uniform float uHasNight;
  uniform vec2 uCamCenter;
  uniform vec2 uVisSpan;
  uniform float uTime;
  uniform float uNightMix;
  uniform float uDuskMix;

  uniform vec2 uWindowOrigin;
  uniform vec2 uGodRayDir;
  uniform float uGodRayStrength;
  uniform vec4 uShaftStart;
  uniform vec4 uShaftEnd;

  uniform vec4 uLightPosRad[4];
  uniform vec3 uLightColors[4];

  uniform vec2 uProjOrigin;
  uniform vec2 uProjTarget;
  uniform float uProjBeamSpread;
  uniform float uProjBeamStrength;
  uniform float uReducedMotion;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  vec3 acesFilm(vec3 x) {
    float a = 2.51;
    float b = 0.03;
    float c = 2.43;
    float d = 0.59;
    float e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }

  void main() {
    // Exact unified UV projection with DOM .af-wall and camera.worldToScreen() (zero differential drift)
    vec2 roomUv = uCamCenter + (vUv - 0.5) * uVisSpan;
    vec2 sampleUv = clamp(roomUv, vec2(0.001), vec2(0.999));

    vec3 dayCol = texture2D(uTexDay, sampleUv).rgb;
    vec3 nightCol = uHasNight > 0.5 ? texture2D(uTexNight, sampleUv).rgb : dayCol * vec3(0.32, 0.36, 0.52);

    vec3 col = mix(dayCol, nightCol, uNightMix);

    if (uDuskMix > 0.001) {
      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      vec3 duskWarm = col * vec3(1.14, 0.96, 0.80) + vec3(0.035, 0.012, -0.015) * smoothstep(0.15, 0.85, luma);
      vec3 duskShadow = mix(duskWarm, duskWarm * vec3(0.90, 0.86, 1.06), (1.0 - smoothstep(0.0, 0.38, luma)) * 0.55);
      col = mix(col, duskShadow, uDuskMix);
    }

    if (uGodRayStrength > 0.005) {
      vec2 sCenter = mix(uShaftStart.xy, uShaftStart.zw, 0.5);
      vec2 eCenter = mix(uShaftEnd.xy, uShaftEnd.zw, 0.5);
      vec2 axis = eCenter - sCenter;
      float axisLen = max(0.001, length(axis));
      vec2 axisDir = axis / axisLen;
      vec2 perpDir = vec2(-axisDir.y, axisDir.x);

      vec2 rel = roomUv - sCenter;
      float tAlong = dot(rel, axisDir) / axisLen;
      float across = dot(rel, perpDir);

      float startHalfW = max(0.06, length(uShaftStart.zw - uShaftStart.xy) * 0.55);
      float endHalfW = max(0.11, length(uShaftEnd.zw - uShaftEnd.xy) * 0.58);
      float halfW = mix(startHalfW, endHalfW, clamp(tAlong, 0.0, 1.15));

      if (tAlong > -0.15 && tAlong < 1.25) {
        float latMask = exp(-pow(across / halfW, 2.0) * 1.9);
        float lenMask = smoothstep(-0.12, 0.14, tAlong) * (1.0 - smoothstep(0.74, 1.22, tAlong));
        float tFlow = uTime * 0.11 * (1.0 - uReducedMotion);
        float curtain = 0.68 + 0.32 * noise(vec2(across * 16.0 + tFlow, tAlong * 4.2 - tFlow * 0.4));
        float mullions = 0.60 + 0.40 * pow(0.5 + 0.5 * sin((across / halfW) * 9.5 + 0.35 * sin(tFlow)), 1.5);
        vec3 rayColDay = vec3(1.0, 0.93, 0.76);
        vec3 rayColDusk = vec3(1.0, 0.72, 0.40);
        vec3 rayColNight = vec3(0.42, 0.62, 0.96);
        vec3 rayColor = mix(mix(rayColDay, rayColDusk, uDuskMix), rayColNight, uNightMix);
        col += rayColor * latMask * lenMask * curtain * mullions * uGodRayStrength * 0.28;
      }
    }

    float flicker = 1.0 + 0.022 * sin(uTime * 3.1) * (1.0 - uReducedMotion);
    for (int i = 0; i < 4; i++) {
      vec4 lp = uLightPosRad[i];
      float intensity = lp.w;
      if (intensity > 0.005) {
        vec2 d = (roomUv - lp.xy) * vec2(1.777, 1.0);
        float dist = length(d);
        float r = max(0.015, lp.z);
        float core = exp(-pow(dist / (r * 0.40), 2.0));
        float halo = exp(-pow(dist / (r * 1.20), 2.0));
        float localLum = smoothstep(0.15, 0.95, dot(col, vec3(0.3, 0.59, 0.11)));
        float bloomAmt = (core * 0.40 + halo * 0.20) * intensity * flicker * (0.50 + 0.50 * localLum);
        col += uLightColors[i] * bloomAmt * 0.50;
      }
    }

    if (uProjBeamStrength > 0.01) {
      vec2 pAxis = uProjTarget - uProjOrigin;
      float pLen = max(0.05, length(pAxis));
      vec2 pDir = pAxis / pLen;
      vec2 pVec = roomUv - uProjOrigin;
      float pAlong = dot(pVec, pDir);
      float pFrac = pAlong / pLen;
      float pAcross = abs(dot(pVec, vec2(-pDir.y, pDir.x)));
      if (pFrac > 0.0 && pFrac < 1.05) {
        float cone = 0.012 + pFrac * uProjBeamSpread;
        float coneMask = smoothstep(cone, cone * 0.22, pAcross) * smoothstep(0.0, 0.035, pFrac) * (1.0 - smoothstep(0.70, 1.05, pFrac));
        float gateFlicker = 0.87 + 0.13 * sin(uTime * 36.0) * sin(uTime * 19.0) * (1.0 - uReducedMotion);
        float dustStreak = 0.70 + 0.30 * noise(vec2(pAcross * 46.0, pFrac * 16.0 - uTime * 0.65));
        col += vec3(1.0, 0.89, 0.66) * coneMask * gateFlicker * dustStreak * uProjBeamStrength * 0.44;
      }
    }

    vec3 graded = mix(col, acesFilm(col * 1.08), 0.32);
    gl_FragColor = vec4(graded, 1.0);
  }
`;

const POST_FRAG = `
  precision highp float;
  varying vec2 vUv;

  uniform sampler2D uSceneTex;
  uniform vec2 uResolution;
  uniform float uTime;
  uniform float uDofStrength;
  uniform vec4 uFocusEllipse;
  uniform float uReducedMotion;
  uniform float uNightMix;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
    vec3 sharpCol = texture2D(uSceneTex, uv).rgb;
    vec3 finalCol = sharpCol;

    if (uDofStrength > 0.015) {
      vec2 rel = (vUv - uFocusEllipse.xy) / max(vec2(0.02), uFocusEllipse.zw);
      float ellDist = length(rel);
      float coc = smoothstep(0.82, 1.75, ellDist) * uDofStrength;

      if (coc > 0.01) {
        vec2 texel = 1.0 / uResolution;
        float maxRadius = mix(7.5, 13.5, clamp(uResolution.x / 1440.0, 0.45, 1.25)) * coc;
        vec3 acc = sharpCol;
        float wSum = 1.0;

        const float GOLDEN_ANGLE = 2.39996323;
        for (int i = 1; i <= 16; i++) {
          float fi = float(i);
          float r = sqrt(fi / 16.0) * maxRadius;
          float theta = fi * GOLDEN_ANGLE;
          vec2 off = vec2(cos(theta), sin(theta)) * r * texel;
          vec3 s = texture2D(uSceneTex, clamp(uv + off, vec2(0.002), vec2(0.998))).rgb;
          float lum = dot(s, vec3(0.299, 0.587, 0.114));
          float w = 1.0 + smoothstep(0.68, 1.0, lum) * 1.45;
          acc += s * w;
          wSum += w;
        }
        vec3 bokehCol = acc / wSum;
        finalCol = mix(sharpCol, bokehCol, smoothstep(0.01, 0.25, coc));
      }
    }

    float grainSeed = floor(uTime * 24.0) * (1.0 - uReducedMotion);
    float g = hash12(gl_FragCoord.xy + vec2(grainSeed * 17.3, grainSeed * 31.7)) - 0.5;
    float luma = dot(finalCol, vec3(0.299, 0.587, 0.114));
    float grainAmt = mix(0.024, 0.010, luma) * (1.0 + uNightMix * 0.35);
    finalCol += vec3(g * grainAmt);

    vec2 vPos = (vUv - 0.5) * vec2(1.18, 1.08);
    float vig = 1.0 - smoothstep(0.42, 1.08, dot(vPos, vPos)) * mix(0.24, 0.36, uNightMix);
    finalCol *= vig;

    gl_FragColor = vec4(clamp(finalCol, 0.0, 1.0), 1.0);
  }
`;

const DUST_VERT = `
  precision highp float;
  attribute vec4 aSeed;
  uniform vec2 uCamCenter;
  uniform vec2 uVisSpan;
  uniform float uTime;
  uniform float uReducedMotion;
  uniform vec2 uWindowOrigin;
  uniform vec2 uGodRayDir;
  uniform float uGodRayStrength;
  uniform float uDpr;
  varying float vAlpha;

  void main() {
    float t = uTime * (1.0 - uReducedMotion * 0.85);
    vec2 pos = aSeed.xy;
    pos.x = fract(pos.x + t * (0.004 + aSeed.z * 0.005) + sin(t * 0.35 + aSeed.z * 6.283) * 0.012);
    pos.y = fract(pos.y + sin(t * 0.28 + aSeed.x * 11.0) * 0.018 + t * 0.0015);

    vec2 screenUv = (pos - uCamCenter) / uVisSpan + 0.5;
    vec2 ndc = vec2(screenUv.x * 2.0 - 1.0, 1.0 - screenUv.y * 2.0);
    gl_Position = vec4(ndc, 0.0, 1.0);
    gl_PointSize = (1.6 + aSeed.w * 2.8) * uDpr;

    vec2 fromWin = pos - uWindowOrigin;
    vec2 rayDir = normalize(uGodRayDir);
    float along = dot(fromWin, rayDir);
    float across = abs(dot(fromWin, vec2(-rayDir.y, rayDir.x)));
    float inSun = smoothstep(0.28, 0.02, across) * smoothstep(-0.02, 0.14, along) * exp(-max(0.0, along) * 1.1);
    float twinkle = 0.55 + 0.45 * sin(t * (1.2 + aSeed.z * 1.8) + aSeed.x * 25.0);
    vAlpha = (0.10 + inSun * 0.62 * (0.4 + uGodRayStrength)) * twinkle;
  }
`;

const DUST_FRAG = `
  precision highp float;
  uniform vec3 uDustColor;
  varying float vAlpha;
  void main() {
    vec2 d = gl_PointCoord - 0.5;
    float r = length(d);
    if (r > 0.5) discard;
    float soft = smoothstep(0.5, 0.05, r);
    gl_FragColor = vec4(uDustColor, soft * vAlpha);
  }
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader {
  const s = gl.createShader(type);
  if (!s) throw new Error('Shader creation failed');
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    throw new Error(`Shader compile failed: ${log}`);
  }
  return s;
}

function createProgram(gl: WebGLRenderingContext, vsSrc: string, fsSrc: string): WebGLProgram {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  const prog = gl.createProgram();
  if (!prog) throw new Error('Program creation failed');
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(prog);
    throw new Error(`Program link failed: ${log}`);
  }
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  return prog;
}

interface RoomUniforms {
  aPos: number;
  uTexDay: WebGLUniformLocation | null;
  uTexNight: WebGLUniformLocation | null;
  uHasNight: WebGLUniformLocation | null;
  uCamCenter: WebGLUniformLocation | null;
  uVisSpan: WebGLUniformLocation | null;
  uTime: WebGLUniformLocation | null;
  uNightMix: WebGLUniformLocation | null;
  uDuskMix: WebGLUniformLocation | null;
  uWindowOrigin: WebGLUniformLocation | null;
  uGodRayDir: WebGLUniformLocation | null;
  uGodRayStrength: WebGLUniformLocation | null;
  uShaftStart: WebGLUniformLocation | null;
  uShaftEnd: WebGLUniformLocation | null;
  uLightPosRad: WebGLUniformLocation | null;
  uLightColors: WebGLUniformLocation | null;
  uProjOrigin: WebGLUniformLocation | null;
  uProjTarget: WebGLUniformLocation | null;
  uProjBeamSpread: WebGLUniformLocation | null;
  uProjBeamStrength: WebGLUniformLocation | null;
  uReducedMotion: WebGLUniformLocation | null;
}

interface PostUniforms {
  aPos: number;
  uSceneTex: WebGLUniformLocation | null;
  uResolution: WebGLUniformLocation | null;
  uTime: WebGLUniformLocation | null;
  uDofStrength: WebGLUniformLocation | null;
  uFocusEllipse: WebGLUniformLocation | null;
  uReducedMotion: WebGLUniformLocation | null;
  uNightMix: WebGLUniformLocation | null;
}

interface DustUniforms {
  aSeed: number;
  uCamCenter: WebGLUniformLocation | null;
  uVisSpan: WebGLUniformLocation | null;
  uTime: WebGLUniformLocation | null;
  uReducedMotion: WebGLUniformLocation | null;
  uWindowOrigin: WebGLUniformLocation | null;
  uGodRayDir: WebGLUniformLocation | null;
  uGodRayStrength: WebGLUniformLocation | null;
  uDpr: WebGLUniformLocation | null;
  uDustColor: WebGLUniformLocation | null;
}

export class AtelierWebGLRenderer {
  canvas: HTMLCanvasElement;
  config: AtelierConfig;
  backend: 'webgl' | 'canvas2d' | 'none' = 'none';
  gl: WebGLRenderingContext | null = null;
  ctx2d: CanvasRenderingContext2D | null = null;
  dpr: number;

  imgDay: HTMLImageElement | null = null;
  imgNight: HTMLImageElement | null = null;
  texDay: WebGLTexture | null = null;
  texNight: WebGLTexture | null = null;
  hasNight = false;

  mood: AtelierMood;
  nightMix: number;
  duskMix: number;
  targetNightMix: number;
  targetDuskMix: number;

  dofEnabled: boolean;
  projectorBeamActive = false;
  projectorBeamLevel = 0.08;
  reducedMotion = false;
  time = 0;

  dustCount = 140;
  dustSeeds: Float32Array;

  private roomProg: WebGLProgram | null = null;
  private postProg: WebGLProgram | null = null;
  private dustProg: WebGLProgram | null = null;
  private quadVbo: WebGLBuffer | null = null;
  private dustVbo: WebGLBuffer | null = null;
  private fbo: WebGLFramebuffer | null = null;
  private fboTex: WebGLTexture | null = null;
  private fboW = 0;
  private fboH = 0;
  private roomU: RoomUniforms | null = null;
  private postU: PostUniforms | null = null;
  private dustU: DustUniforms | null = null;
  private _lightPosRadBuf = new Float32Array(16);
  private _lightColBuf = new Float32Array(12);

  constructor(canvas: HTMLCanvasElement, config: AtelierConfig) {
    this.canvas = canvas;
    this.config = config;
    this.dpr = getFinEdition().pixelRatio();

    this.mood = config.scene.defaultMood || 'day';
    this.nightMix = this.mood === 'night' ? 1 : this.mood === 'dusk' ? 0.42 : 0;
    this.duskMix = this.mood === 'dusk' ? 1 : 0;
    this.targetNightMix = this.nightMix;
    this.targetDuskMix = this.duskMix;
    this.dofEnabled = config.scene.defaultDofEnabled !== false;

    this.dustSeeds = new Float32Array(this.dustCount * 4);
    for (let i = 0; i < this.dustCount; i++) {
      this.dustSeeds[i * 4 + 0] = Math.random();
      this.dustSeeds[i * 4 + 1] = Math.random();
      this.dustSeeds[i * 4 + 2] = Math.random();
      this.dustSeeds[i * 4 + 3] = Math.random();
    }

    this._initBackend();
  }

  private _initBackend(): void {
    const force2d = /[?&]fallback2d=1/.test(window.location.search);
    if (!force2d) {
      try {
        const gl =
          (this.canvas.getContext('webgl', {
            alpha: false,
            antialias: false,
            depth: false,
            stencil: false,
            powerPreference: 'high-performance',
            preserveDrawingBuffer: false,
          }) as WebGLRenderingContext | null) ||
          (this.canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);

        if (gl) {
          this.gl = gl;
          this._initWebGLResources(gl);
          this.backend = 'webgl';
          this.canvas.addEventListener(
            'webglcontextlost',
            (ev) => {
              ev.preventDefault();
              this.gl = null;
              this.backend = 'canvas2d';
              // Note: cannot get 2d context on a canvas that already had webgl; keep safe no-op
            },
            false
          );
          return;
        }
      } catch {
        this.gl = null;
      }
    }
    this.ctx2d = this.canvas.getContext('2d');
    this.backend = 'canvas2d';
  }

  private _initWebGLResources(gl: WebGLRenderingContext): void {
    this.roomProg = createProgram(gl, QUAD_VERT, ROOM_FRAG);
    this.postProg = createProgram(gl, QUAD_VERT, POST_FRAG);
    this.dustProg = createProgram(gl, DUST_VERT, DUST_FRAG);

    this.quadVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVbo);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    this.dustVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.dustVbo);
    gl.bufferData(gl.ARRAY_BUFFER, this.dustSeeds, gl.STATIC_DRAW);

    this.texDay = this._createSolidTexture(gl, [232, 222, 206, 255]);
    this.texNight = this._createSolidTexture(gl, [28, 32, 46, 255]);

    this.fbo = gl.createFramebuffer();
    this.fboTex = gl.createTexture();
    this.fboW = 0;
    this.fboH = 0;

    const uRoom = (n: string) => gl.getUniformLocation(this.roomProg!, n);
    this.roomU = {
      aPos: gl.getAttribLocation(this.roomProg, 'aPos'),
      uTexDay: uRoom('uTexDay'),
      uTexNight: uRoom('uTexNight'),
      uHasNight: uRoom('uHasNight'),
      uCamCenter: uRoom('uCamCenter'),
      uVisSpan: uRoom('uVisSpan'),
      uTime: uRoom('uTime'),
      uNightMix: uRoom('uNightMix'),
      uDuskMix: uRoom('uDuskMix'),
      uWindowOrigin: uRoom('uWindowOrigin'),
      uGodRayDir: uRoom('uGodRayDir'),
      uGodRayStrength: uRoom('uGodRayStrength'),
      uShaftStart: uRoom('uShaftStart'),
      uShaftEnd: uRoom('uShaftEnd'),
      uLightPosRad: uRoom('uLightPosRad[0]'),
      uLightColors: uRoom('uLightColors[0]'),
      uProjOrigin: uRoom('uProjOrigin'),
      uProjTarget: uRoom('uProjTarget'),
      uProjBeamSpread: uRoom('uProjBeamSpread'),
      uProjBeamStrength: uRoom('uProjBeamStrength'),
      uReducedMotion: uRoom('uReducedMotion'),
    };

    const uPost = (n: string) => gl.getUniformLocation(this.postProg!, n);
    this.postU = {
      aPos: gl.getAttribLocation(this.postProg, 'aPos'),
      uSceneTex: uPost('uSceneTex'),
      uResolution: uPost('uResolution'),
      uTime: uPost('uTime'),
      uDofStrength: uPost('uDofStrength'),
      uFocusEllipse: uPost('uFocusEllipse'),
      uReducedMotion: uPost('uReducedMotion'),
      uNightMix: uPost('uNightMix'),
    };

    const uDust = (n: string) => gl.getUniformLocation(this.dustProg!, n);
    this.dustU = {
      aSeed: gl.getAttribLocation(this.dustProg, 'aSeed'),
      uCamCenter: uDust('uCamCenter'),
      uVisSpan: uDust('uVisSpan'),
      uTime: uDust('uTime'),
      uReducedMotion: uDust('uReducedMotion'),
      uWindowOrigin: uDust('uWindowOrigin'),
      uGodRayDir: uDust('uGodRayDir'),
      uGodRayStrength: uDust('uGodRayStrength'),
      uDpr: uDust('uDpr'),
      uDustColor: uDust('uDustColor'),
    };
  }

  private _createSolidTexture(gl: WebGLRenderingContext, rgba: [number, number, number, number]): WebGLTexture | null {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(rgba));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  }

  uploadRoomImage(kind: 'day' | 'night', img: HTMLImageElement): void {
    if (kind === 'day') {
      this.imgDay = img;
    } else {
      this.imgNight = img;
      this.hasNight = true;
    }
    if (this.backend !== 'webgl' || !this.gl) return;
    const gl = this.gl;
    const tex = kind === 'day' ? this.texDay : this.texNight;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  resize(vw: number, vh: number): void {
    this.dpr = getFinEdition().pixelRatio();
    const pw = Math.max(2, Math.floor(vw * this.dpr));
    const ph = Math.max(2, Math.floor(vh * this.dpr));
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = pw;
      this.canvas.height = ph;
    }
    if (this.backend === 'webgl' && this.gl) {
      this._ensureFboSize(pw, ph);
    }
  }

  private _ensureFboSize(w: number, h: number): void {
    if (this.fboW === w && this.fboH === h) return;
    const gl = this.gl!;
    this.fboW = w;
    this.fboH = h;
    gl.bindTexture(gl.TEXTURE_2D, this.fboTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.fboTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  setMood(mood: AtelierMood): void {
    this.mood = mood;
    if (mood === 'day') {
      this.targetNightMix = 0.0;
      this.targetDuskMix = 0.0;
    } else if (mood === 'dusk') {
      this.targetNightMix = 0.42;
      this.targetDuskMix = 1.0;
    } else {
      this.targetNightMix = 1.0;
      this.targetDuskMix = 0.0;
    }
  }

  setDofEnabled(enabled: boolean): void {
    this.dofEnabled = Boolean(enabled);
  }

  setProjectorBeamActive(active: boolean): void {
    this.projectorBeamActive = Boolean(active);
  }

  setReducedMotion(flag: boolean): void {
    this.reducedMotion = Boolean(flag);
  }

  private _evalMoodWeights(): { wDay: number; wDusk: number; wNight: number } {
    const wDusk = clamp(this.duskMix, 0, 1);
    const rem = 1 - wDusk;
    const wNight = clamp(this.nightMix, 0, 1) * rem;
    const wDay = Math.max(0, 1 - wDusk - wNight);
    return { wDay, wDusk, wNight };
  }

  render(dt: number, camera: AtelierCameraSystem): void {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    this.time += safeDt;

    const smooth = this.reducedMotion ? 1 : 1 - Math.exp(-safeDt * 4.5);
    this.nightMix = lerp(this.nightMix, this.targetNightMix, smooth);
    this.duskMix = lerp(this.duskMix, this.targetDuskMix, smooth);

    const beamGoal = this.projectorBeamActive ? 1.0 : this.mood === 'night' ? 0.24 : 0.06;
    this.projectorBeamLevel = lerp(this.projectorBeamLevel, beamGoal, smooth);

    if (this.backend === 'webgl' && this.gl) {
      this._renderWebGL(camera);
    } else if (this.ctx2d) {
      this._renderCanvas2D(camera);
    }
  }

  private _renderWebGL(camera: AtelierCameraSystem): void {
    const gl = this.gl!;
    const roomU = this.roomU!;
    const postU = this.postU!;
    const dustU = this.dustU!;
    const w = this.canvas.width;
    const h = this.canvas.height;
    this._ensureFboSize(w, h);

    const { wDay, wDusk, wNight } = this._evalMoodWeights();
    const lcfg = this.config.lighting;
    const godRayStrength =
      lcfg.godRayIntensity.day * wDay +
      lcfg.godRayIntensity.dusk * wDusk +
      lcfg.godRayIntensity.night * wNight;

    const anchors = lcfg.anchors || [];
    for (let i = 0; i < 4; i++) {
      const a = anchors[i];
      if (a) {
        const inten = a.intensity.day * wDay + a.intensity.dusk * wDusk + a.intensity.night * wNight;
        const extraProj = a.id === 'projectorLens' && this.projectorBeamActive ? 0.55 : 0;
        this._lightPosRadBuf[i * 4 + 0] = a.x;
        this._lightPosRadBuf[i * 4 + 1] = a.y;
        this._lightPosRadBuf[i * 4 + 2] = a.radius;
        this._lightPosRadBuf[i * 4 + 3] = inten + extraProj;
        this._lightColBuf[i * 3 + 0] = a.color[0];
        this._lightColBuf[i * 3 + 1] = a.color[1];
        this._lightColBuf[i * 3 + 2] = a.color[2];
      } else {
        this._lightPosRadBuf[i * 4 + 3] = 0;
      }
    }

    // PASS 1: Scene + Lighting to FBO
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.viewport(0, 0, w, h);
    gl.disable(gl.BLEND);
    gl.useProgram(this.roomProg);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVbo);
    gl.enableVertexAttribArray(roomU.aPos);
    gl.vertexAttribPointer(roomU.aPos, 2, gl.FLOAT, false, 0, 0);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texDay);
    gl.uniform1i(roomU.uTexDay, 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.texNight);
    gl.uniform1i(roomU.uTexNight, 1);

    gl.uniform1f(roomU.uHasNight, this.hasNight ? 1.0 : 0.0);
    gl.uniform2f(roomU.uCamCenter, camera.centerX, camera.centerY);
    gl.uniform2f(roomU.uVisSpan, camera.visSpanW, camera.visSpanH);
    gl.uniform1f(roomU.uTime, this.time);
    gl.uniform1f(roomU.uNightMix, this.nightMix);
    gl.uniform1f(roomU.uDuskMix, this.duskMix);
    gl.uniform2f(roomU.uWindowOrigin, lcfg.windowOrigin.x, lcfg.windowOrigin.y);
    gl.uniform2f(roomU.uGodRayDir, lcfg.godRayDir.x, lcfg.godRayDir.y);
    gl.uniform1f(roomU.uGodRayStrength, godRayStrength);
    const ss = lcfg.windowShaftStart;
    const se = lcfg.windowShaftEnd;
    gl.uniform4f(roomU.uShaftStart, ss[0].x, ss[0].y, ss[1].x, ss[1].y);
    gl.uniform4f(roomU.uShaftEnd, se[0].x, se[0].y, se[1].x, se[1].y);
    gl.uniform4fv(roomU.uLightPosRad, this._lightPosRadBuf);
    gl.uniform3fv(roomU.uLightColors, this._lightColBuf);
    gl.uniform2f(roomU.uProjOrigin, lcfg.projectorBeam.origin.x, lcfg.projectorBeam.origin.y);
    gl.uniform2f(roomU.uProjTarget, lcfg.projectorBeam.target.x, lcfg.projectorBeam.target.y);
    gl.uniform1f(roomU.uProjBeamSpread, lcfg.projectorBeam.spread || 0.2);
    gl.uniform1f(roomU.uProjBeamStrength, this.projectorBeamLevel);
    gl.uniform1f(roomU.uReducedMotion, this.reducedMotion ? 1.0 : 0.0);

    gl.drawArrays(gl.TRIANGLES, 0, 6);

    // PASS 2: Rack-Focus Bokeh DoF + 35mm Grain + Vignette
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.useProgram(this.postProg);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVbo);
    gl.enableVertexAttribArray(postU.aPos);
    gl.vertexAttribPointer(postU.aPos, 2, gl.FLOAT, false, 0, 0);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.fboTex);
    gl.uniform1i(postU.uSceneTex, 0);
    gl.uniform2f(postU.uResolution, w, h);
    gl.uniform1f(postU.uTime, this.time);

    const effDof = this.dofEnabled ? camera.dofStrength : 0.0;
    const ell = camera.getFocusScreenEllipse();
    gl.uniform1f(postU.uDofStrength, effDof);
    gl.uniform4f(postU.uFocusEllipse, ell.cx, ell.cy, ell.rx, ell.ry);
    gl.uniform1f(postU.uReducedMotion, this.reducedMotion ? 1.0 : 0.0);
    gl.uniform1f(postU.uNightMix, this.nightMix);

    gl.drawArrays(gl.TRIANGLES, 0, 6);

    // PASS 3: Atmospheric Dust Motes
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.useProgram(this.dustProg);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.dustVbo);
    gl.enableVertexAttribArray(dustU.aSeed);
    gl.vertexAttribPointer(dustU.aSeed, 4, gl.FLOAT, false, 0, 0);

    gl.uniform2f(dustU.uCamCenter, camera.centerX, camera.centerY);
    gl.uniform2f(dustU.uVisSpan, camera.visSpanW, camera.visSpanH);
    gl.uniform1f(dustU.uTime, this.time);
    gl.uniform1f(dustU.uReducedMotion, this.reducedMotion ? 1.0 : 0.0);
    gl.uniform2f(dustU.uWindowOrigin, lcfg.windowOrigin.x, lcfg.windowOrigin.y);
    gl.uniform2f(dustU.uGodRayDir, lcfg.godRayDir.x, lcfg.godRayDir.y);
    gl.uniform1f(dustU.uGodRayStrength, godRayStrength);
    gl.uniform1f(dustU.uDpr, this.dpr);

    const dcR = lerp(1.0, 0.78, this.nightMix);
    const dcG = lerp(0.92, 0.84, this.nightMix);
    const dcB = lerp(0.76, 1.0, this.nightMix);
    gl.uniform3f(dustU.uDustColor, dcR, dcG, dcB);

    gl.drawArrays(gl.POINTS, 0, this.dustCount);
    gl.disable(gl.BLEND);
  }

  private _renderCanvas2D(camera: AtelierCameraSystem): void {
    const ctx = this.ctx2d!;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.save();
    ctx.clearRect(0, 0, w, h);

    const sx = (camera.centerX - camera.visSpanW * 0.5) * this.config.scene.naturalWidth;
    const sy = (camera.centerY - camera.visSpanH * 0.5) * this.config.scene.naturalHeight;
    const sw = camera.visSpanW * this.config.scene.naturalWidth;
    const sh = camera.visSpanH * this.config.scene.naturalHeight;

    if (this.imgDay) {
      ctx.globalAlpha = 1;
      ctx.drawImage(this.imgDay, sx, sy, sw, sh, 0, 0, w, h);
    }
    if (this.imgNight && this.nightMix > 0.01) {
      ctx.globalAlpha = clamp(this.nightMix, 0, 1);
      ctx.drawImage(this.imgNight, sx, sy, sw, sh, 0, 0, w, h);
    }
    ctx.globalAlpha = 1;

    if (this.duskMix > 0.01) {
      ctx.fillStyle = `rgba(218, 128, 52, ${(0.16 * this.duskMix).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }

    const { wDay, wDusk, wNight } = this._evalMoodWeights();
    ctx.globalCompositeOperation = 'screen';
    for (const a of this.config.lighting.anchors || []) {
      const inten = a.intensity.day * wDay + a.intensity.dusk * wDusk + a.intensity.night * wNight;
      if (inten < 0.05) continue;
      const pos = camera.worldToScreen(a.x, a.y);
      const rad = a.radius * w * 0.75;
      const grad = ctx.createRadialGradient(
        pos.x * this.dpr,
        pos.y * this.dpr,
        2,
        pos.x * this.dpr,
        pos.y * this.dpr,
        rad
      );
      grad.addColorStop(0, `rgba(255, 212, 138, ${(0.34 * inten).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(255, 198, 110, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    const t = this.time * (this.reducedMotion ? 0.15 : 1.0);
    ctx.fillStyle = this.nightMix > 0.6 ? 'rgba(195,215,255,0.45)' : 'rgba(255,240,205,0.52)';
    for (let i = 0; i < 65; i++) {
      const bx = (this.dustSeeds[i * 4] + t * 0.005) % 1;
      const by = (this.dustSeeds[i * 4 + 1] + Math.sin(t * 0.4 + i) * 0.015 + 1) % 1;
      const p = camera.worldToScreen(bx, by);
      ctx.beginPath();
      ctx.arc(
        p.x * this.dpr,
        p.y * this.dpr,
        (1.2 + this.dustSeeds[i * 4 + 3] * 1.6) * this.dpr,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.restore();
  }
}
