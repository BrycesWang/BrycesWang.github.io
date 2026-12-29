/**
 * 01 Atelier — Live In-Room Spatial Prop FX Layer:
 * Runs inside the chapter-gated main frame loop (zero extra rAF loops).
 * - Desk Hardcover: warm gilt fore-edge sheen, page-edge striations, braided silk ribbon
 * - Walnut Turntable: physical angular inertia, fixed room-light anisotropic specular lobes,
 *   rotating colored label, articulated gimbaled brass tonearm, amber strobe LED
 * - 16mm Projector: dual 5-spoke perforated reels, continuous 16mm celluloid film ribbon with
 *   marching perforations, meshing brass sprocket gears, optical glass bloom + aligned beam cone
 */

import type { AtelierConfig, AtelierMood } from '../../../data/atelier';
import { getFinEdition } from '../runtime';
import type { AtelierCameraSystem } from './engine';

export type ProjectorPhase = 'idle' | 'loading' | 'playing' | 'paused';

export class AtelierPropFxLayer {
  canvas: HTMLCanvasElement | null;
  ctx: CanvasRenderingContext2D | null;
  config: AtelierConfig;
  fx: AtelierConfig['propFx'];
  dpr: number;

  vinylPlaying = false;
  vinylAngle = 0;
  armProgress = 0;

  projectorState: ProjectorPhase = 'idle';
  reelAngleLeft = 0;
  reelAngleRight = 0;
  lensGlow = 0;
  reducedMotion = false;

  private _mood: AtelierMood = 'day';
  private _vinylColor = '#C98A4B';
  private _bookOpen = false;
  private _vinylVel = 0;
  private _projVel = 0;
  private _filmPhase = 0;

  constructor(canvasEl: HTMLCanvasElement | null, config: AtelierConfig) {
    this.canvas = canvasEl;
    this.ctx = canvasEl ? canvasEl.getContext('2d') : null;
    this.config = config;
    this.fx = config.propFx;
    this.dpr = getFinEdition().pixelRatio();
  }

  setReducedMotion(flag: boolean): void {
    this.reducedMotion = Boolean(flag);
  }

  setVinylPlaying(playing: boolean): void {
    this.vinylPlaying = Boolean(playing);
  }

  setProjectorState(state: ProjectorPhase): void {
    this.projectorState = state || 'idle';
  }

  setAtelierMood(mood: AtelierMood): void {
    this._mood = mood || 'day';
  }

  setVinylLabelColor(color: string): void {
    this._vinylColor = color || '#C98A4B';
  }

  setBookState(open: boolean): void {
    this._bookOpen = Boolean(open);
  }

  isBookOpen(): boolean {
    return this._bookOpen;
  }

  resize(vw: number, vh: number): void {
    if (!this.canvas) return;
    this.dpr = getFinEdition().pixelRatio();
    const pw = Math.max(2, Math.floor(vw * this.dpr));
    const ph = Math.max(2, Math.floor(vh * this.dpr));
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = pw;
      this.canvas.height = ph;
    }
  }

  updateAndRender(dt: number, camera: AtelierCameraSystem): void {
    if (!this.ctx || !this.fx || !camera || !this.canvas) return;
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Physical angular inertia for in-room turntable platter (33 1/3 RPM = 3.49 rad/s)
    const armGoal = this.vinylPlaying ? 1 : 0;
    this.armProgress += (armGoal - this.armProgress) * (1 - Math.exp(-safeDt * 6.0));
    const targetVSpeed = this.vinylPlaying ? 3.49 : 0;
    this._vinylVel +=
      (targetVSpeed - this._vinylVel) * (1 - Math.exp(-safeDt * (this.vinylPlaying ? 4.8 : 3.2)));
    if (!this.reducedMotion && this._vinylVel > 0.01) {
      this.vinylAngle = (this.vinylAngle + safeDt * this._vinylVel) % (Math.PI * 2);
    }

    // Physical inertia for in-room 16mm dual reels + sprockets + shutter
    const projRunning = this.projectorState === 'playing' || this.projectorState === 'loading';
    const lensGoal =
      this.projectorState === 'playing' ? 1 : this.projectorState === 'loading' ? 0.38 : 0;
    this.lensGlow += (lensGoal - this.lensGlow) * (1 - Math.exp(-safeDt * 7.2));
    const targetPSpeed =
      this.projectorState === 'playing' ? 1 : this.projectorState === 'loading' ? 0.45 : 0;
    this._projVel +=
      (targetPSpeed - this._projVel) * (1 - Math.exp(-safeDt * (projRunning ? 5.2 : 3.8)));
    if (!this.reducedMotion && this._projVel > 0.008) {
      this.reelAngleLeft = (this.reelAngleLeft + safeDt * 3.1 * this._projVel) % (Math.PI * 2);
      this.reelAngleRight = (this.reelAngleRight + safeDt * 2.55 * this._projVel) % (Math.PI * 2);
      this._filmPhase = (this._filmPhase + safeDt * 28 * this._projVel) % 1000;
    }

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    this._drawBookInRoom(ctx, camera);
    if (this.fx.vinyl) this._drawVinylInRoom(ctx, camera, this.fx.vinyl);
    if (this.fx.projector) this._drawProjectorInRoom(ctx, camera, this.fx.projector);

    ctx.restore();
  }

  private _drawBookInRoom(ctx: CanvasRenderingContext2D, camera: AtelierCameraSystem): void {
    const m = this._mood || 'day';
    const p1 = camera.worldToScreen(0.036, 0.656);
    const p2 = camera.worldToScreen(0.114, 0.659);
    const p3 = camera.worldToScreen(0.113, 0.674);
    const p4 = camera.worldToScreen(0.035, 0.67);
    const span = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    if (span < 16) return;

    ctx.save();
    const warm = m === 'night' ? 0.34 : m === 'dusk' ? 0.28 : 0.16;
    const g = ctx.createLinearGradient(p1.x, p1.y, p2.x, p2.y);
    g.addColorStop(0, `rgba(255,226,162,${warm})`);
    g.addColorStop(0.55, `rgba(248,225,180,${warm * 0.45})`);
    g.addColorStop(1, 'rgba(220,188,132,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(p3.x, p3.y);
    ctx.lineTo(p4.x, p4.y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = `rgba(110,74,42,${m === 'night' ? 0.24 : 0.18})`;
    ctx.lineWidth = 0.7;
    for (let k = 1; k <= 3; k++) {
      const f = k / 4;
      ctx.beginPath();
      ctx.moveTo(p1.x + (p4.x - p1.x) * f, p1.y + (p4.y - p1.y) * f);
      ctx.lineTo(p2.x + (p3.x - p2.x) * f, p2.y + (p3.y - p2.y) * f);
      ctx.stroke();
    }

    const rx = p1.x + (p2.x - p1.x) * 0.72;
    const ry = p1.y + (p2.y - p1.y) * 0.72 + 1;
    const rw = Math.max(3.2, span * 0.048);
    const rh = Math.max(9, span * 0.14);
    ctx.fillStyle = m === 'night' ? '#7b2920' : '#963427';
    ctx.shadowColor = 'rgba(18,8,4,0.45)';
    ctx.shadowBlur = 3;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + rw, ry + 0.5);
    ctx.lineTo(rx + rw * 0.8, ry + rh);
    ctx.lineTo(rx + rw * 0.35, ry + rh * 0.8);
    ctx.lineTo(rx - rw * 0.15, ry + rh * 0.96);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private _drawVinylInRoom(
    ctx: CanvasRenderingContext2D,
    camera: AtelierCameraSystem,
    v: AtelierConfig['propFx']['vinyl']
  ): void {
    const c = camera.worldToScreen(v.center.x, v.center.y);
    const edgeX = camera.worldToScreen(v.center.x + v.radii.x, v.center.y);
    const edgeY = camera.worldToScreen(v.center.x, v.center.y + v.radii.y);
    const rx = Math.max(5, Math.abs(edgeX.x - c.x));
    const ry = Math.max(2, Math.abs(edgeY.y - c.y));
    const vel = this._vinylVel;
    const active = this.vinylPlaying || vel > 0.02 || this.armProgress > 0.02;

    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(1, ry / rx);

    ctx.strokeStyle = active ? 'rgba(232,205,155,0.42)' : 'rgba(218,195,152,0.18)';
    ctx.lineWidth = Math.max(1, rx * 0.035);
    ctx.beginPath();
    ctx.arc(0, 0, rx * 0.98, 0, Math.PI * 2);
    ctx.stroke();

    if (active) {
      ctx.fillStyle = 'rgba(14,12,11,0.34)';
      ctx.beginPath();
      ctx.arc(0, 0, rx * 0.92, 0, Math.PI * 2);
      ctx.fill();

      const wobble = this.reducedMotion ? 0 : Math.sin(this.vinylAngle * 2) * 0.05;
      ctx.save();
      ctx.rotate(-0.42 + wobble);
      const lobe = ctx.createRadialGradient(0, 0, rx * 0.24, 0, 0, rx * 0.94);
      lobe.addColorStop(0, 'rgba(255,234,192,0)');
      lobe.addColorStop(0.58, 'rgba(255,232,188,0.28)');
      lobe.addColorStop(0.85, 'rgba(255,220,162,0.18)');
      lobe.addColorStop(1, 'rgba(255,220,162,0)');
      ctx.fillStyle = lobe;
      for (const a0 of [-0.36, Math.PI - 0.32]) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, rx * 0.92, a0, a0 + 0.68);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      ctx.save();
      ctx.rotate(this.vinylAngle);
      ctx.fillStyle = this._vinylColor || '#B87643';
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(0, 0, rx * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = '#F7DFB0';
      ctx.beginPath();
      ctx.arc(rx * 0.18, 0, Math.max(1, rx * 0.045), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = '#F1D498';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.2, rx * 0.055), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (active) {
      const piv = camera.worldToScreen(v.armPivot.x, v.armPivot.y);
      const restTipX = piv.x + rx * 0.14;
      const restTipY = piv.y + ry * 2.3;
      const playTipX = c.x + rx * 0.56;
      const playTipY = c.y + ry * 0.12;
      const tipX = restTipX + (playTipX - restTipX) * this.armProgress;
      const tipY = restTipY + (playTipY - restTipY) * this.armProgress;
      const dx = tipX - piv.x;
      const dy = tipY - piv.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      const ux = dx / len;
      const uy = dy / len;

      ctx.save();
      ctx.strokeStyle = 'rgba(14,8,4,0.42)';
      ctx.lineWidth = Math.max(2, rx * 0.075);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(piv.x, piv.y + 3);
      ctx.lineTo(tipX, tipY + 3.5);
      ctx.stroke();

      ctx.strokeStyle = '#332820';
      ctx.lineWidth = Math.max(3, rx * 0.11);
      ctx.beginPath();
      ctx.moveTo(piv.x - ux * rx * 0.18, piv.y - uy * rx * 0.18);
      ctx.lineTo(piv.x - ux * rx * 0.04, piv.y - uy * rx * 0.04);
      ctx.stroke();

      ctx.strokeStyle = '#E8C582';
      ctx.lineWidth = Math.max(1.6, rx * 0.058);
      ctx.beginPath();
      ctx.moveTo(piv.x, piv.y);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      ctx.fillStyle = '#D7AF69';
      ctx.strokeStyle = '#392516';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(piv.x, piv.y, Math.max(2.6, rx * 0.095), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#241D18';
      ctx.beginPath();
      ctx.arc(tipX, tipY, Math.max(1.8, rx * 0.06), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const led = camera.worldToScreen(v.center.x + 0.043, v.center.y + 0.014);
      ctx.save();
      const lg = ctx.createRadialGradient(led.x, led.y, 0.5, led.x, led.y, Math.max(4, rx * 0.16));
      lg.addColorStop(0, 'rgba(255,212,124,0.95)');
      lg.addColorStop(1, 'rgba(255,168,68,0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(led.x, led.y, Math.max(4, rx * 0.16), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private _drawProjectorInRoom(
    ctx: CanvasRenderingContext2D,
    camera: AtelierCameraSystem,
    p: AtelierConfig['propFx']['projector']
  ): void {
    const vel = this._projVel;
    const running =
      this.projectorState === 'playing' ||
      this.projectorState === 'loading' ||
      vel > 0.01 ||
      this.lensGlow > 0.02;

    if (running) {
      p.reels.forEach((reel, idx) => {
        const c = camera.worldToScreen(reel.center.x, reel.center.y);
        const ex = camera.worldToScreen(reel.center.x + reel.radii.x, reel.center.y);
        const ey = camera.worldToScreen(reel.center.x, reel.center.y + reel.radii.y);
        const rx = Math.max(4, Math.abs(ex.x - c.x));
        const ry = Math.max(4, Math.abs(ey.y - c.y));
        const ang = idx === 0 ? this.reelAngleLeft : this.reelAngleRight;
        const tilt = ((reel.tiltDeg || 0) * Math.PI) / 180;

        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(tilt);
        ctx.scale(rx / ry, 1);

        ctx.strokeStyle = `rgba(244,224,182,${(0.24 + this.lensGlow * 0.28).toFixed(3)})`;
        ctx.lineWidth = Math.max(1.5, ry * 0.045);
        ctx.beginPath();
        ctx.arc(0, 0, ry * 0.94, 0, Math.PI * 2);
        ctx.stroke();

        ctx.rotate(ang);
        ctx.strokeStyle = `rgba(250,231,188,${(0.38 + this.lensGlow * 0.34).toFixed(3)})`;
        ctx.lineWidth = Math.max(2, ry * 0.085);
        ctx.lineCap = 'round';
        for (let s = 0; s < 5; s++) {
          const a = (s * Math.PI * 2) / 5;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * ry * 0.24, Math.sin(a) * ry * 0.24);
          ctx.lineTo(Math.cos(a) * ry * 0.88, Math.sin(a) * ry * 0.88);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255,238,196,0.82)';
        ctx.beginPath();
        ctx.arc(0, 0, ry * 0.16, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      const fTop = camera.worldToScreen(0.886, 0.345);
      const gTop = camera.worldToScreen(0.892, 0.378);
      const gate = camera.worldToScreen(0.886, 0.415);
      const gBot = camera.worldToScreen(0.922, 0.432);
      const tTop = camera.worldToScreen(0.938, 0.346);

      ctx.save();
      ctx.strokeStyle = 'rgba(24,18,14,0.85)';
      ctx.lineWidth = Math.max(2, 2.6 * camera.camZoom);
      ctx.beginPath();
      ctx.moveTo(fTop.x, fTop.y);
      ctx.quadraticCurveTo(gTop.x - 4, gTop.y, gate.x, gate.y);
      ctx.quadraticCurveTo(gBot.x - 2, gBot.y + 5, gBot.x, gBot.y);
      ctx.lineTo(tTop.x, tTop.y);
      ctx.stroke();

      ctx.strokeStyle = `rgba(235,204,142,${(0.55 + this.lensGlow * 0.35).toFixed(3)})`;
      ctx.lineWidth = Math.max(1, 1.3 * camera.camZoom);
      ctx.setLineDash([2.5, 4.5]);
      ctx.lineDashOffset = -this._filmPhase;
      ctx.stroke();
      ctx.setLineDash([]);

      const gears: Array<[{ x: number; y: number }, number]> = [
        [gTop, 1],
        [gBot, -1.25],
      ];
      for (const [gp, dir] of gears) {
        const gr = Math.max(4, 6.2 * camera.camZoom);
        ctx.save();
        ctx.translate(gp.x, gp.y);
        ctx.rotate(this.reelAngleLeft * 2.2 * dir);
        ctx.strokeStyle = 'rgba(232,192,118,0.82)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, gr, 0, Math.PI * 2);
        ctx.stroke();
        for (let t = 0; t < 8; t++) {
          const a = (t * Math.PI * 2) / 8;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * gr * 0.35, Math.sin(a) * gr * 0.35);
          ctx.lineTo(Math.cos(a) * gr * 1.18, Math.sin(a) * gr * 1.18);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();
    }

    const lp = camera.worldToScreen(p.lens.x, p.lens.y);
    if (this.lensGlow > 0.03) {
      const tgt = camera.worldToScreen(0.28, 0.422);
      const spreadY = Math.max(48, camera.vh * 0.22);
      const flicker = this.reducedMotion ? 1 : 0.92 + 0.08 * Math.sin(performance.now() * 0.048);

      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const bg = ctx.createLinearGradient(lp.x, lp.y, tgt.x, tgt.y);
      bg.addColorStop(0, `rgba(255,244,208,${(0.42 * this.lensGlow * flicker).toFixed(3)})`);
      bg.addColorStop(0.28, `rgba(255,222,152,${(0.18 * this.lensGlow * flicker).toFixed(3)})`);
      bg.addColorStop(1, 'rgba(255,208,128,0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(lp.x, lp.y - 6 * camera.camZoom);
      ctx.lineTo(tgt.x, tgt.y - spreadY);
      ctx.lineTo(tgt.x, tgt.y + spreadY);
      ctx.lineTo(lp.x, lp.y + 6 * camera.camZoom);
      ctx.closePath();
      ctx.fill();

      const r = Math.max(16, 36 * camera.camZoom);
      const lg = ctx.createRadialGradient(lp.x, lp.y, 1, lp.x, lp.y, r);
      lg.addColorStop(0, `rgba(255,250,228,${(0.92 * this.lensGlow * flicker).toFixed(3)})`);
      lg.addColorStop(0.34, `rgba(255,214,136,${(0.42 * this.lensGlow * flicker).toFixed(3)})`);
      lg.addColorStop(1, 'rgba(255,196,108,0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lp.x, lp.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
