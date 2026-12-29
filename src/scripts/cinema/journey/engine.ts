/**
 * ACT 05: Mountain Cinema Long-Take Engine (`KimetsuCinemaEngineV2`)
 * - Arc-length Centripetal Catmull-Rom spline along the natural flagstone mountain trail
 * - Optical Rack-Focus Bokeh (bokehBlurPx: 1.65) built lazily on panorama load
 * - Lazy loading of `assets/journey/{panorama,runner,sense}.webp` on chapter approach
 * - Continuous scroll, touch swipe, keyboard, Boar Rush & Spatial Awareness VFX
 * - QA-01: compact English/Chinese mobile toolbar labels (<=480px) for 0px overflow
 * - Offscreen rAF hibernation (0 frames when chapter inactive & offscreen)
 */

import {
  JOURNEY_CONFIG,
  JOURNEY_STORY_DATA,
  type BilingualText,
  type BridgeConfig,
  type LandmarkConfig,
  type Point2D,
  type TrailControlPoint,
  type WaterZoneConfig,
} from '../../../data/journey';
import { ASSET_MANIFEST, type SiteLang } from '../../../data/site';
import { assetUrl } from '../../../lib/assets';
import { getFinEdition, onReducedMotionChange, prefersReducedMotion } from '../runtime';
import { getSiteLang } from '../store';
import { CreditsFinaleV2, type CreditsDomRefs } from './credits';

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / Math.max(1e-6, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

interface SplinePoint {
  index: number;
  x: number;
  y: number;
  elevation: number;
  bridge: string | null;
  landmarkId: string | null;
}

interface SplineLutEntry {
  u: number;
  s: number;
  x: number;
  y: number;
  elevation: number;
  bridge: string | null;
  segIdx: number;
}

interface SplineSample {
  x: number;
  y: number;
  dx: number;
  dy: number;
  angle: number;
  elevation: number;
  bridge: string | null;
  distPx: number;
}

class SplineTrail {
  points: SplinePoint[];
  samplesPerSegment: number;
  lut: SplineLutEntry[] = [];
  pointProgress: number[] = [];
  totalLength = 1;

  constructor(controlPoints: TrailControlPoint[], samplesPerSegment = 36) {
    this.points = (controlPoints || []).map((pt, idx) => ({
      index: idx,
      x: Number(pt.x),
      y: Number(pt.y),
      elevation: Number(pt.elevation || 0),
      bridge: pt.bridge || null,
      landmarkId: pt.landmarkId || null,
    }));
    this.samplesPerSegment = samplesPerSegment;
    this._buildLut();
  }

  private _evalCentripetal(
    p0: { x: number; y: number; elevation: number },
    p1: { x: number; y: number; elevation: number },
    p2: { x: number; y: number; elevation: number },
    p3: { x: number; y: number; elevation: number },
    frac: number
  ): { x: number; y: number; elevation: number } {
    const knot = (
      tPrev: number,
      a: { x: number; y: number },
      b: { x: number; y: number }
    ) => {
      const d = Math.hypot(b.x - a.x, b.y - a.y);
      return tPrev + Math.pow(Math.max(1e-4, d), 0.5);
    };
    const t0 = 0;
    const t1 = knot(t0, p0, p1);
    const t2 = knot(t1, p1, p2);
    const t3 = knot(t2, p2, p3);
    const t = t1 + (t2 - t1) * frac;

    const lerpPt = (
      a: { x: number; y: number; elevation: number },
      b: { x: number; y: number; elevation: number },
      ta: number,
      tb: number
    ) => {
      const denom = Math.max(1e-6, tb - ta);
      const w1 = (tb - t) / denom;
      const w2 = (t - ta) / denom;
      return {
        x: a.x * w1 + b.x * w2,
        y: a.y * w1 + b.y * w2,
        elevation: a.elevation * w1 + b.elevation * w2,
      };
    };

    const A1 = lerpPt(p0, p1, t0, t1);
    const A2 = lerpPt(p1, p2, t1, t2);
    const A3 = lerpPt(p2, p3, t2, t3);
    const B1 = lerpPt(A1, A2, t0, t2);
    const B2 = lerpPt(A2, A3, t1, t3);
    const C = lerpPt(B1, B2, t1, t2);
    return { x: C.x, y: C.y, elevation: Math.max(0, C.elevation) };
  }

  private _buildLut(): void {
    const pts = this.points;
    const n = pts.length;
    if (n === 0) return;
    if (n === 1) {
      this.lut = [
        {
          u: 0,
          s: 0,
          x: pts[0].x,
          y: pts[0].y,
          elevation: pts[0].elevation,
          bridge: pts[0].bridge,
          segIdx: 0,
        },
      ];
      this.pointProgress = [0];
      return;
    }

    const ghostStart = {
      x: 2 * pts[0].x - pts[1].x,
      y: 2 * pts[0].y - pts[1].y,
      elevation: pts[0].elevation,
    };
    const ghostEnd = {
      x: 2 * pts[n - 1].x - pts[n - 2].x,
      y: 2 * pts[n - 1].y - pts[n - 2].y,
      elevation: pts[n - 1].elevation,
    };

    const raw: SplineLutEntry[] = [];
    const pointDist = new Array<number>(n).fill(0);
    let accumDist = 0;

    for (let i = 0; i < n - 1; i++) {
      const p0 = i === 0 ? ghostStart : pts[i - 1];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = i + 2 < n ? pts[i + 2] : ghostEnd;
      const segBridge = p1.bridge && p2.bridge && p1.bridge === p2.bridge ? p1.bridge : null;

      pointDist[i] = accumDist;

      for (let k = 0; k < this.samplesPerSegment; k++) {
        const frac = k / this.samplesPerSegment;
        const pos = this._evalCentripetal(p0, p1, p2, p3, frac);
        if (raw.length > 0) {
          const prev = raw[raw.length - 1];
          accumDist += Math.hypot(pos.x - prev.x, pos.y - prev.y);
        }
        raw.push({
          s: accumDist,
          u: 0,
          x: pos.x,
          y: pos.y,
          elevation: pos.elevation,
          bridge: segBridge,
          segIdx: i,
        });
      }
    }

    const last = pts[n - 1];
    if (raw.length > 0) {
      const prev = raw[raw.length - 1];
      accumDist += Math.hypot(last.x - prev.x, last.y - prev.y);
    }
    pointDist[n - 1] = accumDist;
    raw.push({
      s: accumDist,
      u: 1,
      x: last.x,
      y: last.y,
      elevation: last.elevation,
      bridge: last.bridge,
      segIdx: n - 2,
    });

    this.totalLength = Math.max(1, accumDist);
    for (const item of raw) {
      item.u = item.s / this.totalLength;
    }
    this.lut = raw;
    this.pointProgress = pointDist.map((d) => d / this.totalLength);
  }

  getProgressForPointIndex(idx: number): number {
    if (!this.pointProgress.length) return 0;
    const clamped = Math.max(0, Math.min(this.pointProgress.length - 1, idx));
    return this.pointProgress[clamped];
  }

  sample(progress: number): SplineSample {
    const lut = this.lut;
    const len = lut.length;
    if (len === 0) {
      return { x: 0, y: 0, dx: 1, dy: 0, angle: 0, elevation: 0, bridge: null, distPx: 0 };
    }
    const u = Math.max(0, Math.min(1, progress));
    if (u <= 0) {
      const a = lut[0];
      const b = lut[Math.min(1, len - 1)];
      const mag = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      return {
        x: a.x,
        y: a.y,
        dx: (b.x - a.x) / mag,
        dy: (b.y - a.y) / mag,
        angle: Math.atan2(b.y - a.y, b.x - a.x),
        elevation: a.elevation,
        bridge: a.bridge,
        distPx: 0,
      };
    }
    if (u >= 1) {
      const a = lut[Math.max(0, len - 2)];
      const b = lut[len - 1];
      const mag = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      return {
        x: b.x,
        y: b.y,
        dx: (b.x - a.x) / mag,
        dy: (b.y - a.y) / mag,
        angle: Math.atan2(b.y - a.y, b.x - a.x),
        elevation: b.elevation,
        bridge: b.bridge,
        distPx: this.totalLength,
      };
    }

    let lo = 0;
    let hi = len - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (lut[mid].u <= u) lo = mid;
      else hi = mid;
    }

    const a = lut[lo];
    const b = lut[hi];
    const span = Math.max(1e-7, b.u - a.u);
    const f = (u - a.u) / span;
    const x = a.x + (b.x - a.x) * f;
    const y = a.y + (b.y - a.y) * f;
    const elevation = a.elevation + (b.elevation - a.elevation) * f;

    const prevPt = lut[Math.max(0, lo - 2)];
    const nextPt = lut[Math.min(len - 1, hi + 2)];
    const tdx = nextPt.x - prevPt.x;
    const tdy = nextPt.y - prevPt.y;
    const mag = Math.hypot(tdx, tdy) || 1;

    return {
      x,
      y,
      dx: tdx / mag,
      dy: tdy / mag,
      angle: Math.atan2(tdy, tdx),
      elevation,
      bridge: a.bridge || b.bridge,
      distPx: u * this.totalLength,
    };
  }
}

interface AmbientParticle {
  kind: 'wisteria' | 'maple' | 'ember' | 'firefly';
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  phase: number;
  color: string;
  alpha: number;
}

interface WaterfallDrop {
  rect: { x: number; y: number; w: number; h: number };
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
}

interface SteamWisp {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  x: number;
  y: number;
  vy: number;
  vx: number;
  r: number;
  life: number;
}

interface KoiFish {
  zone: WaterZoneConfig;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  x: number;
  y: number;
  angle: number;
  speed: number;
  turnPhase: number;
  color: string;
  size: number;
}

interface CinemaParticle {
  nx: number;
  ny: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  phase: number;
  kind: 'ember' | 'wisteria';
}

interface DustPuff {
  kind: 'dust' | 'spark' | 'kicked-maple' | 'kicked-petal';
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  rot?: number;
  vRot?: number;
  age: number;
  duration: number;
  color: string;
}

interface SnoutSteam {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  age: number;
  duration: number;
  curl: number;
}

interface BladeRibbonPoint {
  x: number;
  y: number;
  facing: number;
  age: number;
  maxAge: number;
  jag: number;
  width: number;
}

interface BladeRibbon {
  points: BladeRibbonPoint[];
  active: boolean;
}

interface SlashSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  age: number;
  duration: number;
  color: string;
}

interface LocalShockRing {
  x: number;
  y: number;
  color: string;
  age: number;
  duration: number;
  maxRx: number;
  maxRy: number;
}

interface CamRenderState {
  offsetX: number;
  offsetY: number;
  shakeX: number;
  shakeY: number;
  scale: number;
  progressU: number;
}

interface BoardRenderExtra {
  rackFocusEnabled: boolean;
  focusEllipse: { fx: number; fy: number; rx: number; ry: number };
}

class CinemaVFX {
  boardCanvas: HTMLCanvasElement;
  boardCtx: CanvasRenderingContext2D | null;
  cinemaCanvas: HTMLCanvasElement;
  cinemaCtx: CanvasRenderingContext2D | null;
  config: typeof JOURNEY_CONFIG;
  reducedMotion: boolean;
  dpr: number;
  viewW: number;
  viewH: number;

  particles: AmbientParticle[] = [];
  waterfallDrops: WaterfallDrop[] = [];
  steamWisps: SteamWisp[] = [];
  koi: KoiFish[] = [];
  cinemaParticles: CinemaParticle[] = [];
  dustPuffs: DustPuff[] = [];
  snoutSteams: SnoutSteam[] = [];
  bladeTrails: BladeRibbon[] = [];
  slashSparks: SlashSpark[] = [];
  shockRings: LocalShockRing[] = [];

  stats = {
    snoutSteamSpawned: 0,
    bladeTrailPoints: 0,
    spatialWavesSpawned: 0,
    bladeFlashesSpawned: 0,
  };

  constructor(
    boardCanvas: HTMLCanvasElement,
    cinemaCanvas: HTMLCanvasElement,
    config: typeof JOURNEY_CONFIG,
    reducedMotion: boolean
  ) {
    this.boardCanvas = boardCanvas;
    this.boardCtx = boardCanvas.getContext('2d', { alpha: true });
    this.cinemaCanvas = cinemaCanvas;
    this.cinemaCtx = cinemaCanvas.getContext('2d', { alpha: true });
    this.config = config;
    this.reducedMotion = reducedMotion;

    this.dpr = getFinEdition().pixelRatio();
    this.viewW = window.innerWidth;
    this.viewH = window.innerHeight;

    this._seedEntities();
    this.resize(this.viewW, this.viewH);
  }

  setReducedMotion(flag: boolean): void {
    this.reducedMotion = flag;
  }

  resize(w: number, h: number): void {
    this.viewW = Math.max(1, Math.floor(w));
    this.viewH = Math.max(1, Math.floor(h));
    this.dpr = getFinEdition().pixelRatio();

    for (const canvas of [this.boardCanvas, this.cinemaCanvas]) {
      canvas.width = Math.floor(this.viewW * this.dpr);
      canvas.height = Math.floor(this.viewH * this.dpr);
      canvas.style.width = `${this.viewW}px`;
      canvas.style.height = `${this.viewH}px`;
    }
  }

  private _rand(min: number, max: number): number {
    return min + Math.random() * (max - min);
  }

  private _seedEntities(): void {
    const W = this.config.panoramaWidth || 4184;
    const H = this.config.panoramaHeight || 1259;

    this.particles = [];
    for (let i = 0; i < 72; i++) {
      const x = this._rand(0, W);
      const y = this._rand(40, H - 40);
      this.particles.push(this._makeAmbientParticle(x, y, x / W));
    }

    this.waterfallDrops = [];
    this.steamWisps = [];
    this.koi = [];

    for (const wz of this.config.waterZones || []) {
      if (wz.hasWaterfall && wz.waterfallRect) {
        const r = wz.waterfallRect;
        for (let i = 0; i < 10; i++) {
          this.waterfallDrops.push({
            rect: r,
            x: r.x + this._rand(r.w * 0.15, r.w * 0.85),
            y: r.y + r.h - this._rand(0, 38),
            vx: this._rand(-12, 12),
            vy: this._rand(-26, -12),
            radius: this._rand(22, 46),
            life: this._rand(0, 1),
          });
        }
      }
      if (wz.hasSteam && wz.points && wz.points.length >= 3) {
        const xs = wz.points.map((p) => p[0]);
        const ys = wz.points.map((p) => p[1]);
        const minX = Math.min(...xs) + 30;
        const maxX = Math.max(...xs) - 30;
        const minY = Math.min(...ys);
        const maxY = Math.max(...ys) - 20;
        for (let s = 0; s < 16; s++) {
          this.steamWisps.push({
            minX,
            maxX,
            minY,
            maxY,
            x: this._rand(minX, maxX),
            y: this._rand(minY - 30, maxY),
            vy: this._rand(-22, -10),
            vx: this._rand(-6, 7),
            r: this._rand(18, 36),
            life: this._rand(0, 1),
          });
        }
      }
      if (wz.hasKoi && wz.points && wz.points.length >= 3) {
        const xs = wz.points.map((p) => p[0]);
        const ys = wz.points.map((p) => p[1]);
        const minX = Math.min(...xs) + 60;
        const maxX = Math.max(...xs) - 60;
        const minY = Math.min(...ys) + 55;
        const maxY = Math.max(...ys) - 45;
        for (let k = 0; k < 3; k++) {
          this.koi.push({
            zone: wz,
            minX,
            maxX,
            minY,
            maxY,
            x: this._rand(minX, maxX),
            y: this._rand(minY, maxY),
            angle: this._rand(0, Math.PI * 2),
            speed: this._rand(16, 28),
            turnPhase: this._rand(0, Math.PI * 2),
            color: k % 2 === 0 ? '#e85b3f' : '#f5e6c8',
            size: this._rand(8, 12),
          });
        }
      }
    }

    this.cinemaParticles = [];
    for (let i = 0; i < 40; i++) {
      const isEmber = i % 3 === 0;
      const side = i % 2 === 0 ? this._rand(0.01, 0.23) : this._rand(0.77, 0.99);
      this.cinemaParticles.push({
        nx: side,
        ny: this._rand(0.08, 0.92),
        vx: isEmber ? this._rand(-0.004, 0.004) : this._rand(-0.007, 0.011),
        vy: isEmber ? this._rand(-0.022, -0.009) : this._rand(0.008, 0.02),
        size: isEmber ? this._rand(2.0, 3.8) : this._rand(4.8, 9.0),
        rot: this._rand(0, Math.PI * 2),
        vRot: this._rand(-1.1, 1.1),
        phase: this._rand(0, Math.PI * 2),
        kind: isEmber ? 'ember' : 'wisteria',
      });
    }
  }

  private _pickBiomeKind(u: number): AmbientParticle['kind'] {
    const r = Math.random();
    if (u < 0.32) return r < 0.78 ? 'wisteria' : 'firefly';
    if (u < 0.68) return r < 0.5 ? 'firefly' : r < 0.82 ? 'wisteria' : 'ember';
    if (r < 0.52) return 'ember';
    if (r < 0.88) return 'maple';
    return 'firefly';
  }

  private _makeAmbientParticle(x: number, y: number, biomeU: number): AmbientParticle {
    const kind = this._pickBiomeKind(biomeU);
    if (kind === 'wisteria') {
      return {
        kind,
        x,
        y,
        vx: this._rand(12, 28),
        vy: this._rand(18, 40),
        size: this._rand(4.5, 8.8),
        rot: this._rand(0, Math.PI * 2),
        vRot: this._rand(-1.8, 1.8),
        phase: this._rand(0, Math.PI * 2),
        color: Math.random() < 0.55 ? '#b892ff' : '#e8d5ff',
        alpha: this._rand(0.42, 0.82),
      };
    }
    if (kind === 'maple') {
      return {
        kind,
        x,
        y,
        vx: this._rand(-22, -8),
        vy: this._rand(20, 42),
        size: this._rand(5.6, 9.6),
        rot: this._rand(0, Math.PI * 2),
        vRot: this._rand(-2.2, 2.2),
        phase: this._rand(0, Math.PI * 2),
        color: Math.random() < 0.6 ? '#d94638' : '#ef7c45',
        alpha: this._rand(0.48, 0.86),
      };
    }
    if (kind === 'ember') {
      return {
        kind,
        x,
        y,
        vx: this._rand(-14, 18),
        vy: this._rand(-48, -20),
        size: this._rand(2.2, 4.6),
        rot: 0,
        vRot: 0,
        phase: this._rand(0, Math.PI * 2),
        color: Math.random() < 0.5 ? '#ffca6b' : '#ff7b3b',
        alpha: this._rand(0.52, 0.92),
      };
    }
    return {
      kind: 'firefly',
      x,
      y,
      vx: this._rand(-12, 12),
      vy: this._rand(-10, 10),
      size: this._rand(2.8, 5.2),
      rot: 0,
      vRot: 0,
      phase: this._rand(0, Math.PI * 2),
      color: '#ffd984',
      alpha: this._rand(0.45, 0.88),
    };
  }

  spawnFootstepDust(x: number, y: number, facing: number, progressU: number, isRush = false): void {
    const count = isRush ? 5 : 2;
    for (let i = 0; i < count; i++) {
      this.dustPuffs.push({
        kind: 'dust',
        x: x - facing * this._rand(6, 22) + this._rand(-8, 8),
        y: y - this._rand(2, 10),
        vx: -facing * this._rand(isRush ? 55 : 22, isRush ? 145 : 55),
        vy: this._rand(isRush ? -42 : -22, -6),
        r: this._rand(isRush ? 9 : 5, isRush ? 19 : 11),
        age: 0,
        duration: this._rand(0.42, 0.78),
        color: isRush ? 'rgba(218, 232, 240, 0.62)' : 'rgba(186, 198, 206, 0.44)',
      });
    }
    if (isRush || Math.random() < 0.45) {
      const isMaple = progressU > 0.62;
      this.dustPuffs.push({
        kind: isMaple ? 'kicked-maple' : 'kicked-petal',
        x: x - facing * this._rand(8, 24),
        y: y - this._rand(4, 18),
        vx: -facing * this._rand(45, isRush ? 165 : 85),
        vy: this._rand(isRush ? -95 : -55, -24),
        r: this._rand(5.5, 9.5),
        rot: this._rand(0, Math.PI * 2),
        vRot: this._rand(-7, 7),
        age: 0,
        duration: this._rand(0.75, 1.25),
        color: isMaple ? '#e04f3b' : '#c6a2ff',
      });
    }
  }

  startBladeRibbon(): BladeRibbon {
    const ribbon: BladeRibbon = { points: [], active: true };
    this.bladeTrails.push(ribbon);
    if (this.bladeTrails.length > 6) this.bladeTrails.shift();
    return ribbon;
  }

  pushBladeRibbonPoint(
    ribbon: BladeRibbon | null,
    x: number,
    y: number,
    facing: number,
    speedRatio = 1
  ): void {
    if (!ribbon) return;
    this.stats.bladeTrailPoints++;
    ribbon.points.push({
      x,
      y,
      facing,
      age: 0,
      maxAge: 0.36,
      jag: (Math.random() < 0.5 ? 1 : -1) * (4.5 + speedRatio * 6.5),
      width: 3.6 + speedRatio * 4.2,
    });
    if (ribbon.points.length > 42) ribbon.points.shift();
  }

  /** Compact close-body slash sparks around the runner's twin blades (never full-screen). */
  spawnSlashSparks(x: number, y: number, facing: number, count = 8): void {
    for (let i = 0; i < count; i++) {
      const spread = this._rand(-1.1, 1.1);
      const baseAng = (facing > 0 ? Math.PI : 0) + spread;
      const spd = this._rand(75, 195);
      this.slashSparks.push({
        x: x + this._rand(-16, 16),
        y: y + this._rand(-22, 18),
        vx: Math.cos(baseAng) * spd,
        vy: Math.sin(baseAng) * spd - this._rand(12, 42),
        len: this._rand(11, 24),
        age: 0,
        duration: this._rand(0.18, 0.34),
        color: i % 3 === 0 ? '#ffd882' : i % 2 === 0 ? '#a8f6ff' : '#f4fdff',
      });
    }
    if (this.slashSparks.length > 48) {
      this.slashSparks.splice(0, this.slashSparks.length - 48);
    }
  }

  /** Localized ground dust + electric foot sparks upon landing off a Taiko bridge. */
  spawnBridgeLandingShock(x: number, y: number, facing: number, progressU: number): void {
    this.spawnFootstepDust(x, y, facing, progressU, true);
    this.shockRings.push({
      x,
      y,
      color: '#78f2ff',
      age: 0,
      duration: 0.52,
      maxRx: 58,
      maxRy: 24,
    });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + this._rand(-0.2, 0.2);
      const sp = this._rand(65, 155);
      this.dustPuffs.push({
        kind: 'spark',
        x,
        y: y - 4,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp * 0.45 - 46,
        r: this._rand(2.4, 4.5),
        age: 0,
        duration: this._rand(0.3, 0.54),
        color: i % 2 === 0 ? '#a8f6ff' : '#ffd882',
      });
    }
  }

  spawnSnoutSteam(leftPos: Point2D, rightPos: Point2D, facing: number, intensity = 1.0): void {
    this.stats.snoutSteamSpawned++;
    const origins = [leftPos, rightPos || leftPos];
    for (let jet = 0; jet < 2; jet++) {
      const org = origins[jet];
      const spreadAngle = jet === 0 ? 0.18 : -0.26;
      const baseAngle = (facing > 0 ? 0 : Math.PI) + spreadAngle * facing;
      const puffs = intensity > 1 ? 6 : 5;
      for (let i = 0; i < puffs; i++) {
        const speed = (145 + i * 42) * intensity;
        const a = baseAngle + this._rand(-0.08, 0.08);
        this.snoutSteams.push({
          x: org.x + facing * (2 + i * 3.5),
          y: org.y + (jet === 0 ? 1.5 : -1.5),
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed - 26,
          r: (6.0 + i * 3.8) * Math.min(1.26, intensity),
          age: -i * 0.018,
          duration: 0.54 + i * 0.055,
          curl: jet === 0 ? 0.65 : -0.65,
        });
      }
    }
  }

  renderBoard(dt: number, nowSec: number, cam: CamRenderState, extraState?: BoardRenderExtra): void {
    const ctx = this.boardCtx;
    if (!ctx) return;
    const dpr = this.dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, this.viewW, this.viewH);

    const tx = (cam.offsetX + (cam.shakeX || 0)) * dpr;
    const ty = (cam.offsetY + (cam.shakeY || 0)) * dpr;
    ctx.setTransform(cam.scale * dpr, 0, 0, cam.scale * dpr, tx, ty);

    const visMinX = -cam.offsetX / cam.scale - 200;
    const visMaxX = (this.viewW - cam.offsetX) / cam.scale + 200;

    this._renderWaterZones(ctx, dt, nowSec, visMinX, visMaxX, extraState);
    this._renderLanternGlows(ctx, nowSec, visMinX, visMaxX);
    this._renderShockRings(ctx, dt);
    this._renderDustPuffs(ctx, dt);
    this._renderBladeTrails(ctx, dt);
    this._renderSlashSparks(ctx, dt);
    this._renderSnoutSteams(ctx, dt);

    if (!this.reducedMotion) {
      this._renderAmbientParticles(ctx, dt, nowSec, visMinX, visMaxX, cam.progressU);
    }
  }

  private _tracePolygon(ctx: CanvasRenderingContext2D, points: [number, number][]): void {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath();
  }

  private _renderWaterZones(
    ctx: CanvasRenderingContext2D,
    dt: number,
    nowSec: number,
    visMinX: number,
    visMaxX: number,
    extraState?: BoardRenderExtra
  ): void {
    const zones = this.config.waterZones || [];
    const focus = extraState?.rackFocusEnabled ? extraState.focusEllipse : null;
    const focusAtten = (wx: number, wy: number) => {
      if (!focus) return 1;
      const nx = (wx - focus.fx) / Math.max(120, focus.rx * 1.15);
      const ny = (wy - focus.fy) / Math.max(120, focus.ry * 1.15);
      const d = Math.hypot(nx, ny);
      return Math.max(0.28, Math.min(1, 1.35 - d * 0.55));
    };

    for (const wz of zones) {
      if (!wz.points || wz.points.length < 3) continue;
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const p of wz.points) {
        if (p[0] < minX) minX = p[0];
        if (p[0] > maxX) maxX = p[0];
        if (p[1] < minY) minY = p[1];
        if (p[1] > maxY) maxY = p[1];
      }
      if (maxX < visMinX || minX > visMaxX) continue;
      const zoneAtten = focusAtten((minX + maxX) * 0.5, (minY + maxY) * 0.5);

      ctx.save();
      this._tracePolygon(ctx, wz.points);
      ctx.clip();

      const [fdx, fdy] = wz.flowDir || [0.4, 0.1];
      const t = this.reducedMotion ? 0 : nowSec;
      ctx.globalCompositeOperation = 'screen';
      ctx.strokeStyle = wz.shimmerTint || 'rgba(144, 242, 232, 0.24)';
      ctx.lineWidth = 1.6;

      for (let row = 0; row < 4; row++) {
        const baseY = minY + ((row + 0.5) / 4) * (maxY - minY);
        const shift = (t * 26 * fdx + row * 55) % 140;
        ctx.globalAlpha = (0.07 + 0.06 * Math.sin(t * 1.4 + row * 1.3)) * zoneAtten;
        ctx.beginPath();
        for (let x = minX - 40; x <= maxX + 40; x += 32) {
          const wy =
            baseY +
            Math.sin((x + shift) * 0.03 + t * 1.6 + row) * 4.5 +
            Math.cos(x * 0.017 - t) * 2.4;
          if (x === minX - 40) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }

      ctx.fillStyle = wz.shimmerTint || 'rgba(170, 250, 242, 0.28)';
      for (let s = 0; s < 12; s++) {
        const sx = minX + ((s * 113 + t * 18 * fdx) % Math.max(40, maxX - minX));
        const sy = minY + ((s * 67 + t * 10 * fdy) % Math.max(30, maxY - minY));
        const pulse = 0.3 + 0.7 * Math.abs(Math.sin(t * 2.2 + s * 1.7));
        ctx.globalAlpha = 0.14 * pulse * zoneAtten;
        ctx.beginPath();
        ctx.ellipse(sx, sy, 11 + pulse * 8, 2.0, 0.05, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';

      for (const fish of this.koi) {
        if (fish.zone !== wz) continue;
        if (!this.reducedMotion) {
          fish.turnPhase += dt * 0.9;
          fish.angle += Math.sin(fish.turnPhase) * dt * 0.45;
          fish.x += Math.cos(fish.angle) * fish.speed * dt;
          fish.y += Math.sin(fish.angle) * fish.speed * dt;
          if (fish.x < fish.minX || fish.x > fish.maxX) {
            fish.angle = Math.PI - fish.angle;
            fish.x = Math.max(fish.minX, Math.min(fish.maxX, fish.x));
          }
          if (fish.y < fish.minY || fish.y > fish.maxY) {
            fish.angle = -fish.angle;
            fish.y = Math.max(fish.minY, Math.min(fish.maxY, fish.y));
          }
        }
        ctx.save();
        ctx.translate(fish.x, fish.y);
        ctx.rotate(fish.angle);
        ctx.globalAlpha = 0.24 * zoneAtten;
        ctx.fillStyle = fish.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, fish.size * 0.85, fish.size * 0.3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    if (!this.reducedMotion && this.steamWisps.length) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (const sw of this.steamWisps) {
        if (sw.maxX < visMinX || sw.minX > visMaxX) continue;
        sw.life += dt * 0.28;
        sw.y += sw.vy * dt;
        sw.x += (sw.vx + Math.sin(nowSec * 1.2 + sw.r) * 5) * dt;
        if (sw.life >= 1) {
          sw.life = 0;
          sw.x = this._rand(sw.minX, sw.maxX);
          sw.y = this._rand(sw.minY + 15, sw.maxY);
        }
        const env = Math.sin(sw.life * Math.PI);
        const atten = focusAtten(sw.x, sw.y);
        const rad = sw.r * (0.9 + sw.life * 0.65);
        const sg = ctx.createRadialGradient(sw.x, sw.y, 1, sw.x, sw.y, rad);
        sg.addColorStop(0, `rgba(235, 248, 252, ${(0.2 * env * atten).toFixed(3)})`);
        sg.addColorStop(1, 'rgba(235, 248, 252, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (!this.reducedMotion && this.waterfallDrops.length) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (const mist of this.waterfallDrops) {
        const r = mist.rect;
        if (r.x + r.w < visMinX || r.x > visMaxX) continue;
        mist.life += dt * 0.42;
        mist.x += (mist.vx + Math.sin(nowSec * 1.5 + mist.radius) * 4) * dt;
        mist.y += mist.vy * dt;
        if (mist.life >= 1) {
          mist.life = 0;
          mist.x = r.x + this._rand(r.w * 0.15, r.w * 0.85);
          mist.y = r.y + r.h - this._rand(0, 32);
        }
        const env = Math.sin(mist.life * Math.PI);
        const atten = focusAtten(mist.x, mist.y);
        const rad = mist.radius * (0.75 + mist.life * 0.6);
        const mg = ctx.createRadialGradient(mist.x, mist.y, 1, mist.x, mist.y, rad);
        mg.addColorStop(0, `rgba(224, 250, 252, ${(0.16 * env * atten).toFixed(3)})`);
        mg.addColorStop(0.55, `rgba(220, 248, 252, ${(0.07 * env * atten).toFixed(3)})`);
        mg.addColorStop(1, 'rgba(220, 248, 252, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(mist.x, mist.y, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private _renderLanternGlows(
    ctx: CanvasRenderingContext2D,
    nowSec: number,
    visMinX: number,
    visMaxX: number
  ): void {
    const glows = this.config.lanternGlows || [];
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (const g of glows) {
      if (g.x + g.radius < visMinX || g.x - g.radius > visMaxX) continue;
      const flicker = this.reducedMotion
        ? 1
        : 0.86 + 0.14 * Math.sin(nowSec * g.flickerSpeed + g.x * 0.01);
      const rad = g.radius * (0.94 + 0.06 * flicker);
      const grad = ctx.createRadialGradient(g.x, g.y, 2, g.x, g.y, rad);
      grad.addColorStop(0, g.color);
      grad.addColorStop(0.45, `${g.color}55`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.28 * flicker;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(g.x, g.y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private _renderShockRings(ctx: CanvasRenderingContext2D, dt: number): void {
    if (!this.shockRings.length) return;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = this.shockRings.length - 1; i >= 0; i--) {
      const sr = this.shockRings[i];
      sr.age += dt;
      const p = sr.age / sr.duration;
      if (p >= 1) {
        this.shockRings.splice(i, 1);
        continue;
      }
      const ease = 1 - Math.pow(1 - p, 3);
      const rx = 14 + ease * sr.maxRx;
      const ry = 7 + ease * sr.maxRy;
      ctx.globalAlpha = (1 - p) * 0.72;
      ctx.strokeStyle = sr.color;
      ctx.lineWidth = 2.6 * (1 - p * 0.5);
      ctx.beginPath();
      ctx.ellipse(sr.x, sr.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private _renderBladeTrails(ctx: CanvasRenderingContext2D, dt: number): void {
    if (!this.bladeTrails.length) return;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'miter';

    for (let tIdx = this.bladeTrails.length - 1; tIdx >= 0; tIdx--) {
      const ribbon = this.bladeTrails[tIdx];
      for (let i = ribbon.points.length - 1; i >= 0; i--) {
        ribbon.points[i].age += dt;
        if (ribbon.points[i].age >= ribbon.points[i].maxAge) {
          ribbon.points.splice(i, 1);
        }
      }
      if (!ribbon.active && ribbon.points.length < 2) {
        this.bladeTrails.splice(tIdx, 1);
        continue;
      }
      if (ribbon.points.length < 2) continue;

      // Two parallel serrated cyan-silver lightning trails tightly following the runner's twin blades
      for (const bladeOffsetY of [-26, 14]) {
        const jaggedPts: Array<{ x: number; y: number; life: number; w: number }> = [];
        for (let i = 0; i < ribbon.points.length; i++) {
          const pt = ribbon.points[i];
          const life = 1 - pt.age / pt.maxAge;
          const saw = (i % 2 === 0 ? 1 : -1) * pt.jag * (0.45 + 0.55 * life);
          jaggedPts.push({
            x: pt.x + (bladeOffsetY < 0 ? -8 : 10) * pt.facing,
            y: pt.y + bladeOffsetY + saw,
            life,
            w: pt.width * life,
          });
        }

        // Outer electric blue-cyan aura
        ctx.beginPath();
        ctx.moveTo(jaggedPts[0].x, jaggedPts[0].y);
        for (let i = 1; i < jaggedPts.length; i++) {
          ctx.lineTo(jaggedPts[i].x, jaggedPts[i].y);
        }
        ctx.strokeStyle = 'rgba(56, 182, 255, 0.50)';
        ctx.lineWidth = 10;
        ctx.stroke();

        // Mid glowing ice-cyan serrated energy
        ctx.strokeStyle = 'rgba(138, 242, 255, 0.86)';
        ctx.lineWidth = 4.2;
        ctx.stroke();

        // Razor white-silver serrated core
        ctx.strokeStyle = 'rgba(244, 253, 255, 0.96)';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  private _renderSlashSparks(ctx: CanvasRenderingContext2D, dt: number): void {
    if (!this.slashSparks.length) return;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.lineCap = 'round';
    for (let i = this.slashSparks.length - 1; i >= 0; i--) {
      const sp = this.slashSparks[i];
      sp.age += dt;
      if (sp.age >= sp.duration) {
        this.slashSparks.splice(i, 1);
        continue;
      }
      const p = sp.age / sp.duration;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vx *= Math.pow(0.22, dt);
      sp.vy += 120 * dt;

      const speed = Math.hypot(sp.vx, sp.vy) || 1;
      const dx = (sp.vx / speed) * sp.len * (1 - p * 0.45);
      const dy = (sp.vy / speed) * sp.len * (1 - p * 0.45);
      const alpha = Math.sin(Math.min(1, p * 4) * Math.PI * 0.5) * (1 - p);

      ctx.globalAlpha = Math.max(0, alpha * 0.95);
      ctx.strokeStyle = sp.color;
      ctx.lineWidth = 2.2 * (1 - p * 0.5);
      ctx.beginPath();
      ctx.moveTo(sp.x, sp.y);
      ctx.lineTo(sp.x - dx, sp.y - dy);
      ctx.stroke();
    }
    ctx.restore();
  }

  private _renderDustPuffs(ctx: CanvasRenderingContext2D, dt: number): void {
    if (!this.dustPuffs.length) return;
    ctx.save();
    for (let i = this.dustPuffs.length - 1; i >= 0; i--) {
      const d = this.dustPuffs[i];
      d.age += dt;
      if (d.age >= d.duration) {
        this.dustPuffs.splice(i, 1);
        continue;
      }
      const p = d.age / d.duration;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vx *= Math.pow(0.28, dt);
      if (d.kind === 'spark') {
        d.vy += 240 * dt;
      } else if (d.kind !== 'dust') {
        d.vy += 120 * dt;
        d.rot = (d.rot || 0) + (d.vRot || 0) * dt;
      } else {
        d.vy *= Math.pow(0.35, dt);
      }

      const alpha = Math.sin(Math.min(1, p * 4) * Math.PI * 0.5) * (1 - p);
      ctx.globalAlpha = Math.max(0, alpha);

      if (d.kind === 'dust') {
        const rad = d.r * (0.7 + p * 0.9);
        const g = ctx.createRadialGradient(d.x, d.y, 1, d.x, d.y, rad);
        g.addColorStop(0, d.color);
        g.addColorStop(1, 'rgba(186, 198, 206, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(d.x, d.y, rad, 0, Math.PI * 2);
        ctx.fill();
      } else if (d.kind === 'spark') {
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r * (1 - p * 0.5), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.rotate(d.rot || 0);
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, d.r, d.r * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  private _renderSnoutSteams(ctx: CanvasRenderingContext2D, dt: number): void {
    if (!this.snoutSteams.length) return;
    ctx.save();

    for (let i = this.snoutSteams.length - 1; i >= 0; i--) {
      const s = this.snoutSteams[i];
      s.age += dt;
      if (s.age < 0) continue;
      const p = s.age / s.duration;
      if (p >= 1) {
        this.snoutSteams.splice(i, 1);
        continue;
      }

      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= Math.pow(0.18, dt);
      s.vy -= 28 * dt;

      const grow = 0.55 + Math.pow(p, 0.65) * 1.35;
      const rad = s.r * grow;
      const alpha = Math.min(1, p * 6) * Math.pow(1 - p, 1.35) * 0.92;

      const g = ctx.createRadialGradient(s.x - rad * 0.18, s.y - rad * 0.18, 1, s.x, s.y, rad);
      g.addColorStop(0, `rgba(255, 255, 255, ${(alpha * 0.99).toFixed(3)})`);
      g.addColorStop(0.58, `rgba(244, 250, 255, ${(alpha * 0.84).toFixed(3)})`);
      g.addColorStop(0.86, `rgba(218, 238, 252, ${(alpha * 0.36).toFixed(3)})`);
      g.addColorStop(1, 'rgba(218, 238, 252, 0)');

      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(s.x, s.y, rad, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(s.x + s.curl * rad * 0.42, s.y - rad * 0.26, rad * 0.62, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private _renderAmbientParticles(
    ctx: CanvasRenderingContext2D,
    dt: number,
    nowSec: number,
    visMinX: number,
    visMaxX: number,
    progressU: number
  ): void {
    const W = this.config.panoramaWidth || 4184;
    const H = this.config.panoramaHeight || 1259;

    ctx.save();
    for (let i = 0; i < this.particles.length; i++) {
      const pt = this.particles[i];
      pt.x += (pt.vx + Math.sin(nowSec * 1.1 + pt.phase) * 8) * dt;
      pt.y += pt.vy * dt;
      pt.rot += pt.vRot * dt;

      if (pt.x < -60 || pt.x > W + 60 || pt.y < -60 || pt.y > H + 60) {
        const spawnX = Math.max(
          0,
          Math.min(W, visMinX + Math.random() * Math.max(600, visMaxX - visMinX))
        );
        const spawnY = pt.kind === 'ember' ? H - 20 : -20;
        this.particles[i] = this._makeAmbientParticle(spawnX, spawnY, progressU);
        continue;
      }
      if (pt.x < visMinX || pt.x > visMaxX) continue;

      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      if (pt.kind === 'firefly' || pt.kind === 'ember') {
        const blink = 0.55 + 0.45 * Math.sin(nowSec * 3.4 + pt.phase);
        ctx.globalAlpha = pt.alpha * blink;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.globalAlpha = pt.alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.size, pt.size * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  renderCinema(dt: number, nowSec: number, isOpen: boolean): void {
    const ctx = this.cinemaCtx;
    if (!ctx) return;
    const dpr = this.dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, this.viewW, this.viewH);
    if (!isOpen) return;

    ctx.save();
    for (const p of this.cinemaParticles) {
      if (!this.reducedMotion) {
        p.nx += (p.vx + Math.sin(nowSec * 0.9 + p.phase) * 0.002) * dt;
        p.ny += p.vy * dt;
        p.rot += p.vRot * dt;
        if (p.ny > 1.05) p.ny = -0.05;
        if (p.ny < -0.05) p.ny = 1.05;
        if (p.nx > 1.04) p.nx = -0.04;
        if (p.nx < -0.04) p.nx = 1.04;
      }
      const x = p.nx * this.viewW;
      const y = p.ny * this.viewH;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(p.rot);
      if (p.kind === 'ember') {
        const pulse = 0.55 + 0.45 * Math.sin(nowSec * 3.2 + p.phase);
        ctx.globalAlpha = 0.72 * pulse;
        ctx.fillStyle = '#ffd27a';
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.globalAlpha = 0.58;
        ctx.fillStyle = '#cfaeff';
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.46, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }
}

interface ResolvedLandmark extends LandmarkConfig {
  index: number;
  progress: number;
  trailPos: SplineSample;
}

interface ResolvedBridge extends BridgeConfig {
  startU: number;
  apexU: number;
  endU: number;
}

interface JourneyDom extends CreditsDomRefs {
  stageViewport: HTMLElement;
  worldRig: HTMLElement;
  sharpImg: HTMLImageElement;
  bokehWrap: HTMLElement;
  bokehCanvas: HTMLCanvasElement;
  bokehFallback: HTMLImageElement;
  boardVfxCanvas: HTMLCanvasElement;
  cinemaVfxCanvas: HTMLCanvasElement;
  senseVeil: HTMLElement;
  runnerShadow: HTMLElement;
  runnerActor: HTMLButtonElement;
  runnerSprite: HTMLImageElement;
  senseSprite: HTMLImageElement;
  flagsLayer: HTMLElement;
  brandKamon: HTMLElement;
  brandEyebrow: HTMLElement;
  brandSubline: HTMLElement;
  stageCardShell: HTMLElement;
  cardPeekPill: HTMLButtonElement;
  cardPeekCode: HTMLElement;
  cardPeekLabel: HTMLElement;
  cardFlipStage: HTMLElement;
  cardFaceFront: HTMLElement;
  cardFaceBack: HTMLElement;
  trailTrack: HTMLElement;
  trailTrackFill: HTMLElement;
  trailRunnerBead: HTMLElement;
  trailNodesLayer: HTMLElement;
  trailProgressBadge: HTMLElement;
  statsMobileTrigger: HTMLButtonElement;
  pillarsDeck: HTMLElement;
  pillarsDrawerTitle: HTMLElement;
  pillarsCloseBtn: HTMLButtonElement;
  pillarsContainer: HTMLElement;
  toastPill: HTMLElement;
}

export class KimetsuCinemaEngineV2 {
  config = JOURNEY_CONFIG;
  data = JOURNEY_STORY_DATA;
  dom: JourneyDom;
  sectionEl: HTMLElement | null;

  lang: SiteLang;
  isChapterActive = false;
  isInViewport = false;
  rafId: number | null = null;
  assetsLoaded = false;
  bokehBuilt = false;
  topExitAccum = 0;
  lastTopExitTs = 0;
  reducedMotion: boolean;

  spline: SplineTrail;
  stages = JOURNEY_STORY_DATA.stages;
  landmarks: ResolvedLandmark[];
  bridges: ResolvedBridge[];

  progress: number;
  targetProgress: number;
  progressVel = 0;

  runner: {
    x: number;
    y: number;
    liftY: number;
    stridePhase: number;
    leanDeg: number;
    facing: number;
    visualFacing: number;
    squashX: number;
    squashY: number;
    speedPxPerSec: number;
    lastStepIndex: number;
    onBridgeId: string | null;
    easterBounce: number;
    poseMode: 'run' | 'sense';
    hasSenseSprite: boolean;
  };

  activeLandmarkIndex = 0;
  lastShownLandmarkIndex = 0;
  lastAutoSensedLandmarkIdx = 0;
  inLandmarkZone = true;
  cardManualPeek = false;
  cardFlipped = false;
  mobileCardFolded = false;
  mobileStatsOpen = false;
  touchBurstEnergy = 0;
  lastTouchBurstTs = 0;

  rackFocusEnabled = true;
  focus: { fx: number; fy: number; rx: number; ry: number };
  lastMaskCss = '';

  cam: {
    baseScale: number;
    zoomMult: number;
    scale: number;
    offsetX: number;
    offsetY: number;
    targetOffsetX: number;
    targetOffsetY: number;
    parallaxX: number;
    parallaxY: number;
    targetParallaxX: number;
    targetParallaxY: number;
    shakeAmp: number;
    shakeTime: number;
    shakeX: number;
    shakeY: number;
    progressU: number;
  };

  boarRush: {
    active: boolean;
    targetU: number;
    targetLandmarkIdx: number | null;
    steamCooldown: number;
    ribbon: BladeRibbon | null;
    activeVaultLift: number;
    crossedBridgeId: string | null;
  };
  fastRunRibbon: BladeRibbon | null = null;
  fastRunSteamCooldown = 0;

  sense: {
    active: boolean;
    holding: boolean;
    startedAt: number;
    expiresAt: number;
    originX: number;
    originY: number;
    sensedIds: Set<string>;
  };

  bossFinaleAccum = 0;
  lastWheelTs = 0;
  wheelBurstEnergy = 0;
  keysHeld = new Set<string>();
  touchStart: { x: number; y: number; t: number } | null = null;
  edgeSwipe = 0;
  trailDragging = false;
  toastTimer: ReturnType<typeof setTimeout> | null = null;

  metrics = {
    boarRushCount: 0,
    spatialAwarenessCount: 0,
    bridgeVaultCount: 0,
    easterEggCount: 0,
  };
  frameDeltasMs: number[] = [];
  lastFrameTs = 0;

  flagButtons: HTMLButtonElement[] = [];
  trailNodeEls: HTMLButtonElement[] = [];
  pillarCardEls: HTMLElement[] = [];

  vfx: CinemaVFX;
  credits: CreditsFinaleV2;

  constructor() {
    this.dom = this._queryDom();
    this.sectionEl = document.getElementById('sec-journey');
    this.lang = getSiteLang();
    this.reducedMotion = prefersReducedMotion();

    this.spline = new SplineTrail(this.config.pathControlPoints, 36);
    this.landmarks = this._resolveLandmarks();
    this.bridges = this._resolveBridges();

    const startU = this.landmarks[0]?.progress ?? 0;
    const startSample = this.spline.sample(startU);
    this.progress = startU;
    this.targetProgress = startU;

    this.runner = {
      x: startSample.x,
      y: startSample.y,
      liftY: 0,
      stridePhase: 0,
      leanDeg: 0,
      facing: 1,
      visualFacing: 1,
      squashX: 1,
      squashY: 1,
      speedPxPerSec: 0,
      lastStepIndex: 0,
      onBridgeId: null,
      easterBounce: 0,
      poseMode: 'sense',
      hasSenseSprite: true,
    };

    this.focus = this._computeTargetFocus(startSample.x, startSample.y, 1, 0, 1, false);
    this.cam = {
      baseScale: 1,
      zoomMult: this.landmarks[0]?.cameraZoom || 1.14,
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      targetOffsetX: 0,
      targetOffsetY: 0,
      parallaxX: 0,
      parallaxY: 0,
      targetParallaxX: 0,
      targetParallaxY: 0,
      shakeAmp: 0,
      shakeTime: 0,
      shakeX: 0,
      shakeY: 0,
      progressU: startU,
    };

    this.boarRush = {
      active: false,
      targetU: startU,
      targetLandmarkIdx: null,
      steamCooldown: 0,
      ribbon: null,
      activeVaultLift: 0,
      crossedBridgeId: null,
    };

    this.sense = {
      active: false,
      holding: false,
      startedAt: 0,
      expiresAt: 0,
      originX: startSample.x,
      originY: startSample.y,
      sensedIds: new Set(),
    };

    this._initStageWorld();
    this._buildTrailScaleAxis();
    this._buildPillarCards();

    this.vfx = new CinemaVFX(
      this.dom.boardVfxCanvas,
      this.dom.cinemaVfxCanvas,
      this.config,
      this.reducedMotion
    );
    this.credits = new CreditsFinaleV2(this.dom, this.data, {
      onClose: () => {
        this._syncHudLanguageAndState();
      },
      onJumpStage: (stageIdx) => {
        this.rushToLandmark(stageIdx);
      },
    });
    this.credits.setReducedMotion(this.reducedMotion);

    this._bindEvents();
    this.handleResize(true);
    this._renderCardIntoFace(this.dom.cardFaceFront, 0);
    this._renderCardIntoFace(this.dom.cardFaceBack, 0);
    this._syncHudLanguageAndState();
    this._applyRackFocusMask(true);
    this._updateRunnerDom();
    this._initLifecycleObservers();
  }

  private _queryDom(): JourneyDom {
    const req = <T extends HTMLElement>(id: string): T => {
      const el = document.getElementById(id);
      if (!el) throw new Error(`[journey] missing required DOM element #${id}`);
      return el as T;
    };

    return {
      appRoot: req('app-root'),
      stageViewport: req('stage-viewport'),
      worldRig: req('world-camera-rig'),
      sharpImg: req<HTMLImageElement>('panorama-sharp-img'),
      bokehWrap: req('panorama-bokeh-wrap'),
      bokehCanvas: req<HTMLCanvasElement>('panorama-bokeh-canvas'),
      bokehFallback: req<HTMLImageElement>('panorama-bokeh-fallback'),
      boardVfxCanvas: req<HTMLCanvasElement>('board-vfx-canvas'),
      senseVeil: req('sense-atmosphere-veil'),

      runnerShadow: req('runner-shadow'),
      runnerActor: req<HTMLButtonElement>('runner-actor'),
      runnerSprite: req<HTMLImageElement>('runner-sprite'),
      senseSprite: req<HTMLImageElement>('sense-sprite'),
      flagsLayer: req('flags-layer'),

      brandKamon: req('brand-kamon'),
      brandEyebrow: req('brand-eyebrow'),
      brandSubline: req('brand-subline'),

      stageCardShell: req('stage-card-shell'),
      cardPeekPill: req<HTMLButtonElement>('card-peek-pill'),
      cardPeekCode: req('card-peek-code'),
      cardPeekLabel: req('card-peek-label'),
      cardFlipStage: req('card-flip-stage'),
      cardFaceFront: req('card-face-front'),
      cardFaceBack: req('card-face-back'),

      trailTrack: req('trail-track'),
      trailTrackFill: req('trail-track-fill'),
      trailRunnerBead: req('trail-runner-bead'),
      trailNodesLayer: req('trail-nodes-layer'),
      trailProgressBadge: req('trail-progress-badge'),

      statsMobileTrigger: req<HTMLButtonElement>('stats-mobile-trigger'),
      pillarsDeck: req('pillars-deck'),
      pillarsDrawerTitle: req('pillars-drawer-title'),
      pillarsCloseBtn: req<HTMLButtonElement>('pillars-close-btn'),
      pillarsContainer: req('pillars-container'),

      toastPill: req('toast-pill'),

      cinemaOverlay: req('cinema-overlay'),
      cinemaVfxCanvas: req<HTMLCanvasElement>('cinema-vfx-canvas'),
      cinemaBrand: req('cinema-brand'),
      cinemaProgressFill: req('cinema-progress-fill'),
      cinemaChapterRail: req('cinema-chapter-rail'),
      cinemaScrollFrame: req('cinema-scroll-frame'),
      creditsKicker: req('credits-kicker'),
      creditsMainTitle: req('credits-main-title'),
      creditsSubMeta: req('credits-sub-meta'),
      creditsChapters: req('credits-chapters'),
    };
  }

  private _t(obj: string | Partial<BilingualText> | undefined): string {
    if (!obj) return '';
    return typeof obj === 'string' ? obj : obj[this.lang] || obj.zh || obj.en || '';
  }

  private _resolveProjectDescriptions(
    creditsOneLiner: (typeof JOURNEY_STORY_DATA.stages)[number]['creditsOneLiner'],
    summaryText: string
  ): string[] {
    if (!creditsOneLiner || !Array.isArray(creditsOneLiner) || creditsOneLiner.length === 0) {
      return [];
    }
    const normalizedSummary = summaryText.trim();
    return creditsOneLiner
      .map((item) => this._t(item).replace(/^\s+|\s+$/g, ''))
      .filter((txt) => txt.length > 0 && txt !== normalizedSummary);
  }

  private _isOtherModalOpen(): boolean {
    return (
      document.body.classList.contains('reader-open') ||
      document.body.classList.contains('room-modal-open') ||
      Boolean(
        document.querySelector(
          '#info-modal.is-open, #shop-detail-modal.is-open, #life-detail-modal.is-open, #life-trip-modal.is-open, #life-lightbox.is-open, #atelier-modals-portal .at-modal-backdrop.is-open'
        )
      )
    );
  }

  private _isInputActive(): boolean {
    if (this._isOtherModalOpen()) return false;
    if (this.credits.isOpen) return true;
    if (!this.sectionEl || !this.isChapterActive || document.hidden) return false;
    const r = this.sectionEl.getBoundingClientRect();
    return Math.abs(r.top) <= 2 && r.bottom >= window.innerHeight - 3;
  }

  /** Lazily assign `panorama.webp`, `runner.webp`, and `sense.webp` only on chapter approach or activation. */
  ensureAssetsLoaded(): void {
    if (this.assetsLoaded) return;
    this.assetsLoaded = true;
    this.dom.sharpImg.src = assetUrl(ASSET_MANIFEST.journey.panorama);
    this.dom.runnerSprite.src = assetUrl(ASSET_MANIFEST.journey.runner);
    this.dom.senseSprite.src = assetUrl(ASSET_MANIFEST.journey.sense);
    if (this.dom.sharpImg.complete && this.dom.sharpImg.naturalWidth > 0) {
      this._ensureBokehReady();
    }
  }

  private _ensureBokehReady(): void {
    if (this.bokehBuilt) return;
    if (this.dom.sharpImg.complete && this.dom.sharpImg.naturalWidth > 0) {
      this._buildBokehBackdrop();
      this.bokehBuilt = true;
    }
  }

  private _ensureLoop(): void {
    if (this.rafId !== null || document.hidden) return;
    if (!this.isChapterActive && !this.isInViewport && !this.credits.isOpen) return;
    this.ensureAssetsLoaded();
    this._ensureBokehReady();
    this.lastFrameTs = 0;
    this.rafId = requestAnimationFrame((ts) => this._loop(ts));
  }

  private _stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  setChapterActive(active: boolean): void {
    const next = Boolean(active);
    if (next === this.isChapterActive) return;
    this.isChapterActive = next;
    if (next) {
      this.ensureAssetsLoaded();
      this._ensureBokehReady();
      this.handleResize(false);
      this._ensureLoop();
    } else {
      if (this.sense.active) this._endSpatialAwareness();
      this.keysHeld.clear();
      if (!this.isInViewport && !this.credits.isOpen) this._stopLoop();
    }
  }

  private _initLifecycleObservers(): void {
    if (this.sectionEl && typeof IntersectionObserver === 'function') {
      new IntersectionObserver(
        (entries) => {
          const ent = entries[0];
          if (!ent) return;
          const vis = ent.isIntersecting && ent.intersectionRatio > 0.04;
          if (vis === this.isInViewport) return;
          this.isInViewport = vis;
          if (vis) {
            this.ensureAssetsLoaded();
            this._ensureBokehReady();
            this.handleResize(false);
            this._ensureLoop();
          } else if (!this.isChapterActive && !this.credits.isOpen) {
            this._stopLoop();
          }
        },
        { threshold: [0, 0.05, 0.25] }
      ).observe(this.sectionEl);
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this._stopLoop();
      else this._ensureLoop();
    });
  }

  private _resolveLandmarks(): ResolvedLandmark[] {
    return this.config.landmarks.map((lm, idx) => {
      const progress = this.spline.getProgressForPointIndex(lm.pathPointIndex);
      const trailPos = this.spline.sample(progress);
      return {
        ...lm,
        index: idx,
        progress,
        trailPos,
      };
    });
  }

  private _resolveBridges(): ResolvedBridge[] {
    return this.config.bridges.map((br) => ({
      ...br,
      startU: this.spline.getProgressForPointIndex(br.startPointIndex),
      apexU: this.spline.getProgressForPointIndex(br.apexPointIndex),
      endU: this.spline.getProgressForPointIndex(br.endPointIndex),
    }));
  }

  private _initStageWorld(): void {
    const W = this.config.panoramaWidth;
    const H = this.config.panoramaHeight;

    this.dom.worldRig.style.width = `${W}px`;
    this.dom.worldRig.style.height = `${H}px`;
    this.dom.sharpImg.width = W;
    this.dom.sharpImg.height = H;

    this.dom.sharpImg.addEventListener('load', () => {
      if (this.isChapterActive || this.isInViewport) {
        this._ensureBokehReady();
      }
    });

    this._applyActiveSpriteBox(this.runner.hasSenseSprite);

    this.flagButtons = [];
    this.dom.flagsLayer.innerHTML = '';
    this.landmarks.forEach((lm, stageIdx) => {
      const stage = this.stages[stageIdx];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'landmark-flag';
      btn.style.left = `${lm.flagAnchor.x}px`;
      btn.style.top = `${lm.flagAnchor.y}px`;
      btn.style.setProperty('--flag-accent', lm.accent);
      btn.dataset.stageIndex = String(stageIdx);
      btn.dataset.stageId = stage.id;
      btn.innerHTML = `
        <span class="flag-head">
          <span class="flag-code">${stage.code}</span>
          <span class="flag-name"></span>
        </span>
        <span class="flag-sense-meta">
          <span class="flag-sense-years">${stage.years}</span>
          <span class="flag-sense-dist"></span>
        </span>
      `;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.rushToLandmark(stageIdx);
      });
      this.dom.flagsLayer.appendChild(btn);
      this.flagButtons.push(btn);
    });
  }

  private _buildBokehBackdrop(): void {
    const img = this.dom.sharpImg;
    if (!img.naturalWidth || !img.naturalHeight) return;

    const W = this.config.panoramaWidth || img.naturalWidth;
    const H = this.config.panoramaHeight || img.naturalHeight;
    const camCfg = this.config.camera;
    const blurPx = camCfg.bokehBlurPx ?? 1.65;
    const brightness = camCfg.bokehBrightness ?? 0.975;
    const saturate = camCfg.bokehSaturate ?? 1.015;

    const canvas = this.dom.bokehCanvas;
    const scale = getFinEdition().quality === 'high' ? 0.78 : 0.62;
    const cw = Math.max(1, Math.round(W * scale));
    const ch = Math.max(1, Math.round(H * scale));
    canvas.width = cw;
    canvas.height = ch;

    const ctx = canvas.getContext('2d');
    const filterStr = `blur(${(blurPx * scale * 1.05).toFixed(2)}px) brightness(${brightness}) saturate(${saturate})`;

    let canvasFilterSupported = false;
    if (ctx && 'filter' in ctx) {
      ctx.save();
      ctx.filter = filterStr;
      canvasFilterSupported = ctx.filter !== 'none';
      if (canvasFilterSupported) {
        ctx.drawImage(img, 0, 0, cw, ch);
      }
      ctx.restore();
    }

    if (canvasFilterSupported) {
      this.dom.bokehCanvas.style.display = 'block';
      this.dom.bokehFallback.style.display = 'none';
    } else {
      this.dom.bokehCanvas.style.display = 'none';
      this.dom.bokehFallback.src = img.src;
      this.dom.bokehFallback.style.display = 'block';
      this.dom.bokehFallback.style.filter = `blur(${blurPx}px) brightness(${brightness}) saturate(${saturate})`;
    }
  }

  private _applyActiveSpriteBox(useSense: boolean): void {
    const activeSense = Boolean(useSense && this.runner.hasSenseSprite);
    this.runner.poseMode = activeSense ? 'sense' : 'run';
    const activeCfg = activeSense ? this.config.senseSprite : this.config.runner;
    this.dom.runnerActor.style.width = `${activeCfg.width}px`;
    this.dom.runnerActor.style.height = `${activeCfg.height}px`;
    this.dom.runnerActor.style.setProperty(
      '--foot-x',
      `${(activeCfg.footAnchor.x * 100).toFixed(3)}%`
    );
    this.dom.runnerActor.style.setProperty(
      '--foot-y',
      `${(activeCfg.footAnchor.y * 100).toFixed(3)}%`
    );
    this.dom.runnerSprite.classList.toggle('is-active', !activeSense);
    this.dom.senseSprite.classList.toggle('is-active', activeSense);
    this.dom.runnerActor.classList.toggle(
      'is-sensing-fallback',
      Boolean(this.sense.active && !this.runner.hasSenseSprite)
    );
  }

  private _spritePointToWorld(normPt: Point2D): Point2D {
    const useSense = this.runner.poseMode === 'sense' && this.runner.hasSenseSprite;
    const cfg = useSense ? this.config.senseSprite : this.config.runner;
    const dx0 = (normPt.x - cfg.footAnchor.x) * cfg.width;
    const dy0 = (normPt.y - cfg.footAnchor.y) * cfg.height;
    const naturalDir = cfg.naturalFacing === 'left' ? -1 : 1;
    const flipSign = this.runner.facing * naturalDir;

    const dx1 = dx0 * flipSign;
    const dy1 = dy0 * (this.sense.active && !this.runner.hasSenseSprite ? 0.82 : 1.0);

    const leanRad = (this.runner.leanDeg * Math.PI) / 180;
    const cosA = Math.cos(leanRad);
    const sinA = Math.sin(leanRad);

    return {
      x: this.runner.x + (dx1 * cosA - dy1 * sinA),
      y: this.runner.y - this.runner.liftY + (dx1 * sinA + dy1 * cosA),
    };
  }

  private _getSnoutWorldPos(): Point2D {
    const useSense = this.runner.poseMode === 'sense' && this.runner.hasSenseSprite;
    const cfg = useSense ? this.config.senseSprite : this.config.runner;
    return this._spritePointToWorld(cfg.snoutAnchor);
  }

  private _getNostrilWorldPositions(): { left: Point2D; right: Point2D } {
    const useSense = this.runner.poseMode === 'sense' && this.runner.hasSenseSprite;
    const cfg = useSense ? this.config.senseSprite : this.config.runner;
    return {
      left: this._spritePointToWorld(cfg.nostrilLeft || cfg.snoutAnchor),
      right: this._spritePointToWorld(cfg.nostrilRight || cfg.snoutAnchor),
    };
  }

  private _buildTrailScaleAxis(): void {
    this.trailNodeEls = [];
    this.dom.trailNodesLayer.innerHTML = '';

    this.landmarks.forEach((lm, idx) => {
      const stage = this.stages[idx];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'trail-node';
      btn.style.left = `${(lm.progress * 100).toFixed(2)}%`;
      btn.style.setProperty('--node-accent', lm.accent);
      btn.dataset.stageIndex = String(idx);
      btn.dataset.stageId = stage.id;
      btn.innerHTML = `<span class="trail-node-gem"></span><span class="trail-node-code">${stage.code}</span>`;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.rushToLandmark(idx);
      });
      this.dom.trailNodesLayer.appendChild(btn);
      this.trailNodeEls.push(btn);
    });
  }

  private _buildPillarCards(): void {
    this.pillarCardEls = [];
    this.dom.pillarsContainer.innerHTML = '';
    this.data.pillars.forEach((pillar) => {
      const card = document.createElement('article');
      card.className = 'pillar-card';
      card.dataset.pillarId = pillar.id;
      card.style.setProperty('--pillar-stripe', pillar.stripeColor);
      card.innerHTML = `
        <div class="pillar-sub"></div>
        <div class="pillar-title"></div>
        <div class="pillar-stats-list"></div>
      `;
      this.dom.pillarsContainer.appendChild(card);
      this.pillarCardEls.push(card);
    });
  }

  private _renderPillarCards(): void {
    this.data.pillars.forEach((pillar, idx) => {
      const card = this.pillarCardEls[idx];
      if (!card) return;
      const subEl = card.querySelector<HTMLElement>('.pillar-sub');
      const titleEl = card.querySelector<HTMLElement>('.pillar-title');
      const list = card.querySelector<HTMLElement>('.pillar-stats-list');
      if (subEl) subEl.textContent = this._t(pillar.subtitle);
      if (titleEl) titleEl.textContent = this._t(pillar.title);
      if (list) {
        list.innerHTML = pillar.stats
          .map(
            (st) => `
            <div class="stat-row">
              <div class="stat-row-top">
                <span>${this._t(st)}</span>
                <span class="stat-val">${st.value}</span>
              </div>
              <div class="stat-bar-track">
                <div class="stat-bar-fill" style="width:${st.value}%"></div>
              </div>
            </div>
          `
          )
          .join('');
      }
    });
  }

  private _renderCardIntoFace(faceEl: HTMLElement, stageIdx: number): void {
    const stage = this.stages[stageIdx];
    if (!stage) return;
    const ui = this.data.ui;
    const isFirst = stageIdx === 0;
    const isBoss = stageIdx === this.stages.length - 1;

    faceEl.style.setProperty('--card-accent', stage.accent);
    faceEl.replaceChildren();

    const headerRow = document.createElement('div');
    headerRow.className = 'card-header-row';

    const badgeGroup = document.createElement('div');
    badgeGroup.className = 'card-stage-badge';

    const codeStamp = document.createElement('span');
    codeStamp.className = 'stage-code-stamp';
    codeStamp.textContent = stage.code;

    const yearsEl = document.createElement('span');
    yearsEl.className = 'stage-years';
    yearsEl.textContent = stage.years;

    badgeGroup.append(codeStamp, yearsEl);

    const headerRight = document.createElement('div');
    headerRight.className = 'card-header-right';

    const foldBtn = document.createElement('button');
    foldBtn.type = 'button';
    foldBtn.className = 'mobile-card-toggle';
    foldBtn.dataset.action = 'fold';
    foldBtn.textContent = this.mobileCardFolded ? this._t(ui.cardExpand) : this._t(ui.cardCollapse);
    headerRight.append(foldBtn);

    headerRow.append(badgeGroup, headerRight);
    faceEl.append(headerRow);

    const scrollBody = document.createElement('div');
    scrollBody.className = 'card-scroll-body';

    const landmarkText = this._t(stage.landmark).trim();
    if (landmarkText) {
      const landmarkEl = document.createElement('h2');
      landmarkEl.className = 'stage-landmark-label';
      landmarkEl.textContent = landmarkText;
      scrollBody.append(landmarkEl);
    }

    const titleText = this._t(stage.title).trim();
    if (titleText) {
      const titleEl = document.createElement('div');
      titleEl.className = 'card-title';
      titleEl.textContent = titleText;
      scrollBody.append(titleEl);
    }

    const roleText = this._t(stage.role).trim();
    if (roleText) {
      const roleEl = document.createElement('p');
      roleEl.className = 'card-role';
      roleEl.textContent = roleText;
      scrollBody.append(roleEl);
    }

    const summaryText = this._t(stage.summary).trim();
    if (summaryText) {
      const summaryEl = document.createElement('p');
      summaryEl.className = 'card-summary';
      summaryEl.textContent = summaryText;
      scrollBody.append(summaryEl);
    }

    const projectItems = this._resolveProjectDescriptions(stage.creditsOneLiner, summaryText);
    if (projectItems.length > 0) {
      const listEl = document.createElement('ul');
      listEl.className =
        projectItems.length > 1
          ? 'card-projects-list is-multi'
          : 'card-projects-list is-single';
      projectItems.forEach((itemText) => {
        const li = document.createElement('li');
        li.className = 'card-project-item';
        li.textContent = itemText;
        listEl.append(li);
      });
      scrollBody.append(listEl);
    }

    if (stage.metrics.length > 0) {
      const metricsEl = document.createElement('div');
      metricsEl.className = 'card-metrics';
      stage.metrics.forEach((m) => {
        const txt = this._t(m).trim();
        if (!txt) return;
        const seal = document.createElement('span');
        seal.className = 'metric-seal';
        seal.textContent = txt;
        metricsEl.append(seal);
      });
      if (metricsEl.childElementCount > 0) {
        scrollBody.append(metricsEl);
      }
    }

    scrollBody.scrollTop = 0;
    faceEl.append(scrollBody);

    const footerActions = document.createElement('div');
    footerActions.className = 'card-footer-actions';

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'card-nav-btn';
    prevBtn.dataset.action = 'prev';
    prevBtn.disabled = isFirst;
    prevBtn.textContent = `← ${this._t(ui.prevStage)}`;

    const rightBtn = document.createElement('button');
    rightBtn.type = 'button';
    rightBtn.className = isBoss ? 'card-nav-btn is-finale-cta' : 'card-nav-btn';
    rightBtn.dataset.action = isBoss ? 'finale' : 'next';
    rightBtn.textContent = isBoss ? this._t(ui.enterFinale) : `${this._t(ui.nextStage)} →`;

    footerActions.append(prevBtn, rightBtn);
    faceEl.append(footerActions);

    faceEl.querySelectorAll<HTMLElement>('[data-action]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const act = btn.dataset.action;
        if (act === 'prev' && stageIdx > 0) {
          this.rushToLandmark(stageIdx - 1);
        } else if (act === 'next' && stageIdx < this.stages.length - 1) {
          this.rushToLandmark(stageIdx + 1);
        } else if (act === 'finale') {
          this.openCredits();
        } else if (act === 'fold') {
          this.mobileCardFolded = !this.mobileCardFolded;
          this.dom.stageCardShell.classList.toggle('is-mobile-folded', this.mobileCardFolded);
          this._refreshActiveCardContent();
        }
      });
    });
  }

  private _flipCardToStage(stageIdx: number): void {
    if (stageIdx === this.lastShownLandmarkIndex) return;
    this.lastShownLandmarkIndex = stageIdx;

    if (this.reducedMotion) {
      this._renderCardIntoFace(this.dom.cardFaceFront, stageIdx);
    } else {
      this.cardFlipped = !this.cardFlipped;
      const incoming = this.cardFlipped ? this.dom.cardFaceBack : this.dom.cardFaceFront;
      this._renderCardIntoFace(incoming, stageIdx);
      this.dom.cardFlipStage.classList.toggle('is-flipped', this.cardFlipped);
    }
  }

  private _refreshActiveCardContent(): void {
    const idx =
      this.activeLandmarkIndex >= 0 ? this.activeLandmarkIndex : this.lastShownLandmarkIndex;
    this._renderCardIntoFace(this.dom.cardFaceFront, idx);
    this._renderCardIntoFace(this.dom.cardFaceBack, idx);
  }

  rushToProgress(
    targetU: number,
    opts: { forceRush?: boolean; landmarkIndex?: number } = {}
  ): void {
    const clamped = clamp(targetU, 0, 1);
    const delta = clamped - this.progress;
    const isLongJump = Math.abs(delta) > 0.045 || opts.forceRush;

    if (this.sense.active) this._endSpatialAwareness();
    this.cardManualPeek = false;
    this.targetProgress = clamped;

    if (Math.abs(delta) > 0.002) {
      this.runner.facing = delta >= 0 ? 1 : -1;
    }

    if (isLongJump) {
      this._applyActiveSpriteBox(false);
      this.boarRush.active = true;
      this.boarRush.targetU = clamped;
      this.boarRush.targetLandmarkIdx =
        typeof opts.landmarkIndex === 'number' ? opts.landmarkIndex : null;
      this.boarRush.steamCooldown = 0;
      this.boarRush.ribbon = this.vfx.startBladeRibbon();
      this.metrics.boarRushCount++;

      const nostrils = this._getNostrilWorldPositions();
      this.vfx.spawnSnoutSteam(nostrils.left, nostrils.right, this.runner.facing, 1.25);
      this.vfx.spawnSlashSparks(
        this.runner.x - this.runner.facing * 12,
        this.runner.y - 76,
        this.runner.facing,
        10
      );
      this.vfx.spawnFootstepDust(
        this.runner.x,
        this.runner.y,
        this.runner.facing,
        this.progress,
        true
      );

      if (typeof opts.landmarkIndex === 'number' && this.stages[opts.landmarkIndex]) {
        const lmName = this._t(this.stages[opts.landmarkIndex].landmark);
        this.showToast(this._t(this.data.ui.rushCue).replace('{landmark}', lmName));
      }
    }
    this._syncHudState();
  }

  rushToLandmark(indexOrId: number | string): void {
    const idx =
      typeof indexOrId === 'number'
        ? indexOrId
        : this.landmarks.findIndex((l) => l.id === indexOrId);
    if (idx < 0 || idx >= this.landmarks.length) return;
    const targetU = this.landmarks[idx].progress;
    if (Math.abs(targetU - this.progress) < 0.015) {
      this.triggerInosukeEasterEgg();
      return;
    }
    this.rushToProgress(targetU, { forceRush: true, landmarkIndex: idx });
  }

  triggerBoarRushNext(): void {
    if (this.credits.isOpen) return;
    const bossU = this.landmarks[this.landmarks.length - 1].progress;
    if (this.progress >= bossU - 0.025) {
      this.rushToLandmark(0);
      return;
    }
    let nextIdx = this.landmarks.findIndex((lm) => lm.progress > this.progress + 0.025);
    if (nextIdx < 0) nextIdx = this.landmarks.length - 1;
    this.rushToLandmark(nextIdx);
  }

  triggerInosukeEasterEgg(): void {
    if (this.credits.isOpen) return;
    this.metrics.easterEggCount++;
    this.runner.easterBounce = 1.0;
    const nostrils = this._getNostrilWorldPositions();
    this.vfx.spawnSnoutSteam(nostrils.left, nostrils.right, this.runner.facing, 1.18);
    this.vfx.spawnSlashSparks(
      this.runner.x + this.runner.facing * 16,
      this.runner.y - 80,
      this.runner.facing,
      9
    );
    this.showToast(this._t(this.data.ui.snortEasterEgg));
  }

  triggerSpatialAwareness(holdMode = false): void {
    if (this.credits.isOpen) return;
    const now = performance.now();

    if (this.boarRush.active) this._endBoarRush();
    this.targetProgress = this.progress;
    this.progressVel = 0;

    this.sense.active = true;
    this.sense.holding = Boolean(holdMode);
    this.sense.startedAt = now;
    this.sense.expiresAt = now + 5200;
    this.sense.originX = this.runner.x;
    this.sense.originY = this.runner.y;
    this.sense.sensedIds = new Set();
    this.metrics.spatialAwarenessCount++;

    this._applyActiveSpriteBox(true);
    this.dom.appRoot.classList.add('is-spatial-sense');

    this._updateLandmarkDistanceLabels();
    this._syncHudState();
  }

  private _endSpatialAwareness(): void {
    if (!this.sense.active) return;
    this.sense.active = false;
    this.sense.holding = false;
    this.sense.sensedIds.clear();
    this._applyActiveSpriteBox(false);
    this.dom.appRoot.classList.remove('is-spatial-sense');
    this.flagButtons.forEach((btn) => btn.classList.remove('is-sensed'));
    this._syncHudState();
  }

  private _updateLandmarkDistanceLabels(): void {
    this.landmarks.forEach((lm, idx) => {
      const btn = this.flagButtons[idx];
      if (!btn) return;
      const distEl = btn.querySelector<HTMLElement>('.flag-sense-dist');
      if (!distEl) return;
      const pxDist = Math.hypot(lm.trailPos.x - this.runner.x, lm.trailPos.y - this.runner.y);
      if (pxDist < 95) {
        distEl.textContent = this._t(this.data.ui.hereTag);
      } else {
        const meters = Math.max(10, Math.round(pxDist * 0.12) * 5);
        distEl.textContent = this._t(this.data.ui.distMeters).replace('{m}', String(meters));
      }
    });
  }

  toggleRackFocus(forceState?: boolean): void {
    const next = typeof forceState === 'boolean' ? forceState : true;
    this.rackFocusEnabled = next;
    this.dom.bokehWrap.classList.toggle('is-disabled', !next);
  }

  private _endBoarRush(): void {
    if (this.boarRush.ribbon) {
      this.boarRush.ribbon.active = false;
      this.boarRush.ribbon = null;
    }
    this.boarRush.active = false;
    this.boarRush.targetLandmarkIdx = null;
    this.boarRush.crossedBridgeId = null;
  }

  setLanguage(lang: SiteLang): void {
    this.lang = lang === 'en' ? 'en' : 'zh';
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.dom.toastPill.classList.remove('is-visible');
    this.dom.toastPill.textContent = '';
    this._syncHudLanguageAndState();
  }

  openCredits(): void {
    if (this.sense.active) this._endSpatialAwareness();
    this._endBoarRush();
    this.credits.open();
    this._ensureLoop();
  }

  resetJourney(): void {
    this._endSpatialAwareness();
    this._endBoarRush();
    const startU = this.landmarks[0]?.progress ?? 0.04;
    this.progress = startU;
    this.targetProgress = startU;
    this.progressVel = 0;
    this.runner.facing = 1;
    this.runner.visualFacing = 1;
    this.activeLandmarkIndex = 0;
    this.lastAutoSensedLandmarkIdx = 0;
    this.inLandmarkZone = true;
    this.cardManualPeek = false;
    this._flipCardToStage(0);
    this._syncHudState();
  }

  showToast(message: string): void {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.dom.toastPill.textContent = message;
    this.dom.toastPill.classList.add('is-visible');
    this.toastTimer = setTimeout(() => {
      this.dom.toastPill.classList.remove('is-visible');
    }, 2400);
  }

  private _syncHudLanguageAndState(): void {
    const ui = this.data.ui;
    const brand = this.data.brand;

    this.dom.brandKamon.textContent = this._t(brand.kamon);
    this.dom.brandEyebrow.textContent = this._t(brand.eyebrow);
    this.dom.brandSubline.textContent = this._t(brand.subline);

    this.dom.cardPeekLabel.textContent = this._t(ui.cardPeek);

    this.dom.statsMobileTrigger.textContent = `◈ ${this._t(ui.statsDrawer)}`;
    this.dom.pillarsDrawerTitle.textContent = this._t(ui.statsDrawer);
    this.dom.pillarsCloseBtn.textContent = this._t(ui.closeStats);

    this.flagButtons.forEach((btn, idx) => {
      const nameEl = btn.querySelector<HTMLElement>('.flag-name');
      if (nameEl) nameEl.textContent = this._t(this.stages[idx].landmark);
    });
    this._updateLandmarkDistanceLabels();

    this._renderPillarCards();
    this._refreshActiveCardContent();
    this.credits.applyLanguage(this.lang);
    this._syncHudState();
  }

  private _syncHudState(): void {
    const ui = this.data.ui;
    const pct = Math.round(clamp(this.progress, 0, 1) * 100);

    this.dom.trailTrackFill.style.transform = `scaleX(${clamp(this.progress, 0, 1).toFixed(4)})`;
    this.dom.trailRunnerBead.style.left = `${(clamp(this.progress, 0, 1) * 100).toFixed(2)}%`;
    this.dom.trailTrack.setAttribute('aria-valuenow', String(pct));
    this.dom.trailProgressBadge.textContent = this._t(ui.trailProgress).replace(
      '{pct}',
      String(pct)
    );

    this.flagButtons.forEach((btn, idx) => {
      const isActive = idx === this.activeLandmarkIndex && this.inLandmarkZone;
      const isNear = Math.abs(this.landmarks[idx].progress - this.progress) < 0.14;
      btn.classList.toggle('is-active', isActive);
      btn.classList.toggle('is-near', isNear || this.sense.active);
    });

    this.trailNodeEls.forEach((btn, idx) => {
      const isActive = idx === this.activeLandmarkIndex && this.inLandmarkZone;
      const isPassed = this.progress >= this.landmarks[idx].progress - 0.015;
      btn.classList.toggle('is-active', isActive);
      btn.classList.toggle('is-passed', isPassed);
    });

    const showCard = this.inLandmarkZone || this.cardManualPeek;
    this.dom.stageCardShell.classList.toggle('is-retracted', !showCard);
    const activeLm =
      this.landmarks[
        this.activeLandmarkIndex >= 0 ? this.activeLandmarkIndex : this.lastShownLandmarkIndex
      ];
    const dockRight = Boolean(activeLm && activeLm.cardDock === 'right');
    this.dom.stageCardShell.classList.toggle('is-dock-right', dockRight);
    this.dom.cardPeekPill.setAttribute('aria-hidden', String(showCard));
    const displayStage =
      this.stages[
        this.activeLandmarkIndex >= 0 ? this.activeLandmarkIndex : this.lastShownLandmarkIndex
      ];
    if (displayStage) {
      this.dom.cardPeekCode.textContent = displayStage.code;
      this.dom.cardPeekPill.style.setProperty('--peek-accent', displayStage.accent);
    }

    const activePillarId = this.inLandmarkZone && displayStage ? displayStage.pillarId : null;
    this.pillarCardEls.forEach((card) => {
      card.classList.toggle('is-active', card.dataset.pillarId === activePillarId);
    });
  }

  private _bindEvents(): void {
    window.addEventListener('resize', () => this.handleResize(false), { passive: true });
    onReducedMotionChange((reduced) => {
      this.reducedMotion = reduced;
      this.vfx.setReducedMotion(reduced);
      this.credits.setReducedMotion(reduced);
    });

    this.dom.runnerActor.addEventListener('click', (e) => {
      e.stopPropagation();
      this.triggerInosukeEasterEgg();
    });

    this.dom.cardPeekPill.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cardManualPeek = true;
      this._syncHudState();
    });

    this.dom.statsMobileTrigger.addEventListener('click', () => this._toggleMobileStats(true));
    this.dom.pillarsCloseBtn.addEventListener('click', () => this._toggleMobileStats(false));

    window.addEventListener(
      'pointermove',
      (e) => {
        if (
          !this._isInputActive() ||
          this.reducedMotion ||
          this.credits.isOpen ||
          window.innerWidth < 768
        ) {
          return;
        }
        const nx = (e.clientX / window.innerWidth - 0.5) * 2;
        const ny = (e.clientY / window.innerHeight - 0.5) * 2;
        const camCfg = this.config.camera;
        this.cam.targetParallaxX = -nx * (camCfg.parallaxPxX ?? 14);
        this.cam.targetParallaxY = -ny * (camCfg.parallaxPxY ?? 7);
      },
      { passive: true }
    );

    const scrubFromClientX = (clientX: number, allowRush: boolean) => {
      const rect = this.dom.trailTrack.getBoundingClientRect();
      const u = clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1);
      if (allowRush && Math.abs(u - this.progress) > 0.1) {
        this.rushToProgress(u, { forceRush: true });
      } else {
        if (this.sense.active) this._endSpatialAwareness();
        this._endBoarRush();
        this.targetProgress = u;
      }
    };
    this.dom.trailTrack.addEventListener('pointerdown', (e) => {
      if ((e.target as HTMLElement | null)?.closest('.trail-node')) return;
      this.trailDragging = true;
      this.dom.trailTrack.setPointerCapture?.(e.pointerId);
      scrubFromClientX(e.clientX, true);
    });
    this.dom.trailTrack.addEventListener('pointermove', (e) => {
      if (!this.trailDragging) return;
      scrubFromClientX(e.clientX, false);
    });
    this.dom.trailTrack.addEventListener('pointerup', () => {
      this.trailDragging = false;
    });

    window.addEventListener(
      'wheel',
      (e) => {
        if (!this._isInputActive() || this.credits.isOpen) return;
        const target = e.target as HTMLElement | null;
        if (
          e.defaultPrevented ||
          e.ctrlKey ||
          e.metaKey ||
          target?.closest(
            '#floating-nav,#standalone-exit-bar,dialog,[role=dialog],[data-osc-blocking=true],input,textarea,select'
          )
        ) {
          return;
        }
        const cardScrollBody = target?.closest<HTMLElement>('.card-scroll-body');
        if (cardScrollBody && cardScrollBody.scrollHeight > cardScrollBody.clientHeight + 1) {
          let cardDy = e.deltaY;
          if (e.deltaMode === 1) cardDy *= 28;
          else if (e.deltaMode === 2) cardDy *= cardScrollBody.clientHeight;
          if (Math.abs(cardDy) > 0.5) {
            cardScrollBody.scrollTop += cardDy;
            e.preventDefault();
            e.stopImmediatePropagation();
          }
          return;
        }
        if (Math.abs(e.deltaY) < 0.5 && Math.abs(e.deltaX) < 0.5) return;

        let dy = e.deltaY;
        if (e.deltaMode === 1) dy *= 28;
        else if (e.deltaMode === 2) dy *= 320;
        const primaryDelta = Math.abs(dy) >= Math.abs(e.deltaX) ? dy : e.deltaX;
        const startU = this.landmarks[0]?.progress ?? 0.04;

        if (
          primaryDelta < 0 &&
          this.progress <= startU + 0.015 &&
          this.targetProgress <= startU + 0.012 &&
          !this.boarRush.active
        ) {
          const now = performance.now();
          if (now - this.lastTopExitTs > 460) this.topExitAccum = 0;
          this.lastTopExitTs = now;
          this.topExitAccum += Math.abs(primaryDelta);
          e.preventDefault();
          if (this.topExitAccum >= 68) {
            this.topExitAccum = 0;
            if (window.__OSCAR_DIRECTOR__) {
              window.__OSCAR_DIRECTOR__.exitJourneyToFootprints();
            } else if (typeof window.jumpToSection === 'function') {
              window.jumpToSection('sec-life');
            }
          }
          return;
        }

        this.topExitAccum = 0;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (Math.abs(primaryDelta) < 0.5) return;

        if (this.sense.active) this._endSpatialAwareness();
        this.cardManualPeek = false;

        const now = performance.now();
        const bossU = this.landmarks[this.landmarks.length - 1].progress;
        const atBoss = this.progress >= bossU - 0.015 && this.targetProgress >= bossU - 0.005;

        if (atBoss && primaryDelta > 0) {
          if (now - this.lastWheelTs > 500) this.bossFinaleAccum = 0;
          this.lastWheelTs = now;
          this.bossFinaleAccum += primaryDelta;
          if (this.bossFinaleAccum >= 75) {
            this.bossFinaleAccum = 0;
            this.openCredits();
          }
          return;
        }
        this.bossFinaleAccum = 0;

        const progressStep = clamp(primaryDelta * 0.00032, -0.075, 0.075);
        this.targetProgress = clamp(this.targetProgress + progressStep, 0, 1);

        if (now - this.lastWheelTs > 380) this.wheelBurstEnergy = 0;
        this.lastWheelTs = now;
        this.wheelBurstEnergy += Math.abs(primaryDelta);
        if (this.wheelBurstEnergy >= 230 && !this.boarRush.active) {
          this.wheelBurstEnergy = 0;
          this.rushToProgress(
            clamp(this.targetProgress + Math.sign(primaryDelta) * 0.095, 0, 1),
            { forceRush: true }
          );
        }
      },
      { passive: false }
    );

    this.dom.stageViewport.addEventListener(
      'touchstart',
      (e) => {
        if (!this._isInputActive() || this.credits.isOpen || e.touches.length !== 1) return;
        this.edgeSwipe = 0;
        this.touchStart = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY,
          t: performance.now(),
        };
      },
      { passive: true }
    );
    this.dom.stageViewport.addEventListener(
      'touchmove',
      (e) => {
        if (this.credits.isOpen || !this.touchStart || e.touches.length !== 1) return;
        const curX = e.touches[0].clientX;
        const curY = e.touches[0].clientY;
        const dx = this.touchStart.x - curX;
        const dy = this.touchStart.y - curY;
        const primary = Math.abs(dy) >= Math.abs(dx) ? dy : dx;
        if (Math.abs(dy) > Math.abs(dx) && !this.boarRush.active) {
          const edge = this.landmarks[this.landmarks.length - 1].progress;
          if (
            (dy < 0 && this.progress <= 0.014 && this.targetProgress <= 0.014) ||
            (dy > 0 && this.progress >= edge - 0.015 && this.targetProgress >= edge - 0.006)
          ) {
            this.edgeSwipe += dy;
            if (Math.abs(this.edgeSwipe) > 56) {
              this.touchStart = null;
              if (dy > 0) this.openCredits();
              else window.__OSCAR_DIRECTOR__?.exitJourneyToFootprints();
              return;
            }
          } else {
            this.edgeSwipe = 0;
          }
        }
        if (Math.abs(primary) > 2) {
          if (this.sense.active) this._endSpatialAwareness();
          this.targetProgress = clamp(this.targetProgress + primary * 0.00075, 0, 1);
          const nowTouch = performance.now();
          if (nowTouch - this.lastTouchBurstTs > 260) this.touchBurstEnergy = 0;
          this.lastTouchBurstTs = nowTouch;
          this.touchBurstEnergy += Math.abs(primary);
          if (this.touchBurstEnergy >= 96 && !this.boarRush.active) {
            this.touchBurstEnergy = 0;
            this.rushToProgress(
              clamp(this.targetProgress + Math.sign(primary) * 0.1, 0, 1),
              { forceRush: true }
            );
          }
          this.touchStart.x = curX;
          this.touchStart.y = curY;
        }
      },
      { passive: true }
    );
    this.dom.stageViewport.addEventListener(
      'touchend',
      () => {
        this.touchStart = null;
      },
      { passive: true }
    );

    window.addEventListener('keydown', (e) => {
      if (!this._isInputActive() || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }
      const target = e.target as HTMLElement | null;
      if (target?.closest('#floating-nav,[contenteditable=true]')) return;
      if (e.code === 'Space' && target?.closest('a,button')) return;
      if (
        !this.credits.isOpen &&
        !e.repeat &&
        ['ArrowUp', 'PageUp'].includes(e.key) &&
        this.progress <= 0.012 &&
        this.targetProgress <= 0.012
      ) {
        e.preventDefault();
        window.__OSCAR_DIRECTOR__?.exitJourneyToFootprints();
        return;
      }
      if (
        !this.credits.isOpen &&
        !e.repeat &&
        ['ArrowDown', 'PageDown'].includes(e.key) &&
        this.progress >= this.landmarks[this.landmarks.length - 1].progress - 0.014
      ) {
        e.preventDefault();
        this.openCredits();
        return;
      }
      if (!this.credits.isOpen && ['PageUp', 'PageDown'].includes(e.key)) {
        e.preventDefault();
        this.targetProgress = clamp(
          this.targetProgress + (e.key === 'PageDown' ? 0.16 : -0.16),
          0,
          1
        );
        return;
      }
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.key === 'Escape') {
        if (this.credits.isOpen) this.credits.close();
        else if (this.sense.active) this._endSpatialAwareness();
        else if (this.mobileStatsOpen) this._toggleMobileStats(false);
        return;
      }
      if (this.credits.isOpen) return;

      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        if (this.sense.active) this._endSpatialAwareness();
        else this.triggerSpatialAwareness(false);
        return;
      }
      if ((e.key === 'b' || e.key === 'B') && !e.repeat) {
        e.preventDefault();
        this.triggerBoarRushNext();
        return;
      }
      if (e.key >= '1' && e.key <= '6') {
        const idx = Number(e.key) - 1;
        if (idx < this.landmarks.length) this.rushToLandmark(idx);
        return;
      }
      if (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key)) {
        e.preventDefault();
        this.keysHeld.add(e.key);
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keysHeld.delete(e.key);
    });
  }

  private _toggleMobileStats(open: boolean): void {
    this.mobileStatsOpen = open;
    this.dom.pillarsDeck.classList.toggle('is-open', open);
    this.dom.statsMobileTrigger.setAttribute('aria-expanded', String(open));
  }

  handleResize(immediate: boolean): void {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const panH = this.config.panoramaHeight || 1259;

    const marginScale = vw < 768 ? 1.03 : 1.04;
    this.cam.baseScale = (vh / panH) * marginScale;
    this.vfx.resize(vw, vh);

    if (immediate) {
      this.cam.scale = this.cam.baseScale * this.cam.zoomMult;
      const target = this._computeCameraTargetOffset(this.cam.scale);
      this.cam.offsetX = target.x;
      this.cam.offsetY = target.y;
      this._applyCameraTransform();
    }
  }

  private _evaluateLandmarkProximity() {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < this.landmarks.length; i++) {
      const d = Math.abs(this.progress - this.landmarks[i].progress);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    const lm = this.landmarks[bestIdx];
    const r = lm.triggerRadius;
    const weight = 1 - smoothstep(r * 0.45, r * 1.45, bestDist);

    const enterThresh = r;
    const exitThresh = r + 0.014;
    const wasIn = this.inLandmarkZone;
    const nowIn = wasIn ? bestDist <= exitThresh : bestDist <= enterThresh;

    return { bestIdx, bestDist, lm, weight, nowIn };
  }

  private _computeTargetFocus(
    runnerX: number,
    runnerY: number,
    facing: number,
    nearestIdx: number,
    landmarkWeight: number,
    senseActive: boolean
  ) {
    const camCfg = this.config.camera;
    const panH = this.config.panoramaHeight || 1259;
    const scaleFactor = panH / 1200;

    const cruiseFx = runnerX + facing * 82 * scaleFactor;
    const cruiseFy = runnerY - 76 * scaleFactor;
    const cruiseRx = (camCfg.cruiseFocusRx ?? 370) * scaleFactor;
    const cruiseRy = (camCfg.cruiseFocusRy ?? 290) * scaleFactor;

    const lm = this.landmarks[nearestIdx];
    const fb = lm.focusBox;
    const minX = Math.min(fb.cx - fb.rx, runnerX - 115 * scaleFactor);
    const maxX = Math.max(fb.cx + fb.rx, runnerX + 115 * scaleFactor);
    const minY = Math.min(fb.cy - fb.ry, runnerY - 175 * scaleFactor);
    const maxY = Math.max(fb.cy + fb.ry, runnerY + 55 * scaleFactor);

    const lmFx = (minX + maxX) * 0.5;
    const lmFy = (minY + maxY) * 0.5;
    const lmRx = (maxX - minX) * 0.52;
    const lmRy = (maxY - minY) * 0.53;

    let fx = cruiseFx + (lmFx - cruiseFx) * landmarkWeight;
    let fy = cruiseFy + (lmFy - cruiseFy) * landmarkWeight;
    let rx = cruiseRx + (lmRx - cruiseRx) * landmarkWeight;
    let ry = cruiseRy + (lmRy - cruiseRy) * landmarkWeight;

    if (senseActive) {
      rx *= 1.95;
      ry *= 1.72;
    }

    return { fx, fy, rx, ry };
  }

  private _applyRackFocusMask(force = false): void {
    const { fx, fy, rx, ry } = this.focus;
    const maskStr = `radial-gradient(ellipse ${rx.toFixed(1)}px ${ry.toFixed(1)}px at ${fx.toFixed(1)}px ${fy.toFixed(1)}px, transparent 0%, transparent 46%, rgba(0, 0, 0, 0.36) 66%, rgba(0, 0, 0, 0.78) 84%, black 100%)`;
    if (force || maskStr !== this.lastMaskCss) {
      this.lastMaskCss = maskStr;
      this.dom.bokehWrap.style.maskImage = maskStr;
      this.dom.bokehWrap.style.webkitMaskImage = maskStr;
    }
  }

  private _computeCameraTargetOffset(
    scale: number,
    landmarkWeight = 0,
    nearestIdx = 0
  ): Point2D {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const panW = this.config.panoramaWidth || 4184;
    const panH = this.config.panoramaHeight || 1259;

    const lm = this.landmarks[nearestIdx];
    const focusX = lm
      ? this.runner.x +
        (lm.focusBox.cx * 0.62 + this.runner.x * 0.38 - this.runner.x) * landmarkWeight
      : this.runner.x;
    const focusY = lm
      ? this.runner.y - 110 + (lm.focusBox.cy - (this.runner.y - 110)) * landmarkWeight * 0.68
      : this.runner.y - 110;

    const isDesktop = vw >= 860;
    const cardOpen = this.inLandmarkZone || this.cardManualPeek;
    const dockRight = Boolean(lm && lm.cardDock === 'right');
    let screenAnchorX = vw * 0.5;
    if (isDesktop && cardOpen) {
      screenAnchorX = dockRight ? vw * 0.36 : vw * 0.58;
    }
    const screenAnchorY = isDesktop ? vh * 0.5 : vh * 0.56;

    const scaledW = panW * scale;
    const scaledH = panH * scale;
    const minX = Math.min(0, vw - scaledW);
    const minY = Math.min(0, vh - scaledH);

    const rawX = screenAnchorX - focusX * scale + this.cam.parallaxX;
    const rawY = screenAnchorY - focusY * scale + this.cam.parallaxY;

    return {
      x: clamp(rawX, minX, 0),
      y: clamp(rawY, minY, 0),
    };
  }

  private _applyCameraTransform(): void {
    const ox = this.cam.offsetX + this.cam.shakeX;
    const oy = this.cam.offsetY + this.cam.shakeY;
    this.dom.worldRig.style.transform = `translate3d(${ox.toFixed(2)}px, ${oy.toFixed(2)}px, 0) scale(${this.cam.scale.toFixed(5)})`;
  }

  private _updateRunnerDom(): void {
    const { x, y, liftY, leanDeg, visualFacing, squashX, squashY } = this.runner;
    const useSense = this.runner.poseMode === 'sense' && this.runner.hasSenseSprite;
    const activeCfg = useSense ? this.config.senseSprite : this.config.runner;
    const naturalDir = activeCfg.naturalFacing === 'left' ? -1 : 1;
    const flipX = visualFacing * naturalDir;

    const shadowScale = clamp(1 - liftY / 170, 0.48, 1.18) * (useSense ? 1.24 : 0.92);
    const shadowOpacity = clamp(0.68 - liftY / 210, 0.22, 0.78);
    this.dom.runnerShadow.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) translate(-50%, -50%) scale(${shadowScale.toFixed(3)}, ${(shadowScale * 0.88).toFixed(3)})`;
    this.dom.runnerShadow.style.opacity = shadowOpacity.toFixed(3);

    const footOffX = -activeCfg.footAnchor.x * activeCfg.width;
    const footOffY = -activeCfg.footAnchor.y * activeCfg.height;
    const drawY = y - liftY;
    this.dom.runnerActor.style.transform =
      `translate3d(${(x + footOffX).toFixed(2)}px, ${(drawY + footOffY).toFixed(2)}px, 0) ` +
      `rotate(${leanDeg.toFixed(2)}deg) ` +
      `scaleX(${(flipX * squashX).toFixed(4)}) scaleY(${squashY.toFixed(4)})`;
  }

  private _loop(ts: number): void {
    this.rafId = null;
    if (document.hidden || (!this.isChapterActive && !this.isInViewport && !this.credits.isOpen)) {
      return;
    }
    const targetFps = this.reducedMotion ? 30 : getFinEdition().fps;
    if (this.lastFrameTs && ts - this.lastFrameTs < 1000 / targetFps - 1) {
      this.rafId = requestAnimationFrame((nextTs) => this._loop(nextTs));
      return;
    }
    if (!this.lastFrameTs) this.lastFrameTs = ts;
    const rawDtMs = ts - this.lastFrameTs;
    const dt = Math.min(0.05, Math.max(0.001, rawDtMs / 1000));
    this.lastFrameTs = ts;

    if (rawDtMs > 0 && rawDtMs < 160) {
      this.frameDeltasMs.push(rawDtMs);
      if (this.frameDeltasMs.length > 360) this.frameDeltasMs.shift();
    }

    const nowSec = ts / 1000;

    if (!this.credits.isOpen) {
      this._stepKeyboard(dt);
      this._stepRunnerPhysics(dt, nowSec);
      this._stepSpatialAwareness(ts);
      this._stepCameraAndFocus(dt);
      this._updateRunnerDom();

      this.vfx.renderBoard(dt, nowSec, this.cam, {
        rackFocusEnabled: this.rackFocusEnabled,
        focusEllipse: this.focus,
      });
    } else {
      this.credits.tick(dt);
      this.vfx.renderCinema(dt, nowSec, true);
    }

    this.rafId = requestAnimationFrame((nextTs) => this._loop(nextTs));
  }

  private _stepKeyboard(dt: number): void {
    if (!this.keysHeld.size) return;
    let dir = 0;
    if (this.keysHeld.has('ArrowRight') || this.keysHeld.has('ArrowDown')) dir += 1;
    if (this.keysHeld.has('ArrowLeft') || this.keysHeld.has('ArrowUp')) dir -= 1;
    if (dir !== 0) {
      if (this.sense.active) this._endSpatialAwareness();
      this.targetProgress = clamp(this.targetProgress + dir * 0.19 * dt, 0, 1);
    }
  }

  private _stepRunnerPhysics(dt: number, nowSec: number): void {
    const prevU = this.progress;
    const diff = this.targetProgress - this.progress;

    if (this.boarRush.active) {
      const dist = Math.abs(diff);
      if (dist < 0.0022) {
        this.progress = this.targetProgress;
        this.progressVel = 0;
        this._endBoarRush();
      } else {
        const dir = Math.sign(diff);
        const desiredVel = dir * clamp(dist * 3.6 + 0.14, 0.16, 0.56);
        this.progressVel += (desiredVel - this.progressVel) * (1 - Math.exp(-dt * 12));
        this.progress = clamp(this.progress + this.progressVel * dt, 0, 1);
        if (Math.sign(this.targetProgress - this.progress) !== dir) {
          this.progress = this.targetProgress;
          this.progressVel = 0;
          this._endBoarRush();
        }
      }
    } else {
      const followRate = this.reducedMotion ? 22 : 9.2;
      const step = diff * (1 - Math.exp(-dt * followRate));
      this.progress = clamp(this.progress + step, 0, 1);
      this.progressVel = (this.progress - prevU) / dt;
      if (Math.abs(this.targetProgress - this.progress) < 0.00015) {
        this.progress = this.targetProgress;
        this.progressVel = 0;
      }
    }

    const prevX = this.runner.x;
    const sample = this.spline.sample(this.progress);
    const deltaDistPx = Math.abs(this.progress - prevU) * this.spline.totalLength;
    const speedPxPerSec = deltaDistPx / dt;
    const worldDx = sample.x - prevX;

    this.runner.x = sample.x;
    this.runner.y = sample.y;
    this.runner.speedPxPerSec = speedPxPerSec;

    if (Math.abs(worldDx) > 0.65) {
      this.runner.facing = worldDx >= 0 ? 1 : -1;
    } else if (Math.abs(this.progressVel) > 0.005) {
      this.runner.facing = this.progressVel >= 0 ? 1 : -1;
    }
    this.runner.visualFacing +=
      (this.runner.facing - this.runner.visualFacing) * (1 - Math.exp(-dt * 18));
    if (Math.abs(this.runner.visualFacing) < 0.08) {
      this.runner.visualFacing = this.runner.facing * 0.08;
    }

    const wantSensePose =
      this.runner.hasSenseSprite &&
      (this.sense.active ||
        (!this.boarRush.active &&
          this.inLandmarkZone &&
          speedPxPerSec <= 28 &&
          Math.abs(this.targetProgress - this.progress) < 0.004));
    const targetPose = wantSensePose ? 'sense' : 'run';
    if (targetPose !== this.runner.poseMode) {
      this._applyActiveSpriteBox(wantSensePose);
    }

    let bridgeVaultLift = 0;
    let activeBridge: ResolvedBridge | null = null;
    for (const br of this.bridges) {
      if (this.progress >= br.startU && this.progress <= br.endU) {
        activeBridge = br;
        const t = clamp((this.progress - br.startU) / Math.max(1e-5, br.endU - br.startU), 0, 1);
        const archSin = Math.sin(t * Math.PI);
        bridgeVaultLift = (this.boarRush.active ? br.rushVaultLiftPx || 44 : 8) * archSin;
        break;
      }
    }

    if (this.runner.onBridgeId && (!activeBridge || activeBridge.id !== this.runner.onBridgeId)) {
      if (this.boarRush.active || speedPxPerSec > 420) {
        this.metrics.bridgeVaultCount++;
        if (!this.reducedMotion) {
          this.cam.shakeAmp = 2.6;
          this.cam.shakeTime = 0;
          this.vfx.spawnBridgeLandingShock(sample.x, sample.y, this.runner.facing, this.progress);
        }
      }
    }
    this.runner.onBridgeId = activeBridge ? activeBridge.id : null;

    const speedNorm = clamp(speedPxPerSec / 650, 0, 1.6);
    if (speedPxPerSec > 18 && !this.sense.active) {
      this.runner.stridePhase += deltaDistPx * 0.056;
      const strideSin = Math.abs(Math.sin(this.runner.stridePhase));
      const strideLift =
        strideSin * (this.boarRush.active ? 20 : 12) * Math.min(1, speedNorm * 1.4);
      this.runner.liftY = strideLift + bridgeVaultLift;

      const targetLean =
        this.runner.facing *
        (speedNorm * (this.boarRush.active ? 11.5 : 7.5) +
          Math.sin(this.runner.stridePhase * 2) * 1.6);
      this.runner.leanDeg += (targetLean - this.runner.leanDeg) * (1 - Math.exp(-dt * 14));

      this.runner.squashX = 1 + (0.5 - strideSin) * 0.045 * Math.min(1, speedNorm);
      this.runner.squashY = 1 - (0.5 - strideSin) * 0.05 * Math.min(1, speedNorm);

      const stepIdx = Math.floor(this.runner.stridePhase / Math.PI);
      if (stepIdx !== this.runner.lastStepIndex) {
        this.runner.lastStepIndex = stepIdx;
        if (!this.reducedMotion) {
          this.vfx.spawnFootstepDust(
            sample.x,
            sample.y,
            this.runner.facing,
            this.progress,
            this.boarRush.active
          );
        }
      }
    } else {
      if (this.runner.easterBounce > 0.01) {
        this.runner.easterBounce = Math.max(0, this.runner.easterBounce - dt * 2.6);
      }
      const bounceLift = Math.sin(this.runner.easterBounce * Math.PI) * 28;
      const breathe = this.reducedMotion ? 0 : Math.sin(nowSec * 2.6) * 1.6;
      this.runner.liftY = bounceLift + bridgeVaultLift;
      this.runner.leanDeg += (0 - this.runner.leanDeg) * (1 - Math.exp(-dt * 12));
      this.runner.squashX = 1 + breathe * 0.005;
      this.runner.squashY = 1 - breathe * 0.007;
    }

    // Continuous local behind-runner lightning trail, compact slash sparks & snout steam during Boar Rush or high-speed sprint
    if (!this.reducedMotion && !this.sense.active) {
      if (this.boarRush.active) {
        if (!this.boarRush.ribbon) {
          this.boarRush.ribbon = this.vfx.startBladeRibbon();
        }
        const trailX = this.runner.x - this.runner.facing * 18;
        const trailY = this.runner.y - this.runner.liftY - 72;
        this.vfx.pushBladeRibbonPoint(
          this.boarRush.ribbon,
          trailX,
          trailY,
          this.runner.facing,
          speedNorm
        );
        if (Math.random() < dt * 15) {
          this.vfx.spawnSlashSparks(trailX, trailY, this.runner.facing, 2);
        }
        this.boarRush.steamCooldown -= dt;
        if (this.boarRush.steamCooldown <= 0) {
          this.boarRush.steamCooldown = 0.11;
          const nostrils = this._getNostrilWorldPositions();
          this.vfx.spawnSnoutSteam(nostrils.left, nostrils.right, this.runner.facing, 1.05);
        }
        if (this.fastRunRibbon) {
          this.fastRunRibbon.active = false;
          this.fastRunRibbon = null;
        }
      } else if (speedPxPerSec >= 340) {
        if (!this.fastRunRibbon) {
          this.fastRunRibbon = this.vfx.startBladeRibbon();
        }
        const trailX = this.runner.x - this.runner.facing * 18;
        const trailY = this.runner.y - this.runner.liftY - 72;
        this.vfx.pushBladeRibbonPoint(
          this.fastRunRibbon,
          trailX,
          trailY,
          this.runner.facing,
          speedNorm
        );
        if (Math.random() < dt * 8) {
          this.vfx.spawnSlashSparks(trailX, trailY, this.runner.facing, 1);
        }
        this.fastRunSteamCooldown -= dt;
        if (this.fastRunSteamCooldown <= 0) {
          this.fastRunSteamCooldown = 0.22;
          const nostrils = this._getNostrilWorldPositions();
          this.vfx.spawnSnoutSteam(nostrils.left, nostrils.right, this.runner.facing, 0.86);
        }
      } else if (this.fastRunRibbon) {
        this.fastRunRibbon.active = false;
        this.fastRunRibbon = null;
        this.fastRunSteamCooldown = 0;
      }
    } else if (this.fastRunRibbon) {
      this.fastRunRibbon.active = false;
      this.fastRunRibbon = null;
    }
  }

  private _stepSpatialAwareness(nowMs: number): void {
    if (!this.sense.active) return;

    const elapsedSec = Math.max(0, (nowMs - this.sense.startedAt) / 1000);
    const maxSpan = Math.max(this.config.panoramaWidth || 4184, 3600);
    const leadR = 80 + clamp(elapsedSec / 0.85, 0, 1) * maxSpan;
    this.landmarks.forEach((lm, idx) => {
      const dist = Math.hypot(
        lm.trailPos.x - this.sense.originX,
        lm.trailPos.y - this.sense.originY
      );
      if (dist <= leadR + 80) {
        if (!this.sense.sensedIds.has(lm.id)) {
          this.sense.sensedIds.add(lm.id);
          this.flagButtons[idx]?.classList.add('is-sensed');
        }
      }
    });

    if (!this.sense.holding && nowMs >= this.sense.expiresAt) {
      this._endSpatialAwareness();
    }
  }

  private _stepCameraAndFocus(dt: number): void {
    const prox = this._evaluateLandmarkProximity();

    const zoneChanged =
      prox.nowIn !== this.inLandmarkZone ||
      (prox.nowIn && prox.bestIdx !== this.activeLandmarkIndex);
    this.inLandmarkZone = prox.nowIn;
    if (prox.nowIn) {
      this.activeLandmarkIndex = prox.bestIdx;
      this.cardManualPeek = false;
      this._flipCardToStage(prox.bestIdx);
      this.lastAutoSensedLandmarkIdx = prox.bestIdx;
    }

    const cruiseZoom = this.config.camera.cruiseZoom ?? 1.02;
    let targetZoomMult = cruiseZoom + (prox.lm.cameraZoom - cruiseZoom) * prox.weight;
    if (this.sense.active) {
      targetZoomMult = Math.min(targetZoomMult, 1.02);
    }
    const zoomAlpha = 1 - Math.exp(-dt * (this.reducedMotion ? 20 : 6.2));
    this.cam.zoomMult += (targetZoomMult - this.cam.zoomMult) * zoomAlpha;
    this.cam.scale = this.cam.baseScale * this.cam.zoomMult;

    const pAlpha = 1 - Math.exp(-dt * 5.2);
    this.cam.parallaxX += (this.cam.targetParallaxX - this.cam.parallaxX) * pAlpha;
    this.cam.parallaxY += (this.cam.targetParallaxY - this.cam.parallaxY) * pAlpha;

    const targetOff = this._computeCameraTargetOffset(this.cam.scale, prox.weight, prox.bestIdx);
    const camTrackRate = this.reducedMotion ? 20 : this.boarRush.active ? 11.8 : 6.4;
    const camAlpha = 1 - Math.exp(-dt * camTrackRate);
    this.cam.offsetX += (targetOff.x - this.cam.offsetX) * camAlpha;
    this.cam.offsetY += (targetOff.y - this.cam.offsetY) * camAlpha;
    this.cam.progressU = this.progress;

    if (this.cam.shakeAmp > 0.05) {
      this.cam.shakeTime += dt;
      const decay = Math.exp(-this.cam.shakeTime * 13.5);
      const curAmp = this.cam.shakeAmp * decay;
      if (curAmp < 0.06) {
        this.cam.shakeAmp = 0;
        this.cam.shakeX = 0;
        this.cam.shakeY = 0;
      } else {
        this.cam.shakeX = Math.sin(this.cam.shakeTime * 54) * curAmp;
        this.cam.shakeY = Math.cos(this.cam.shakeTime * 68) * curAmp * 0.85;
      }
    } else {
      this.cam.shakeX = 0;
      this.cam.shakeY = 0;
    }

    this._applyCameraTransform();

    const targetFocus = this._computeTargetFocus(
      this.runner.x,
      this.runner.y,
      this.runner.facing,
      prox.bestIdx,
      prox.weight,
      this.sense.active
    );
    const fAlpha = 1 - Math.exp(-dt * (this.reducedMotion ? 20 : 5.8));
    this.focus.fx += (targetFocus.fx - this.focus.fx) * fAlpha;
    this.focus.fy += (targetFocus.fy - this.focus.fy) * fAlpha;
    this.focus.rx += (targetFocus.rx - this.focus.rx) * fAlpha;
    this.focus.ry += (targetFocus.ry - this.focus.ry) * fAlpha;
    this._applyRackFocusMask(false);

    if (zoneChanged || Math.abs(this.progressVel) > 0.0005) {
      this._syncHudState();
    }
  }

  getState() {
    const snout = this._getSnoutWorldPos();
    return {
      progress: Number(this.progress.toFixed(4)),
      targetProgress: Number(this.targetProgress.toFixed(4)),
      runnerPos: {
        x: Math.round(this.runner.x),
        y: Math.round(this.runner.y),
        liftY: Number(this.runner.liftY.toFixed(1)),
      },
      snoutWorldPos: { x: Math.round(snout.x), y: Math.round(snout.y) },
      facing: this.runner.facing,
      speedPxPerSec: Math.round(this.runner.speedPxPerSec),
      activeLandmarkIndex: this.activeLandmarkIndex,
      activeLandmarkId: this.stages[this.activeLandmarkIndex]?.id || null,
      inLandmarkZone: this.inLandmarkZone,
      cardVisible: this.inLandmarkZone || this.cardManualPeek,
      rackFocusEnabled: this.rackFocusEnabled,
      bokehBlurPx: this.config.camera.bokehBlurPx,
      focusEllipse: {
        fx: Math.round(this.focus.fx),
        fy: Math.round(this.focus.fy),
        rx: Math.round(this.focus.rx),
        ry: Math.round(this.focus.ry),
      },
      bokehMaskCss: this.lastMaskCss,
      cameraZoom: Number(this.cam.zoomMult.toFixed(3)),
      cameraScale: Number(this.cam.scale.toFixed(4)),
      isBoarRushing: this.boarRush.active,
      isSensing: this.sense.active,
      sensedLandmarks: Array.from(this.sense.sensedIds),
      usingSenseSprite: this.runner.poseMode === 'sense' && this.runner.hasSenseSprite,
      poseMode: this.runner.poseMode,
      lang: this.lang,
      creditsOpen: this.credits.isOpen,
      creditsScrollTop: Math.round(this.dom.cinemaScrollFrame.scrollTop),
      mobileStatsOpen: this.mobileStatsOpen,
      assetsLoaded: this.assetsLoaded,
      rafRunning: this.rafId !== null,
      metrics: {
        ...this.metrics,
        ...this.vfx.stats,
      },
    };
  }

  getLandmarks() {
    return this.landmarks.map((lm) => ({
      id: lm.id,
      progress: Number(lm.progress.toFixed(4)),
      trailPos: { x: Math.round(lm.trailPos.x), y: Math.round(lm.trailPos.y) },
      focusBox: lm.focusBox,
    }));
  }

  getFrameStats() {
    if (!this.frameDeltasMs.length) return { samples: 0, avgMs: 0, p95Ms: 0 };
    const sorted = [...this.frameDeltasMs].sort((a, b) => a - b);
    const avg = sorted.reduce((a, b) => a + b, 0) / sorted.length;
    const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
    return {
      samples: sorted.length,
      avgMs: Number(avg.toFixed(2)),
      p95Ms: Number(p95.toFixed(2)),
    };
  }
}
