/**
 * ACT 00: 98K Light-Curtain Particle Opening (`.fin-crystal`)
 * - Particle opening only (Studio opening mode removed)
 * - Fixed owner photo path (`public/assets/opening/hero-photo.jpg`, passed via
 *   `#hero-portal-overlay[data-hero-photo]` when present); falls back to built-in
 *   procedural scene canvas when absent.
 * - Optimized No-WebGL 2D canvas fallback (~8K dots desktop, ~4.5K mobile)
 * - `prefers-reduced-motion: reduce`: static assembled frame, zero continuous rAF
 * - Automatic offscreen & tab-hidden rAF sleep
 */

import { getFinEdition, onReducedMotionChange, prefersReducedMotion } from './runtime';

type PaletteKey = 'auto' | 'vermilion' | 'obsidian' | 'white' | 'cyan';

interface PaletteSpec {
  tag: string;
  tagEn: string;
  top: [number, number, number];
  bot: [number, number, number];
  sub: [number, number, number];
  carveMain: boolean;
}

interface TitleAnchor {
  x: number;
  y: number;
  align: 'left' | 'center' | 'right';
  zoneLabel: string;
  localR: number;
  localG: number;
  localB: number;
  localLum: number;
}

interface GlState {
  gl: WebGLRenderingContext;
  buf: WebGLBuffer | null;
  uRes: WebGLUniformLocation | null;
  uDpr: WebGLUniformLocation | null;
  uTime: WebGLUniformLocation | null;
  uAssemble: WebGLUniformLocation | null;
  uNameIn: WebGLUniformLocation | null;
  uWarp: WebGLUniformLocation | null;
  uShadowA: WebGLUniformLocation | null;
  uTilt: WebGLUniformLocation | null;
  uMouse: WebGLUniformLocation | null;
  uRipples: WebGLUniformLocation | null;
  uRippleActive: WebGLUniformLocation | null;
  uBeamX: WebGLUniformLocation | null;
  uBeamOn: WebGLUniformLocation | null;
}

const PALETTES: Record<'darkBg' | 'vermilion' | 'obsidian' | 'cyan', PaletteSpec> = {
  darkBg: {
    tag: '光耀白金',
    tagEn: 'PLATINUM GOLD',
    top: [1.0, 0.99, 0.95],
    bot: [1.0, 0.84, 0.44],
    sub: [0.34, 1.0, 0.76],
    carveMain: true,
  },
  vermilion: {
    tag: '烈焰朱红',
    tagEn: 'VERMILION FLAME',
    top: [0.95, 0.16, 0.05],
    bot: [1.0, 0.42, 0.08],
    sub: [1.0, 0.88, 0.46],
    carveMain: true,
  },
  obsidian: {
    tag: '曜石墨黑',
    tagEn: 'OBSIDIAN INK',
    top: [0.02, 0.03, 0.06],
    bot: [0.08, 0.11, 0.17],
    sub: [1.0, 0.36, 0.2],
    carveMain: false,
  },
  cyan: {
    tag: '电光深青',
    tagEn: 'CELADON CYAN',
    top: [0.03, 0.5, 0.64],
    bot: [0.06, 0.78, 0.76],
    sub: [0.55, 1.0, 0.94],
    carveMain: true,
  },
};

const PALETTE_ORDER: readonly PaletteKey[] = ['auto', 'vermilion', 'obsidian', 'white', 'cyan'];

let initialized = false;
let sourceCanvas: HTMLCanvasElement | null = null;
let glState: GlState | null = null;
let glTried = false;
let rafId: number | null = null;
let heroBootStart = 0;
let currentTotalVerts = 0;
let scrollWarpSmooth = 0;
const activeShadowAlpha = 0.92;
let textPaletteMode: PaletteKey = 'auto';
let lastHudZoneLabel = 'CRYSTAL STAGE';
let lastHudPal: PaletteSpec = PALETTES.darkBg;
let fixedPhotoLoaded = false;

let heroDirty = true;
let heroFrameTime = -1;
let lastHeroNow = 0;

const rpUni = new Float32Array(24);
const pointer = {
  x: 640,
  y: 400,
  nx: 0,
  ny: 0,
  sx: 0,
  sy: 0,
  strength: 0,
  lastRippleTime: 0,
};
const ripples = Array.from({ length: 6 }, () => ({ x: 0, y: 0, strength: 0, age: 1 }));
let rippleHead = 0;

function refreshHeroHudMode(): void {
  const hudMode = document.getElementById('hud-mode');
  if (!hudMode) return;
  const isEn = window.siteLang === 'en';
  const pTag = isEn ? lastHudPal.tagEn || 'PLATINUM GOLD' : lastHudPal.tag;
  const zLbl = isEn ? String(lastHudZoneLabel).replace(/[\u4e00-\u9fff]+/g, 'CRYSTAL') : lastHudZoneLabel;
  hudMode.textContent = `${zLbl} · ${pTag} · ${currentTotalVerts.toLocaleString()} PARTICLES`;
}

function pickAdaptiveTextPalette(r: number, _g: number, b: number, lum: number): PaletteSpec {
  if (textPaletteMode === 'vermilion') return PALETTES.vermilion;
  if (textPaletteMode === 'obsidian') return PALETTES.obsidian;
  if (textPaletteMode === 'white') return PALETTES.darkBg;
  if (textPaletteMode === 'cyan') return PALETTES.cyan;
  if (lum < 0.44) return PALETTES.darkBg;
  if (r - b >= 28) return PALETTES.cyan;
  return PALETTES.vermilion;
}

export function syncPaletteButtonLabel(): void {
  refreshHeroHudMode();
}

function buildDemoSceneCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 1440;
  c.height = 900;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return c;

  const sky = ctx.createLinearGradient(0, 0, 0, 900);
  sky.addColorStop(0.0, '#0a1836');
  sky.addColorStop(0.32, '#1f5a82');
  sky.addColorStop(0.6, '#44b8ba');
  sky.addColorStop(0.82, '#f5a15b');
  sky.addColorStop(1.0, '#ff5333');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1440, 900);

  const sun = ctx.createRadialGradient(1040, 320, 20, 1040, 320, 280);
  sun.addColorStop(0, '#fffaf0');
  sun.addColorStop(0.35, '#ffd46b');
  sun.addColorStop(0.68, 'rgba(255,108,58,0.55)');
  sun.addColorStop(1, 'rgba(255,74,43,0)');
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(1040, 320, 280, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1b304f';
  ctx.beginPath();
  ctx.moveTo(0, 640);
  ctx.lineTo(200, 515);
  ctx.lineTo(410, 580);
  ctx.lineTo(630, 475);
  ctx.lineTo(830, 560);
  ctx.lineTo(1080, 468);
  ctx.lineTo(1300, 545);
  ctx.lineTo(1440, 495);
  ctx.lineTo(1440, 900);
  ctx.lineTo(0, 900);
  ctx.closePath();
  ctx.fill();

  const towers: Array<[number, number, number, number]> = [
    [860, 445, 52, 215],
    [925, 402, 65, 258],
    [1004, 472, 48, 188],
    [1065, 420, 74, 240],
    [1155, 462, 56, 198],
    [1228, 435, 70, 225],
    [1312, 478, 58, 182],
  ];
  for (const [x, y, w, h] of towers) {
    ctx.fillStyle = '#122038';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#ffd670';
    for (let wy = y + 14; wy < y + h - 24; wy += 18) {
      for (let wx = x + 8; wx < x + w - 10; wx += 12) {
        if ((wx * 3 + wy) % 5 !== 0) ctx.fillRect(wx, wy, 5.5, 9);
      }
    }
  }

  const fl = ctx.createLinearGradient(0, 640, 0, 900);
  fl.addColorStop(0, '#19263e');
  fl.addColorStop(1, '#0b101b');
  ctx.fillStyle = fl;
  ctx.fillRect(0, 644, 1440, 256);

  ctx.strokeStyle = '#ff5a36';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 650);
  ctx.lineTo(1440, 650);
  ctx.stroke();

  ctx.strokeStyle = '#4df2b2';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(60, 735);
  ctx.lineTo(1380, 735);
  ctx.stroke();

  for (const [wx, wy] of [
    [265, 712],
    [525, 712],
  ] as const) {
    ctx.fillStyle = '#142030';
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(wx, wy, 70, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ff6b45';
    ctx.beginPath();
    ctx.arc(wx, wy, 16, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#20324a';
  ctx.beginPath();
  ctx.moveTo(234, 686);
  ctx.lineTo(338, 570);
  ctx.lineTo(490, 550);
  ctx.lineTo(562, 606);
  ctx.lineTo(525, 708);
  ctx.lineTo(300, 708);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ff5a36';
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = '#1e2e46';
  ctx.strokeStyle = '#ff855c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(326, 476, 84, 140, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f5efe2';
  ctx.beginPath();
  ctx.arc(368, 420, 46, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#38d9a9';
  ctx.beginPath();
  ctx.roundRect(352, 402, 55, 28, 12);
  ctx.fill();
  return c;
}

function detectSmartTitleAnchor(
  src: HTMLCanvasElement,
  viewW: number,
  viewH: number
): TitleAnchor {
  const aw = 160;
  const ah = 100;
  const off = document.createElement('canvas');
  off.width = aw;
  off.height = ah;
  const ctx = off.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return {
      x: 0.5,
      y: 0.48,
      align: 'center',
      zoneLabel: 'CENTER',
      localR: 20,
      localG: 26,
      localB: 42,
      localLum: 0.12,
    };
  }
  ctx.imageSmoothingEnabled = true;
  const boxAsp = viewW / Math.max(1, viewH);
  const srcAsp = src.width / src.height;
  let sx = 0;
  let sy = 0;
  let sw = src.width;
  let sh = src.height;
  if (srcAsp > boxAsp) {
    sw = src.height * boxAsp;
    sx = (src.width - sw) * 0.5;
  } else {
    sh = src.width / boxAsp;
    sy = (src.height - sh) * 0.5;
  }
  ctx.drawImage(src, sx, sy, sw, sh, 0, 0, aw, ah);
  const d = ctx.getImageData(0, 0, aw, ah).data;
  const N = aw * ah;
  const lum = new Float32Array(N);
  const edge = new Float32Array(N);
  const skin = new Float32Array(N);

  for (let i = 0; i < N; i++) {
    const r = d[i * 4];
    const g = d[i * 4 + 1];
    const b = d[i * 4 + 2];
    lum[i] = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
    const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
    if (
      r > 65 &&
      g > 35 &&
      b > 20 &&
      r > g &&
      r > b &&
      r - Math.min(g, b) > 15 &&
      cb >= 77 &&
      cb <= 127 &&
      cr >= 133 &&
      cr <= 174
    ) {
      skin[i] = 1.0;
    }
  }

  let bgR = 0;
  let bgG = 0;
  let bgB = 0;
  let bgW = 0;
  for (let y = 1; y < ah - 1; y++) {
    for (let x = 1; x < aw - 1; x++) {
      const i = y * aw + x;
      const gx = -lum[i - aw - 1] + lum[i - aw + 1] - 2 * lum[i - 1] + 2 * lum[i + 1] - lum[i + aw - 1] + lum[i + aw + 1];
      const gy = -lum[i - aw - 1] - 2 * lum[i - aw] - lum[i - aw + 1] + lum[i + aw - 1] + 2 * lum[i + aw] + lum[i + aw + 1];
      const e = Math.min(1.5, Math.hypot(gx, gy));
      edge[i] = e;
      if (e < 0.08 && skin[i] < 0.5) {
        const w = y < ah * 0.25 || x < aw * 0.14 || x > aw * 0.86 ? 2.2 : 1.0;
        bgR += d[i * 4] * w;
        bgG += d[i * 4 + 1] * w;
        bgB += d[i * 4 + 2] * w;
        bgW += w;
      }
    }
  }
  if (bgW > 0) {
    bgR /= bgW;
    bgG /= bgW;
    bgB /= bgW;
  } else {
    bgR = bgG = bgB = 128;
  }

  const rawSal = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    rawSal[i] =
      edge[i] * 1.45 +
      Math.min(1.2, Math.hypot((d[i * 4] - bgR) / 255, (d[i * 4 + 1] - bgG) / 255, (d[i * 4 + 2] - bgB) / 255) * 1.15) *
        1.1 +
      skin[i] * 3.8;
  }

  const sal = new Float32Array(N);
  const R = 5;
  for (let y = 0; y < ah; y++) {
    const y0 = Math.max(0, y - R);
    const y1 = Math.min(ah - 1, y + R);
    for (let x = 0; x < aw; x++) {
      const x0 = Math.max(0, x - R);
      const x1 = Math.min(aw - 1, x + R);
      let sum = 0;
      let mx = 0;
      let cnt = 0;
      for (let yy = y0; yy <= y1; yy += 2) {
        const row = yy * aw;
        for (let xx = x0; xx <= x1; xx += 2) {
          const v = rawSal[row + xx];
          sum += v;
          if (v > mx) mx = v;
          cnt++;
        }
      }
      sal[y * aw + x] = (sum / Math.max(1, cnt)) * 0.65 + mx * 0.35;
    }
  }

  const sat = new Float64Array((aw + 1) * (ah + 1));
  const satSkin = new Float64Array((aw + 1) * (ah + 1));
  for (let y = 1; y <= ah; y++) {
    let rs = 0;
    let rk = 0;
    for (let x = 1; x <= aw; x++) {
      const idx = (y - 1) * aw + (x - 1);
      rs += sal[idx];
      rk += skin[idx];
      sat[y * (aw + 1) + x] = sat[(y - 1) * (aw + 1) + x] + rs;
      satSkin[y * (aw + 1) + x] = satSkin[(y - 1) * (aw + 1) + x] + rk;
    }
  }
  const bSum = (tb: Float64Array, x0: number, y0: number, x1: number, y1: number) =>
    tb[y1 * (aw + 1) + x1] - tb[y0 * (aw + 1) + x1] - tb[y1 * (aw + 1) + x0] + tb[y0 * (aw + 1) + x0];

  const bw = Math.round(aw * 0.34);
  const bh = Math.round(ah * 0.2);
  const area = bw * bh;
  let best = Infinity;
  let bestCx = 0.5;
  let bestCy = 0.48;
  let bestX0 = 40;
  let bestY0 = 35;

  for (let y0 = Math.round(ah * 0.18); y0 <= ah - bh - Math.round(ah * 0.22); y0 += 3) {
    for (let x0 = Math.round(aw * 0.06); x0 <= aw - bw - Math.round(aw * 0.06); x0 += 4) {
      const avgS = bSum(sat, x0, y0, x0 + bw, y0 + bh) / area;
      const skR = bSum(satSkin, x0, y0, x0 + bw, y0 + bh) / area;
      const cx = (x0 + bw * 0.5) / aw;
      const cy = (y0 + bh * 0.5) / ah;
      const sc = avgS + skR * 8.0 + (cy > 0.62 ? 0.06 : 0) + Math.abs(cx - 0.5) * 0.03;
      if (sc < best) {
        best = sc;
        bestCx = cx;
        bestCy = cy;
        bestX0 = x0;
        bestY0 = y0;
      }
    }
  }

  let locR = 0;
  let locG = 0;
  let locB = 0;
  let locLum = 0;
  let locCnt = 0;
  for (let y = bestY0; y < Math.min(ah, bestY0 + bh); y += 2) {
    for (let x = bestX0; x < Math.min(aw, bestX0 + bw); x += 2) {
      const idx = y * aw + x;
      locR += d[idx * 4];
      locG += d[idx * 4 + 1];
      locB += d[idx * 4 + 2];
      locLum += lum[idx];
      locCnt++;
    }
  }
  if (locCnt > 0) {
    locR /= locCnt;
    locG /= locCnt;
    locB /= locCnt;
    locLum /= locCnt;
  }

  const align = bestCx < 0.38 ? 'left' : bestCx > 0.62 ? 'right' : 'center';
  const vL = bestCy < 0.36 ? 'TOP' : bestCy > 0.58 ? 'BOTTOM' : 'MID';
  const hL = bestCx < 0.38 ? 'LEFT' : bestCx > 0.62 ? 'RIGHT' : 'CENTER';
  return {
    x: bestCx,
    y: bestCy,
    align,
    zoneLabel: vL === 'MID' && hL === 'CENTER' ? 'CENTER' : `${vL}-${hL}`,
    localR: locR,
    localG: locG,
    localB: locB,
    localLum: locLum,
  };
}

const OPENING_DISPLAY_NAME = 'CHENYU WANG';
const OPENING_SUBTITLE = 'SYSTEMS  ·  MOTION  ·  BLOG';

interface OpeningTitleLayout {
  name: string;
  sub: string;
  maxWidth: number;
  baseFont: number;
  subFont: number;
  cx: number;
  cy: number;
  subY: number;
  finalNameW: number;
  finalSubW: number;
  halfSampleW: number;
}

function computeOpeningTitleLayout(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  anc: TitleAnchor
): OpeningTitleLayout {
  const name = OPENING_DISPLAY_NAME;
  const sub = OPENING_SUBTITLE;
  const isCompact = W < 760;
  const isEdge = !isCompact && anc.align !== 'center';
  const maxWidth = isCompact
    ? Math.max(240, W - 44)
    : isEdge
      ? Math.min(W * 0.54, 720)
      : Math.min(W * 0.72, 920);

  let baseFont = Math.min(maxWidth / 5.4, isEdge ? 124 : 152);
  ctx.font = `900 ${Math.round(baseFont)}px Impact, "Arial Narrow", "Bahnschrift", sans-serif`;
  const rawNameW = ctx.measureText(name).width;
  if (rawNameW > maxWidth && rawNameW > 0) {
    baseFont = Math.max(28, baseFont * (maxWidth / rawNameW));
  }
  baseFont = Math.round(baseFont);
  ctx.font = `900 ${baseFont}px Impact, "Arial Narrow", "Bahnschrift", sans-serif`;
  const finalNameW = ctx.measureText(name).width;

  let subFont = Math.max(isCompact ? 12 : 16, Math.min(maxWidth * 0.033, 22));
  const maxSubW = isCompact ? Math.max(220, W - 36) : maxWidth;
  ctx.font = `500 ${Math.round(subFont)}px "Cascadia Mono", Consolas, "HarmonyOS Sans SC", monospace`;
  const rawSubW = ctx.measureText(sub).width;
  if (rawSubW > maxSubW && rawSubW > 0) {
    subFont = Math.max(11, subFont * (maxSubW / rawSubW));
  }
  subFont = Math.round(subFont);
  ctx.font = `500 ${subFont}px "Cascadia Mono", Consolas, "HarmonyOS Sans SC", monospace`;
  const finalSubW = ctx.measureText(sub).width;

  const halfSpan = Math.max(finalNameW, finalSubW) * 0.5;
  const safePad = isCompact ? 18 : 36;
  let cx = W * 0.5;
  if (!isCompact) {
    const minCx = Math.max(W * 0.29, halfSpan + safePad);
    const maxCx = Math.min(W * 0.71, W - halfSpan - safePad);
    cx = minCx <= maxCx ? Math.max(minCx, Math.min(maxCx, anc.x * W)) : W * 0.5;
  }
  const cy = Math.max(H * 0.26, Math.min(H * 0.68, anc.y * H));
  const subY = cy + baseFont * 0.68;
  const halfSampleW = Math.max(maxWidth * 0.54, halfSpan + 24);

  return {
    name,
    sub,
    maxWidth,
    baseFont,
    subFont,
    cx,
    cy,
    subY,
    finalNameW,
    finalSubW,
    halfSampleW,
  };
}

function sampleParticleNamePoints(
  W: number,
  H: number,
  anc: TitleAnchor,
  palette: PaletteSpec
): { halo: number[]; pts: number[] } {
  const off = document.createElement('canvas');
  off.width = W;
  off.height = H;
  const octx = off.getContext('2d', { willReadFrequently: true });
  if (!octx) return { halo: [], pts: [] };

  const layout = computeOpeningTitleLayout(octx, W, H, anc);
  const { name, sub, baseFont, subFont, cx, cy, subY, finalSubW, halfSampleW } = layout;

  octx.fillStyle = '#ffffff';
  octx.textAlign = 'center';
  octx.textBaseline = 'middle';
  octx.font = `900 ${baseFont}px Impact, "Arial Narrow", "Bahnschrift", sans-serif`;
  octx.fillText(name, cx, cy);

  octx.font = `500 ${subFont}px "Cascadia Mono", Consolas, "HarmonyOS Sans SC", monospace`;
  octx.fillText(sub, cx, subY);

  const subHalfW = Math.min(halfSampleW, finalSubW * 0.5 + 22);
  const subHalfH = subFont * 0.76;
  const data = octx.getImageData(0, 0, W, H).data;
  const subSplitY = cy + baseFont * 0.45;
  const leftB = Math.max(0, Math.floor(cx - halfSampleW));
  const rightB = Math.min(W, Math.ceil(cx + halfSampleW));
  const topMain = Math.max(0, Math.floor(cy - baseFont * 0.72));
  const botMain = Math.min(H, Math.ceil(subSplitY));
  const topSub = Math.max(0, Math.floor(subSplitY));
  const botSub = Math.min(H, Math.ceil(cy + baseFont * 1.18));

  const halo: number[] = [];
  const pts: number[] = [];
  const [tr, tg, tb] = palette.top;
  const [br, bg, bb] = palette.bot;
  const [sr, sg, sb] = palette.sub;

  for (let y = topMain; y < botMain; y += 3) {
    for (let x = leftB; x < rightB; x += 3) {
      if (data[(y * W + x) * 4 + 3] > 110) {
        if (palette.carveMain) halo.push(x, y, 0.26, 0.015, 0.018, 0.03, W < 760 ? 3.9 : 4.6);
        else halo.push(x, y, 0.26, 0.96, 0.97, 0.99, W < 760 ? 3.9 : 4.6);
        const v = Math.max(0, Math.min(1, (y - topMain) / Math.max(1, botMain - topMain)));
        const vg = v * v;
        pts.push(x, y, 0.28, tr + (br - tr) * vg, tg + (bg - tg) * vg, tb + (bb - tb) * vg, W < 760 ? 2.2 : 2.55);
      }
    }
  }
  for (let y = Math.floor(subY - subHalfH); y <= Math.ceil(subY + subHalfH); y += 4) {
    const dy = Math.abs(y - subY);
    const maxDx = Math.max(0, subHalfW - subHalfH) + Math.sqrt(Math.max(0, subHalfH * subHalfH - dy * dy));
    for (let x = Math.floor(cx - maxDx); x <= Math.ceil(cx + maxDx); x += 4) {
      halo.push(x, y, 0.27, 0.015, 0.018, 0.032, 5.4);
    }
  }
  for (let y = topSub; y < botSub; y += 1) {
    for (let x = leftB; x < rightB; x += 1) {
      if (data[(y * W + x) * 4 + 3] > 105) {
        pts.push(x, y, 0.3, sr, sg, sb, 1.35);
      }
    }
  }
  return { halo, pts };
}

function initIntroWebGL(canvas: HTMLCanvasElement): GlState | null {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    premultipliedAlpha: false,
    antialias: false,
    powerPreference: 'high-performance',
  });
  if (!gl) return null;

  const vsSrc = `
    precision highp float;
    attribute vec3 aPos; attribute vec3 aCol; attribute vec4 aSeed; attribute vec2 aMeta;
    uniform vec2 uRes; uniform float uDpr; uniform float uTime;
    uniform float uAssemble; uniform float uNameIn; uniform float uWarp; uniform float uShadowA;
    uniform vec2 uTilt; uniform vec3 uMouse; uniform vec4 uRipples[6]; uniform float uRippleActive; uniform float uBeamX; uniform float uBeamOn;
    varying vec3 vCol; varying float vOrb; varying float vAlpha; varying float vIsShadow;
    float easeOut(float x){ float t=clamp(x,0.0,1.0); return 1.0-pow(1.0-t,4.0); }
    void main(){
      float layer=aMeta.y, isName=step(0.5,layer), isShadow=step(1.5,layer); vIsShadow=isShadow;
      if(layer<-.5){
        float k=aSeed.z, phase=aSeed.x, u=uTime*(.074+.15*k);
        vec2 q=aPos.xy+vec2(sin(u*1.2+phase)*10.,cos(u+phase)*8.-u*3.5);
        q.y=mod(q.y+uRes.y,uRes.y);
        q+=uTilt*vec2(10.,8.)*k;
        vec2 dv=q-uMouse.xy;
        q+=dv*max(0.,1.-length(dv)/56.)*uMouse.z*.09;
        float warp=smoothstep(.0,.88,uWarp);
        q+=(q-uRes*vec2(.48,.48))*warp*(.14+k*.54);
        vec2 uv=q/uRes;
        gl_Position=vec4(uv.x*2.-1.,1.-uv.y*2.,.0,1.);
        gl_PointSize=max(1.25,aMeta.x*(1.+warp*1.6)*uDpr);
        float lum=.5+.5*sin(phase+u*3.6);
        vCol=aCol;vOrb=1.;vIsShadow=0.;
        vAlpha=(.11+.38*lum)*(.4+k*.6)*(1.-warp);
        return;
      }

      float prog = isName>0.5 ? uNameIn : uAssemble;
      float lt = clamp((prog - aSeed.z*0.55)/(1.0-aSeed.z*0.55), 0.0, 1.0);
      float flying = 1.0 - easeOut(lt);
      float spin = aSeed.x + flying*3.8;
      vec3 pos = vec3(aPos.x+cos(spin)*aSeed.y*flying*(isName>0.5?0.65:1.0), aPos.y+sin(spin)*aSeed.y*flying*(isName>0.5?0.65:1.0), aPos.z+(isName>0.5?flying*0.55:-flying*0.95));
      float disturb = flying;
      if(uMouse.z>0.01 && uWarp<0.45){
        vec2 md=pos.xy-uMouse.xy; float dSq=dot(md,md);
        if(dSq<3850.0 && dSq>0.5){
          float f=(3850.0-dSq)/3850.0; float f2=f*f;
          pos.xy += md*inversesqrt(dSq)*(f2*(isName>0.5?20.0:26.0)*uMouse.z);
          pos.z += f2*0.18*uMouse.z; disturb=max(disturb,f*uMouse.z);
        }
      }
      if(uRippleActive>0.5){
        for(int i=0;i<6;i++){
          vec4 rp=uRipples[i];
          if(rp.z>0.01){ vec2 rd=pos.xy-rp.xy; float dist=length(rd); float band=exp(-pow((dist-rp.w*110.0)/22.0,2.0))*rp.z;
            if(band>0.005 && dist>1.0){ pos.xy+=(rd/dist)*band*11.0; pos.z+=band*0.10; disturb=max(disturb,band*0.95); }
          }
        }
      }
      if(uWarp>0.001){
        float w=uWarp*uWarp; vec2 ov=pos.xy-uRes*mix(vec2(.72,.29),vec2(.43,.48),smoothstep(0.,.63,uWarp)); float ol=max(1.0,length(ov)); float db=isName>0.5?1.38:1.0;
        pos.xy += (ov/ol)*(w*471.0*aSeed.w*db) + ov*(w*1.69*db); pos.z += w*0.92*aSeed.w*db; disturb=max(disturb,clamp(uWarp*1.6,0.0,1.0));
      }
      float par=(pos.z+0.16)*32.0, px=pos.x+uTilt.x*par, py=pos.y+uTilt.y*par*0.72;
      float persp=1.0/max(0.32, 1.0-pos.z*0.24);
      vec2 sp=(vec2(px,py)-uRes*0.5)*persp + uRes*0.5;
      gl_Position=vec4((sp/uRes)*2.0-1.0, clamp(-pos.z,-0.99,0.99), 1.0); gl_Position.y=-gl_Position.y;
      float tw=0.95+0.08*sin(uTime*(2.2+aSeed.w*2.4)+aSeed.x*11.0);
      float hit=uBeamOn*max(0.0,1.0-abs(px-uBeamX)/46.0)*(1.0-isShadow);
      vCol = aCol*(isShadow>0.5?1.0:tw) + vec3(0.22,0.20,0.17)*hit;
      float dc=clamp(disturb,0.0,1.0); vOrb=smoothstep(0.06,0.38,dc);
      gl_PointSize=clamp((aMeta.x*mix(1.0,0.85,dc)*persp*(1.0+uWarp*1.55)+hit*0.75)*uDpr, 1.4, 48.0);
      float wf=1.0-smoothstep(0.41,0.86,uWarp), ba=(isShadow>0.5?uShadowA:1.0)*mix(1.0,smoothstep(.04,.25,max(vCol.r,max(vCol.g,vCol.b))),smoothstep(.10,.42,uWarp));
      vAlpha = (isName>0.5?(ba*smoothstep(0.0,0.25,lt)):ba)*wf;
    }`;

  const fsSrc = `
    precision mediump float; varying vec3 vCol; varying float vOrb; varying float vAlpha; varying float vIsShadow;
    void main(){
      if(vAlpha<=0.01) discard;
      vec2 p=gl_PointCoord-vec2(0.5);
      if(vIsShadow>0.5){ gl_FragColor=vec4(vCol, smoothstep(0.50,0.10,length(p))*vAlpha); return; }
      vec2 q=abs(p)-vec2(0.32); float bd=length(max(q,0.0))+min(max(q.x,q.y),0.0);
      float m=mix(smoothstep(0.18,0.05,bd), smoothstep(0.50,0.16,length(p)), vOrb);
      if(m<=0.02) discard;
      gl_FragColor=vec4(vCol*(1.0+(1.0-length(p)*1.6)*0.07), m*vAlpha);
    }`;

  const comp = (type: number, src: string): WebGLShader | null => {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
  };
  const vs = comp(gl.VERTEX_SHADER, vsSrc);
  const fs = comp(gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) return null;

  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;

  gl.useProgram(prog);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  const bind = (name: string, sz: number, off: number) => {
    const loc = gl.getAttribLocation(prog, name);
    if (loc >= 0) {
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, sz, gl.FLOAT, false, 48, off * 4);
    }
  };
  bind('aPos', 3, 0);
  bind('aCol', 3, 3);
  bind('aSeed', 4, 6);
  bind('aMeta', 2, 10);

  return {
    gl,
    buf,
    uRes: gl.getUniformLocation(prog, 'uRes'),
    uDpr: gl.getUniformLocation(prog, 'uDpr'),
    uTime: gl.getUniformLocation(prog, 'uTime'),
    uAssemble: gl.getUniformLocation(prog, 'uAssemble'),
    uNameIn: gl.getUniformLocation(prog, 'uNameIn'),
    uWarp: gl.getUniformLocation(prog, 'uWarp'),
    uShadowA: gl.getUniformLocation(prog, 'uShadowA'),
    uTilt: gl.getUniformLocation(prog, 'uTilt'),
    uMouse: gl.getUniformLocation(prog, 'uMouse'),
    uRipples: gl.getUniformLocation(prog, 'uRipples[0]') || gl.getUniformLocation(prog, 'uRipples'),
    uRippleActive: gl.getUniformLocation(prog, 'uRippleActive'),
    uBeamX: gl.getUniformLocation(prog, 'uBeamX'),
    uBeamOn: gl.getUniformLocation(prog, 'uBeamOn'),
  };
}

/**
 * Optimized Canvas 2D fallback (~8,000 dots desktop / ~4,500 mobile) when WebGL is disabled.
 * Paints in < 15ms and still supports photo replacement and all 5 particle tint palettes.
 */
function renderCrystal2DFallback(
  glCanvas: HTMLCanvasElement,
  src: HTMLCanvasElement,
  anc: TitleAnchor,
  pal: PaletteSpec,
  W: number,
  H: number,
  dpr: number
): void {
  const ctx = glCanvas.getContext('2d');
  if (!ctx) return;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#080c15';
  ctx.fillRect(0, 0, W, H);

  const targetDots = W < 760 ? 4500 : 8000;
  const cols = Math.max(64, Math.round(Math.sqrt(targetDots * (W / Math.max(1, H)))));
  const rows = Math.max(42, Math.round(targetDots / cols));

  const off = document.createElement('canvas');
  off.width = cols;
  off.height = rows;
  const octx = off.getContext('2d', { willReadFrequently: true });
  if (!octx) return;

  const sc = Math.max(cols / src.width, rows / src.height);
  const sw = src.width * sc;
  const sh = src.height * sc;
  octx.drawImage(src, (cols - sw) / 2, (rows - sh) / 2, sw, sh);
  const data = octx.getImageData(0, 0, cols, rows).data;

  const stepX = W / cols;
  const stepY = H / rows;
  const dotW = Math.max(2, stepX * 0.78);
  const dotH = Math.max(2, stepY * 0.78);

  for (let y = 0; y < rows; y++) {
    const py = y * stepY + (stepY - dotH) * 0.5;
    for (let x = 0; x < cols; x++) {
      const idx = (y * cols + x) * 4;
      let r = data[idx] / 255;
      let g = data[idx + 1] / 255;
      let b = data[idx + 2] / 255;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      r = Math.min(255, Math.max(0, Math.round((lum + (r - lum) * 1.12) * 1.18 * 255)));
      g = Math.min(255, Math.max(0, Math.round((lum + (g - lum) * 1.12) * 1.18 * 255)));
      b = Math.min(255, Math.max(0, Math.round((lum + (b - lum) * 1.12) * 1.18 * 255)));
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x * stepX + (stepX - dotW) * 0.5, py, dotW, dotH);
    }
  }

  // Crisp adaptive typography in 2D fallback matching smart title anchor & active palette
  const layout = computeOpeningTitleLayout(ctx, W, H, anc);
  const { name, sub, baseFont, subFont, cx, cy, subY } = layout;

  const toRgb = ([r, g, b]: [number, number, number]) =>
    `rgb(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)})`;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${baseFont}px Impact, "Arial Narrow", "Bahnschrift", sans-serif`;
  ctx.shadowColor = pal.carveMain ? 'rgba(4,6,12,0.88)' : 'rgba(246,248,252,0.88)';
  ctx.shadowBlur = 18;
  const grad = ctx.createLinearGradient(0, cy - baseFont * 0.5, 0, cy + baseFont * 0.5);
  grad.addColorStop(0, toRgb(pal.top));
  grad.addColorStop(1, toRgb(pal.bot));
  ctx.fillStyle = grad;
  ctx.fillText(name, cx, cy);

  ctx.font = `600 ${subFont}px "Cascadia Mono", Consolas, monospace`;
  ctx.shadowColor = 'rgba(4,6,12,0.92)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = toRgb(pal.sub);
  ctx.fillText(sub, cx, subY);
  ctx.restore();

  currentTotalVerts = cols * rows;
}

function buildOpeningGeometry(): void {
  heroDirty = false;
  const glCanvas = document.getElementById('gl-canvas') as HTMLCanvasElement | null;
  if (!glCanvas) return;

  const edition = getFinEdition();
  const dpr = edition.pixelRatio();
  const W = window.innerWidth;
  const H = window.innerHeight;
  glCanvas.width = Math.floor(W * dpr);
  glCanvas.height = Math.floor(H * dpr);

  if (!glState && !glTried) {
    glTried = true;
    glState = initIntroWebGL(glCanvas);
  }

  const src = sourceCanvas || (sourceCanvas = buildDemoSceneCanvas());
  const anc = detectSmartTitleAnchor(src, W, H);
  const pal = pickAdaptiveTextPalette(anc.localR, anc.localG, anc.localB, anc.localLum);

  if (!glState) {
    renderCrystal2DFallback(glCanvas, src, anc, pal, W, H, dpr);
    lastHudZoneLabel = anc.zoneLabel;
    lastHudPal = pal;
    refreshHeroHudMode();
    return;
  }

  const targetCount = Math.round(85000 * (W < 760 ? 0.52 : 1.0) * (edition.quality === 'low' ? 0.72 : 1));
  const boxW = W * 1.04;
  const boxH = H * 1.04;
  const startX = -W * 0.02;
  const startY = -H * 0.02;
  const cols = Math.max(160, Math.round(Math.sqrt(targetCount * (boxW / Math.max(1, boxH)))));
  const rows = Math.max(100, Math.round(targetCount / cols));

  const off = document.createElement('canvas');
  off.width = cols;
  off.height = rows;
  const octx = off.getContext('2d', { willReadFrequently: true });
  if (!octx) return;
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  const sc = Math.max(cols / src.width, rows / src.height);
  const sw = src.width * sc;
  const sh = src.height * sc;
  octx.drawImage(src, (cols - sw) / 2, (rows - sh) / 2, sw, sh);
  const data = octx.getImageData(0, 0, cols, rows).data;

  const sn = sampleParticleNamePoints(W, H, anc, pal);
  currentTotalVerts = cols * rows + sn.halo.length / 7 + sn.pts.length / 7;
  const vbo = new Float32Array(currentTotalVerts * 12);
  const stepX = boxW / cols;
  const stepY = boxH / rows;
  const baseSize = Math.max(1.8, Math.min(stepX, stepY) * 0.79);

  let ptr = 0;
  for (let y = 0; y < rows; y++) {
    const py = startY + (y + 0.5) * stepY;
    const ny = (y / Math.max(1, rows - 1)) * 2 - 1;
    for (let x = 0; x < cols; x++) {
      const idx = y * cols + x;
      const px = startX + (x + 0.5) * stepX;
      const nx = (x / Math.max(1, cols - 1)) * 2 - 1;
      let r = data[idx * 4] / 255;
      let g = data[idx * 4 + 1] / 255;
      let b = data[idx * 4 + 2] / 255;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      r = Math.max(0, Math.min(1, (lum + (r - lum) * 1.12) * 1.18));
      g = Math.max(0, Math.min(1, (lum + (g - lum) * 1.12) * 1.18));
      b = Math.max(0, Math.min(1, (lum + (b - lum) * 1.12) * 1.18));
      const h1 = Math.sin(idx * 12.9898 + 78.233) * 43758.5453;
      const r1 = h1 - Math.floor(h1);
      const h2 = Math.sin(idx * 39.346 + 11.135) * 24634.6345;
      const r2 = h2 - Math.floor(h2);
      vbo[ptr++] = px;
      vbo[ptr++] = py;
      vbo[ptr++] = 0;
      vbo[ptr++] = r;
      vbo[ptr++] = g;
      vbo[ptr++] = b;
      vbo[ptr++] = r1 * Math.PI * 2;
      vbo[ptr++] = Math.max(W, H) * (0.28 + r2 * 0.48);
      vbo[ptr++] = Math.min(0.42, Math.hypot(nx, ny) * 0.24 + r1 * 0.16);
      vbo[ptr++] = 0.65 + r2 * 1.35;
      vbo[ptr++] = baseSize;
      vbo[ptr++] = 0;
    }
  }

  const addLayerPts = (arr: number[], fl: number) => {
    for (let i = 0; i < arr.length; i += 7) {
      const r1 = Math.random();
      const r2 = Math.random();
      vbo[ptr++] = arr[i];
      vbo[ptr++] = arr[i + 1];
      vbo[ptr++] = arr[i + 2];
      vbo[ptr++] = arr[i + 3];
      vbo[ptr++] = arr[i + 4];
      vbo[ptr++] = arr[i + 5];
      vbo[ptr++] = r1 * Math.PI * 2;
      vbo[ptr++] = 150 + r2 * 240;
      vbo[ptr++] = r1 * 0.22;
      vbo[ptr++] = 0.85 + r2 * 1.15;
      vbo[ptr++] = arr[i + 6];
      vbo[ptr++] = fl;
    }
  };
  addLayerPts(sn.halo, 2.0);
  addLayerPts(sn.pts, 1.0);

  glState.gl.viewport(0, 0, glCanvas.width, glCanvas.height);
  glState.gl.bindBuffer(glState.gl.ARRAY_BUFFER, glState.buf);
  glState.gl.bufferData(glState.gl.ARRAY_BUFFER, vbo, glState.gl.STATIC_DRAW);

  lastHudZoneLabel = anc.zoneLabel;
  lastHudPal = pal;
  refreshHeroHudMode();
}

function heroFrame(now: number): void {
  if (document.hidden) {
    rafId = null;
    return;
  }
  const warpTarget = typeof window.scrollWarpTarget === 'number' ? window.scrollWarpTarget : 0;
  if (!glState) {
    const c = document.getElementById('gl-canvas');
    if (c) c.style.opacity = String(1 - Math.min(1, warpTarget * 1.5));
    rafId = null;
    return;
  }

  const quiet = prefersReducedMotion();
  const edition = getFinEdition();
  if (!quiet && warpTarget === scrollWarpSmooth && now - heroFrameTime < 1000 / edition.fps - 1) {
    rafId = requestAnimationFrame(heroFrame);
    return;
  }
  heroFrameTime = now;

  if (warpTarget >= 1.0 && scrollWarpSmooth >= 0.99) {
    rafId = null;
    return;
  }

  const dt = Math.min(0.08, Math.max(0.008, (now - lastHeroNow) / 1000));
  lastHeroNow = now;
  const el = quiet ? 2000 : now - heroBootStart;
  const assemble = Math.min(1, el / 1350);
  const nameIn = el >= 520 ? Math.min(1, (el - 520) / 950) : 0;
  scrollWarpSmooth = warpTarget;
  const warpVal = Math.max(0, Math.min(1, scrollWarpSmooth));

  pointer.sx += (pointer.nx - pointer.sx) * Math.min(1, dt * 5);
  pointer.sy += (pointer.ny - pointer.sy) * Math.min(1, dt * 5);
  pointer.strength = Math.max(0, pointer.strength - dt * 1.1);

  let rippleActive = 0;
  for (let i = 0; i < 6; i++) {
    const rp = ripples[i];
    if (rp.strength > 0.001) {
      rp.age += dt * 1.1;
      rp.strength = Math.max(0, 1 - rp.age);
      if (rp.strength > 0.001) rippleActive = 1;
    }
    rpUni[i * 4] = rp.x;
    rpUni[i * 4 + 1] = rp.y;
    rpUni[i * 4 + 2] = rp.strength;
    rpUni[i * 4 + 3] = rp.age;
  }

  const dpr = edition.pixelRatio();
  const W = window.innerWidth;
  const H = window.innerHeight;
  let frameTime = now;
  if (quiet) {
    frameTime = 3200;
    pointer.sx = pointer.sy = pointer.strength = rippleActive = 0;
    scrollWarpSmooth = warpTarget;
  }
  const cyc = ((frameTime * 0.001) % 6.5) / 1.1;
  const beamOn = warpVal < 0.05 && cyc < 1 ? 1 : 0;
  const beamX = cyc * W;

  const g = glState.gl;
  g.clearColor(0, 0, 0, 0);
  g.clear(g.COLOR_BUFFER_BIT);
  g.uniform2f(glState.uRes, W, H);
  g.uniform1f(glState.uDpr, dpr);
  g.uniform1f(glState.uTime, frameTime * 0.001);
  g.uniform1f(glState.uAssemble, assemble);
  g.uniform1f(glState.uNameIn, nameIn);
  g.uniform1f(glState.uWarp, warpVal);
  g.uniform1f(glState.uShadowA, activeShadowAlpha);
  g.uniform2f(glState.uTilt, pointer.sx, pointer.sy);
  g.uniform3f(glState.uMouse, pointer.x, pointer.y, pointer.strength);
  g.uniform4fv(glState.uRipples, rpUni);
  g.uniform1f(glState.uRippleActive, rippleActive);
  g.uniform1f(glState.uBeamX, beamX);
  g.uniform1f(glState.uBeamOn, beamOn);
  g.drawArrays(g.POINTS, 0, currentTotalVerts);

  rafId = quiet ? null : requestAnimationFrame(heroFrame);
}

export function ensureHeroLoop(): void {
  if (typeof document === 'undefined' || document.hidden) return;
  if (heroDirty) buildOpeningGeometry();
  if (!rafId) {
    lastHeroNow = performance.now();
    rafId = requestAnimationFrame(heroFrame);
  }
}

export function setOpeningMode(_on: boolean): void {
  // Opening is permanently Particle Light-Curtain mode
  const overlay = document.getElementById('hero-portal-overlay');
  overlay?.classList.add('fin-crystal');
  heroBootStart = performance.now();
  buildOpeningGeometry();
  ensureHeroLoop();
}

export function cycleTextPalette(): void {
  textPaletteMode = PALETTE_ORDER[(PALETTE_ORDER.indexOf(textPaletteMode) + 1) % PALETTE_ORDER.length];
  syncPaletteButtonLabel();
  buildOpeningGeometry();
  ensureHeroLoop();
}

function loadFixedHeroPhotoIfPresent(): void {
  if (fixedPhotoLoaded) return;
  const overlay = document.getElementById('hero-portal-overlay');
  const photoUrl = overlay?.dataset.heroPhoto?.trim();
  if (!photoUrl) return;
  fixedPhotoLoaded = true;

  const im = new Image();
  im.decoding = 'async';
  im.onload = () => {
    if (!im.naturalWidth || !im.naturalHeight) return;
    const c = document.createElement('canvas');
    c.width = Math.min(1600, im.naturalWidth);
    c.height = Math.max(1, Math.round(im.naturalHeight * (c.width / Math.max(1, im.naturalWidth))));
    c.getContext('2d')?.drawImage(im, 0, 0, c.width, c.height);
    sourceCanvas = c;
    heroDirty = true;
    if ((window.scrollWarpTarget || 0) < 0.99) {
      buildOpeningGeometry();
      ensureHeroLoop();
    }
  };
  im.onerror = () => {
    // Gracefully keep default built-in procedural particle canvas
    sourceCanvas = sourceCanvas || buildDemoSceneCanvas();
  };
  im.src = photoUrl;
}

export function initHeroParticleOpening(): void {
  if (typeof window === 'undefined') return;
  if (!initialized) {
    initialized = true;
    if (typeof window.scrollWarpTarget !== 'number') window.scrollWarpTarget = 0;

    window.finOpeningMode = setOpeningMode;
    window.cycleTextPalette = cycleTextPalette;
    window.syncPaletteButtonLabel = syncPaletteButtonLabel;
    window.ensureHeroLoop = ensureHeroLoop;
    window.initHeroParticleOpening = () => {
      if (!['', '#boot', '#top'].includes(location.hash)) return;
      heroBootStart = performance.now();
      buildOpeningGeometry();
      ensureHeroLoop();
    };

    window.addEventListener(
      'pointermove',
      (e) => {
        if ((window.scrollWarpTarget || 0) >= 0.98) return;
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
        pointer.ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
        pointer.strength = 1.0;
        const now = performance.now();
        if (now - pointer.lastRippleTime > 110) {
          pointer.lastRippleTime = now;
          ripples[rippleHead] = { x: e.clientX, y: e.clientY, strength: 0.95, age: 0.0 };
          rippleHead = (rippleHead + 1) % ripples.length;
        }
      },
      { passive: true }
    );

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else if ((window.scrollWarpTarget || 0) < 0.99) {
        ensureHeroLoop();
      }
    });

    onReducedMotionChange(() => {
      if ((window.scrollWarpTarget || 0) < 0.99) ensureHeroLoop();
    });

    let rzT = 0;
    window.addEventListener('resize', () => {
      window.clearTimeout(rzT);
      rzT = window.setTimeout(() => {
        heroDirty = true;
        if ((window.scrollWarpTarget || 0) < 0.99) ensureHeroLoop();
      }, 110);
    });

    const canvasNode = document.getElementById('gl-canvas');
    if (canvasNode) {
      canvasNode.addEventListener('webglcontextlost', (ev) => {
        ev.preventDefault();
        glState = null;
        heroDirty = true;
        if (rafId) cancelAnimationFrame(rafId);
        rafId = null;
      });
      canvasNode.addEventListener('webglcontextrestored', () => {
        glTried = false;
        heroDirty = true;
        ensureHeroLoop();
      });
    }
  }

  document.getElementById('hero-portal-overlay')?.classList.add('fin-crystal');
  syncPaletteButtonLabel();
  loadFixedHeroPhotoIfPresent();

  if (!['', '#boot', '#top'].includes(location.hash)) {
    heroDirty = true;
    return;
  }
  heroBootStart = performance.now();
  buildOpeningGeometry();
  ensureHeroLoop();
}
