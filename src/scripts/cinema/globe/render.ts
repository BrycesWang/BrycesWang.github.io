/**
 * ACT 04: WebGL2 ray-traced perspective globe renderer + 2D cartographic overlay
 * (brass graduated dial, global & subdivision borders, elevated great-circle routes,
 * anime vehicle & arrival chibi celebration, decluttered pin clustering & fallback list).
 */

import { ASSET_MANIFEST } from '../../../data/site';
import { preloadImage } from '../../../lib/assets';
import surfaceFrag from './surface.glsl?raw';
import { LifeAnimeArt } from './anime-art';
import {
  TAU,
  RAD,
  arcLength,
  basis,
  byId,
  clamp,
  coord,
  dot,
  getStatus,
  hitGeo,
  inside,
  intersect,
  inverter,
  isPlaceItem,
  project,
  ring,
  shapeLines,
  shortName,
  tr,
  txt,
  unit,
} from './geo';
import { rowHtml } from './ui';
import type {
  GlobeRuntime,
  PickResult,
  PlaceOrRegion,
  ProjectedPt,
  RingGeom,
  Vec3,
} from './types';

const VERT_CODE = '#version 300 es\nin vec2 point;void main(){gl_Position=vec4(point,0.,1.);}';

interface NavigatorWithMemory extends Navigator {
  deviceMemory?: number;
}

export function attachGlobeRenderer(rt: GlobeRuntime): void {
  const { root, stage, canvas, topcoat, ctx } = rt;

  function setTools(on: boolean): void {
    const tools = root.querySelector<HTMLElement>('.fa-tools');
    if (tools) tools.hidden = !on;
    canvas.tabIndex = on ? 0 : -1;
    canvas.style.pointerEvents = on ? 'auto' : 'none';
    canvas.style.visibility = on ? 'visible' : 'hidden';
    topcoat.style.visibility = on ? 'visible' : 'hidden';
    const umbra = root.querySelector<HTMLElement>('.fa-umbra');
    if (umbra) umbra.style.visibility = on ? 'visible' : 'hidden';
  }

  function fallback(reason?: string): void {
    rt.ready = false;
    root.dataset.render = rt.lost ? 'lost' : 'fallback';
    canvas.setAttribute('aria-disabled', 'true');
    setTools(false);
    const box = byId('fa-fallback');
    if (box) {
      box.hidden = false;
      box.innerHTML =
        `<p class="fa-fb-lead">${tr(
          rt.lang,
          rt.lost
            ? '三维地球渲染已暂停（WebGL 上下文丢失），仍可浏览全部足迹、手记与目录。'
            : '当前环境不支持 WebGL2 三维地球，已切换为可访问足迹清单，全部地点与手记仍可浏览。',
          rt.lost
            ? '3D globe paused (WebGL context lost). All footprints, stories and the index remain available.'
            : 'WebGL2 unavailable. Accessible footprints list active with full stories and index.'
        )}</p>` +
        `<div class="fa-fb-list">${rt.records
          .map((r, i) =>
            rowHtml(
              'trip',
              i,
              txt(rt.lang, r.t.destination),
              r.t.sortDate || txt(rt.lang, r.t.time),
              i === rt.index
            )
          )
          .join('')}</div>`;
      box.title = reason || '';
    }
    const hint = byId('life-globe-hint');
    if (hint) {
      hint.textContent = tr(
        rt.lang,
        '可使用足迹清单、目录、手记与图集',
        'Browse the footprints list, index, stories and galleries'
      );
    }
    const pos = byId('fa-position');
    if (pos) pos.textContent = '';
    rt.stopLoop();
    rt.controls();
  }

  async function startSurface(): Promise<void> {
    if (rt.loading || rt.ready || rt.lost) return;
    rt.loading = true;
    const run = ++rt.gen;
    try {
      const gl = canvas.getContext('webgl2', {
        alpha: true,
        antialias: false,
        depth: false,
        premultipliedAlpha: false,
        preserveDrawingBuffer: false,
        powerPreference: 'low-power',
      });
      if (!gl) throw new Error('WebGL2 unavailable');
      rt.gl = gl;

      const program = gl.createProgram();
      if (!program) throw new Error('Program creation failed');

      const stages: Array<[number, string]> = [
        [gl.VERTEX_SHADER, VERT_CODE],
        [gl.FRAGMENT_SHADER, surfaceFrag],
      ];
      for (const [type, code] of stages) {
        const sh = gl.createShader(type);
        if (!sh) throw new Error('Shader creation failed');
        gl.shaderSource(sh, code);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
          throw new Error(gl.getShaderInfoLog(sh) || 'Shader compile error');
        }
        gl.attachShader(program, sh);
        gl.deleteShader(sh);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program) || 'Program link error');
      }
      gl.useProgram(program);

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(program, 'point');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

      const uniformKeys = ['center', 'radius', 'night', 'dusk', 'detail', 'world', 'cloud', 'relief'] as const;
      rt.uniforms = Object.fromEntries(uniformKeys.map((k) => [k, gl.getUniformLocation(program, k)]));

      if (!rt.reliefImg || !rt.cloudImg) {
        const [relief, clouds] = await Promise.all([
          preloadImage(ASSET_MANIFEST.globe.terrain),
          preloadImage(ASSET_MANIFEST.globe.veil),
        ]);
        rt.reliefImg = relief;
        rt.cloudImg = clouds;
      } else {
        await Promise.all([
          rt.reliefImg.decode().catch(() => {}),
          rt.cloudImg.decode().catch(() => {}),
        ]);
      }

      if (run !== rt.gen || rt.lost) return;

      const nav = navigator as NavigatorWithMemory;
      const limit = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE) as number, (nav.deviceMemory ?? 8) <= 4 ? 3072 : 6000);
      for (let i = 0; i < 2; i++) {
        let source: TexImageSource = i ? rt.cloudImg! : rt.reliefImg!;
        const imgSrc = i ? rt.cloudImg! : rt.reliefImg!;
        if (imgSrc.width > limit) {
          const c = document.createElement('canvas');
          c.width = limit;
          c.height = limit / 2;
          c.getContext('2d')?.drawImage(imgSrc, 0, 0, c.width, c.height);
          source = c;
        }
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.uniform1i(i ? rt.uniforms.cloud : rt.uniforms.relief, i);
      }

      if (gl.getError() !== gl.NO_ERROR) throw new Error('Texture upload failed');

      rt.ready = true;
      rt.loading = false;
      root.dataset.render = 'webgl2';
      const fb = byId('fa-fallback');
      if (fb) fb.hidden = true;
      const off = byId('fa-offline');
      if (off) off.hidden = true;
      canvas.removeAttribute('aria-disabled');
      setTools(true);
      resize();
      if (
        rt.entry &&
        !rt.motion.matches &&
        rt.phase === 'idle' &&
        !rt.saved &&
        !rt.fly &&
        rt.cam.lon === rt.home.lon
      ) {
        rt.cam.lon = rt.home.lon - 9;
        rt.cam.zoom = 0.955;
        rt.go(rt.home, 950);
      }
      rt.entry = false;
      rt.request();
    } catch (e) {
      if (run === rt.gen) {
        rt.loading = false;
        fallback(e instanceof Error ? e.message : String(e));
      }
    }
  }

  function resize(): void {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) return;
    const compact = w < 590;
    const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(1800000 / (w * h)));
    rt.dims = {
      w,
      h,
      scale,
      cx: w * (compact ? 0.54 : 0.51),
      cy: h * 0.505,
      r: Math.min(w * (compact ? 0.375 : 0.438), h * 0.438),
    };
    topcoat.width = Math.round(w * scale);
    topcoat.height = Math.round(h * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    if (rt.initialized && rt.ready && !rt.lost) {
      const hint = byId('life-globe-hint');
      if (hint) {
        hint.textContent =
          rt.dims.w < 600
            ? tr(rt.lang, '单指拖动旋转 · 双指缩放 · 轻触地点', 'Drag to rotate · Pinch to zoom · Tap a place')
            : tr(
                rt.lang,
                '拖动旋转 · 点击地点或路线 · Shift + 滚轮缩放',
                'Drag to rotate · Select a place or route · Shift + wheel to zoom'
              );
      }
    }
    rt.request();
  }

  function surface(): void {
    if (!rt.ready || !rt.gl) return;
    const gl = rt.gl;
    const { w, h, cx, cy, scale } = rt.dims;
    const s = scale * rt.quality;
    const W = Math.round(w * s);
    const K = Math.round(h * s);
    if (canvas.width !== W || canvas.height !== K) {
      canvas.width = W;
      canvas.height = K;
      gl.viewport(0, 0, W, K);
    }
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(rt.uniforms.center, cx * s, K - cy * s);
    gl.uniform1f(rt.uniforms.radius, rt.R * s);
    gl.uniformMatrix3fv(rt.uniforms.world, false, [...rt.east, ...rt.north, ...rt.look]);
    gl.uniform1f(rt.uniforms.night, rt.night ? 1 : 0);
    gl.uniform1f(rt.uniforms.dusk, root.dataset.atmosphere === 'dusk' ? 1 : 0);
    gl.uniform1f(rt.uniforms.detail, rt.cam.zoom > 5 ? 0.28 : 0.92);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function circle(
    x: number,
    y: number,
    r: number,
    fill: string | CanvasGradient | null,
    stroke: string | CanvasGradient | null,
    width = 1
  ): void {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.lineWidth = width;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function dial(): void {
    const { cx, cy, r } = rt.dims;
    if (rt.cam.zoom > 1.19) return;
    ctx.save();
    ctx.globalAlpha = clamp((1.19 - rt.cam.zoom) * 7, 0, 1);
    ctx.translate(cx, cy);
    const rr = rt.R + clamp(r * 0.043, 6, 15);
    const chroma = rt.night ? '#cfa773' : '#84602e';
    const gold = ctx.createLinearGradient(-rt.R, -rt.R, rt.R, rt.R);
    ['#644827', '#f1daa0', '#9b723c', '#695431', '#d7be83', '#6b5028'].forEach((c, i) =>
      gold.addColorStop(i / 5, c)
    );
    circle(0, 0, rt.R + 0.8, null, gold, 1.8);
    circle(0, 0, rr + 5, null, gold, 1);
    ctx.strokeStyle = chroma;
    ctx.fillStyle = chroma;
    for (let i = 0; i < 360; i += r < 185 ? 2 : 1) {
      const a = i * RAD;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const l = i % 30 === 0 ? 9 : i % 10 === 0 ? 6 : i % 5 === 0 ? 4 : 2;
      ctx.lineWidth = i % 30 === 0 ? 1 : 0.48;
      ctx.beginPath();
      ctx.moveTo((rr + 5 - l) * c, (rr + 5 - l) * s);
      ctx.lineTo((rr + 5) * c, (rr + 5) * s);
      ctx.stroke();
    }
    if (r > 215) {
      ctx.font = '11px Georgia';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < 360; i += 30) {
        const angle = i * RAD;
        const n =
          i === 0
            ? 'N'
            : i === 90
              ? 'E'
              : i === 180
                ? 'S'
                : i === 270
                  ? 'W'
                  : `${Math.abs(90 - (i % 180))}°`;
        ctx.fillText(n, (rr + 17) * Math.sin(angle), -(rr + 17) * Math.cos(angle));
      }
    }
    ctx.restore();
  }

  const onscreen = ({ x, y }: ProjectedPt, m = 0): boolean =>
    x >= m && x <= rt.dims.w - m && y >= m && y <= rt.dims.h - m;

  function linePath(points: Vec3[]): void {
    let last: ProjectedPt | null = null;
    ctx.beginPath();
    for (const v of points) {
      const p = project(rt, v);
      if (p) {
        if (last) ctx.lineTo(p.x, p.y);
        else ctx.moveTo(p.x, p.y);
      }
      last = p;
    }
  }

  function arcLinePath(points: Array<{ v: Vec3; h: number }>): void {
    let last: ProjectedPt | null = null;
    ctx.beginPath();
    for (const v of points) {
      const p = project(rt, v.v, v.h);
      if (p) {
        if (last) ctx.lineTo(p.x, p.y);
        else ctx.moveTo(p.x, p.y);
      }
      last = p;
    }
  }

  function borders(): void {
    ctx.save();
    ctx.lineJoin = 'round';
    const horizonAngle = Math.acos(1 / 4.2);
    for (const o of rt.regions) {
      if (!o.borders) {
        let maxAng = 0;
        o.borders = o.raw.map((a) => {
          const l: Vec3[] = [];
          for (let i = 0; i < a.length; i += 2) {
            const v = unit([a[i], a[i + 1]]);
            maxAng = Math.max(maxAng, arcLength(o.v, v));
            l.push(v);
          }
          if (l.length) l.push(l[0]);
          return l;
        });
        o.boundCos = Math.cos(Math.min(Math.PI, horizonAngle + maxAng + 0.05));
      }
      if (o.id !== '010' && dot(o.v, rt.look) < (o.boundCos ?? -1)) continue;
      const hoverPlace = rt.hover?.kind === 'place' ? rt.hover.item : null;
      const focus =
        rt.current === o ||
        hoverPlace === o ||
        (hoverPlace != null && isPlaceItem(hoverPlace) && hoverPlace.parent === o);
      const lit = o.cities.length
        ? o.cities.some((v) => getStatus(rt, v) !== 'idle')
        : getStatus(rt, o) !== 'idle';
      ctx.strokeStyle = focus
        ? rt.night
          ? '#f0a277e0'
          : '#94361cd4'
        : lit
          ? rt.night
            ? '#d9b1787c'
            : '#6b3d1d86'
          : o.kind === 'cn'
            ? rt.night
              ? '#cdb79647'
              : '#54391e56'
            : rt.night
              ? '#cdb7963d'
              : '#4d351a60';
      ctx.lineWidth = focus
        ? 1.45
        : lit
          ? rt.cam.zoom > 1.5
            ? 1.02
            : 0.82
          : rt.cam.zoom > 1.5
            ? 0.82
            : 0.6;
      for (const line of o.borders) {
        linePath(line);
        if (focus) {
          ctx.fillStyle = rt.night ? 'rgba(240,162,119,0.13)' : 'rgba(150,62,45,0.11)';
          ctx.fill();
        }
        ctx.stroke();
      }
    }
    if (rt.current?.detail) {
      if (!rt.current.lines) rt.current.lines = shapeLines(rt.current.detail);
      ctx.lineWidth = 0.88;
      ctx.strokeStyle = rt.night ? '#d6be9b7a' : '#44311e82';
      for (const line of rt.current.lines) {
        linePath(line);
        ctx.stroke();
      }
      if (rt.city) {
        const key = rt.city.sub || rt.city.zh;
        if (rt.city.parts == null) rt.city.parts = shapeLines(rt.current.detail, key);
        ctx.lineWidth = 1.75;
        ctx.strokeStyle = rt.night ? '#f0a277' : '#983d21';
        for (const line of rt.city.parts) {
          linePath(line);
          ctx.fillStyle = rt.night ? 'rgba(240,162,119,0.16)' : 'rgba(152,61,33,0.13)';
          ctx.fill();
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  function routes(): void {
    rt.arcHits = [];
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const zoomRatio = rt.dims.r > 0 ? rt.R / rt.dims.r : rt.cam.zoom;
    const trailStrokeScale = clamp(zoomRatio, 0.85, 2.8);
    const routeStrokeScale = clamp(Math.pow(zoomRatio, 0.35), 0.9, 1.75);
    const primary = rt.records[rt.index];
    const ordered = [...rt.records.filter((v) => v !== primary), ...(primary ? [primary] : [])];
    for (const o of ordered) {
      if (!o?.pts.length) continue;
      const on = o === primary;
      const hot = rt.hover?.kind === 'trip' && rt.hover.item === o;
      const segments: [ProjectedPt, ProjectedPt][] = [];
      let prev: ProjectedPt | null = null;
      for (const v of o.pts) {
        const p = project(rt, v.v, v.h);
        if (p && prev && (onscreen(p, -12) || onscreen(prev, -12))) {
          segments.push([prev, p]);
        }
        prev = p;
      }
      if (!segments.length) continue;
      rt.arcHits.push({ item: o, segments });
      ctx.beginPath();
      for (const [a, b] of segments) {
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
      }
      ctx.globalAlpha = on || hot ? 1 : rt.current ? 0.22 : 0.78;
      ctx.lineWidth = (on || hot ? 3.4 : 1.7) * routeStrokeScale;
      ctx.strokeStyle =
        on || hot
          ? rt.night
            ? '#241c15d8'
            : '#fff4c8de'
          : rt.night
            ? '#211b1588'
            : '#fff1c388';
      ctx.stroke();
      ctx.lineWidth = (on || hot ? 1.95 : 1.1) * routeStrokeScale;
      ctx.strokeStyle =
        on || hot
          ? rt.night
            ? '#f0a277'
            : '#943418'
          : rt.night
            ? '#d6a96fd8'
            : '#7d4924dc';
      ctx.stroke();
      if (on && rt.phase !== 'idle') {
        arcLinePath(o.pts.slice(0, Math.ceil(rt.progress * (o.pts.length - 1)) + 1));
        ctx.strokeStyle = '#f7d88e';
        ctx.lineWidth = 2.65 * trailStrokeScale;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function computeEntityScale(): {
    zoomRatio: number;
    vehicleBase: number;
    chibiBase: number;
    vehicle: number;
    chibi: number;
  } {
    const zoomRatio = rt.dims.r > 0 ? rt.R / rt.dims.r : rt.cam.zoom;
    const vehicleBase = rt.dims.w < 560 ? 0.45 : 0.58;
    const chibiBase = rt.dims.w < 560 ? 0.42 : 0.58;
    return {
      zoomRatio,
      vehicleBase,
      chibiBase,
      vehicle: vehicleBase * zoomRatio,
      chibi: chibiBase * zoomRatio,
    };
  }

  function vehicle(): void {
    const scInfo = computeEntityScale();
    rt.entityScale.zoomRatio = scInfo.zoomRatio;
    rt.entityScale.vehicleBase = scInfo.vehicleBase;
    rt.entityScale.chibiBase = scInfo.chibiBase;
    rt.entityScale.vehicle = scInfo.vehicle;
    rt.entityScale.chibi = scInfo.chibi;
    rt.entityScale.activeKind = null;
    rt.entityScale.activeScale = 0;
    rt.entityScale.transport = null;
    rt.entityScale.anchor = null;

    const trip = rt.records[rt.index];
    if (!trip?.at || rt.phase === 'idle') return;
    const p = trip.at(rt.progress);
    const a = project(rt, p.v, p.h);
    const cullMargin = -Math.ceil(85 * Math.max(1, scInfo.zoomRatio));
    if (!a || !onscreen(a, cullMargin)) return;
    ctx.save();
    if (rt.phase === 'travel') {
      const q = trip.at(clamp(rt.progress + 0.012, 0, 1));
      const b = project(rt, q.v, q.h);
      const angle = b ? Math.atan2(b.y - a.y, b.x - a.x) : 0;
      LifeAnimeArt.drawAnimeVehicle(
        ctx,
        trip.t.transport,
        a.x,
        a.y,
        angle,
        rt.animTime,
        scInfo.vehicle
      );
      rt.entityScale.activeKind = 'vehicle';
      rt.entityScale.activeScale = scInfo.vehicle;
      rt.entityScale.transport = LifeAnimeArt.normalizeTransport(trip.t.transport);
      rt.entityScale.anchor = { x: Number(a.x.toFixed(2)), y: Number(a.y.toFixed(2)) };
    } else if (rt.hold < 2.05 && !rt.motion.matches) {
      const sc = scInfo.chibi;
      ctx.translate(a.x, a.y);
      ctx.scale(sc, sc);
      ctx.translate(-800, -450);
      LifeAnimeArt.drawOnMapChibiGathering(
        ctx,
        trip.t,
        [800, 450],
        rt.animTime,
        rt.hold,
        rt.mode,
        false,
        { noClamp: true }
      );
      rt.entityScale.activeKind = 'chibi';
      rt.entityScale.activeScale = sc;
      rt.entityScale.transport = LifeAnimeArt.normalizeTransport(trip.t.transport);
      rt.entityScale.anchor = { x: Number(a.x.toFixed(2)), y: Number(a.y.toFixed(2)) };
    }
    ctx.restore();
  }

  function labels(): void {
    const big = rt.dims.w > 580;
    const prime = rt.records[rt.index];
    const boxes: Array<{ x: number; y: number; w: number; h: number }> = [];
    const priority = new Set<string>();
    rt.overlayPins = [];
    rt.pickLabels = [];
    const all: Array<ProjectedPt & { n: number; item: PlaceOrRegion; major: boolean }> = [];

    const candidate = (item: PlaceOrRegion | null | undefined, n: number, major = false) => {
      if (!item?.v || priority.has(item.key)) return;
      priority.add(item.key);
      const p = project(rt, item.v);
      if (p && onscreen(p, 4) && p.fade > 0.05) all.push({ ...p, n, item, major });
    };

    const focus: PlaceOrRegion | undefined = rt.city || rt.current || prime?.place;
    candidate(focus, 0, true);
    for (const r of rt.records) if (r.t.isResidence) candidate(r.place, 1, true);
    if (rt.current) for (const p of rt.current.cities) candidate(p, 2);
    for (const r of rt.records) candidate(r.place, 3);
    for (const p of rt.places) if (getStatus(rt, p) !== 'idle') candidate(p, 4);

    for (const p of all) {
      const duplicate = rt.overlayPins.find((q) => Math.hypot(q.x - p.x, q.y - p.y) < (p.n <= 3 ? 10 : 14));
      if (duplicate) {
        duplicate.group.push(p.item);
        continue;
      }
      rt.overlayPins.push({ ...p, group: [p.item] });
    }

    for (const p of rt.overlayPins) {
      const on = p.n === 0;
      const st = getStatus(rt, p.item);
      const isHome = st === 'current';
      const isPast = st === 'past';
      const multi = p.group.length > 1;
      const r = on ? 6.4 : isHome || isPast ? 5 : multi ? 4.4 : 3.4;
      ctx.globalAlpha = p.fade;
      if (on || isHome) {
        circle(
          p.x,
          p.y,
          r + 4,
          rt.night ? '#f0a27736' : '#fff9d444',
          rt.night ? '#f6e9cee0' : '#fff9e8e8',
          1.4
        );
      } else if (multi) {
        circle(p.x, p.y, r + 3.2, 'transparent', rt.night ? '#cda875c4' : '#7f5626c0', 1.15);
      }
      circle(p.x, p.y, r + 0.4, '#31261983', null);
      circle(
        p.x,
        p.y - 0.7,
        r,
        on
          ? rt.night
            ? '#e06a45'
            : '#af3219'
          : isHome
            ? '#983e2c'
            : isPast
              ? '#614524'
              : st === 'idle'
                ? '#447179'
                : '#a8592a',
        '#fff8da',
        on ? 2 : 1.4
      );
      if (on) circle(p.x - 1, p.y - 2, 1.35, '#ffeebb', null);
      boxes.push({ x: p.x - r - 2, y: p.y - r - 2, w: 2 * r + 4, h: 2 * r + 4 });
    }

    // Reserve gentle vertical clearance around scaled arrival chibis so city labels don't overlap faces
    if (rt.phase === 'arrive' && rt.hold < 2.05 && !rt.motion.matches && prime?.at) {
      const pChibi = prime.at(rt.progress);
      const aChibi = project(rt, pChibi.v, pChibi.h);
      const scChibi = computeEntityScale().chibi;
      if (aChibi && scChibi <= 1.9) {
        const halfW = 24 * scChibi;
        const hBox = 48 * scChibi;
        boxes.push({ x: aChibi.x - halfW, y: aChibi.y - hBox, w: halfW * 2, h: hBox + 6 });
      }
    }

    const overlaps = (b: { x: number; y: number; w: number; h: number }) =>
      boxes.some(
        (c) => c.x < b.x + b.w + 3 && c.x + c.w + 3 > b.x && c.y < b.y + b.h + 3 && c.y + c.h + 3 > b.y
      );

    const drawLabel = (
      p: ProjectedPt & { group?: PlaceOrRegion[] },
      s: string,
      kind: number,
      pinRef?: (typeof rt.overlayPins)[number]
    ): boolean => {
      if (!s || p.fade < 0.28) return false;
      const primary = kind === 0;
      const marker = kind <= 1;
      const font = primary ? (big ? 16 : 14) : marker ? (big ? 13 : 11.5) : big ? 12 : 10.5;
      const size = marker ? (big ? 26 : 21) : 16;
      ctx.font = `${primary ? '600 ' : ''}${font}px Georgia,"Microsoft YaHei",sans-serif`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      const suffix = marker && p.group && p.group.length > 1 ? ` +${p.group.length - 1}` : '';
      const textLabel = s + suffix;
      const width = ctx.measureText(textLabel).width + (marker ? 15 : 4);
      const side = p.x > rt.dims.cx ? 1 : -1;
      const candidates: Array<[number, number]> = marker
        ? [
            [side, -1],
            [side, 1],
            [-side, -1],
            [-side, 1],
            [side, -2],
            [-side, -2],
            [side, 2],
            [-side, 2],
          ]
        : [[0, 0]];
      for (const [u, v] of candidates) {
        const x = p.x + u * (width / 2 + (big ? 23 : 13));
        const y = p.y + v * (big ? 24 : 17);
        const b = { x: x - width / 2, y: y - size / 2, w: width, h: size };
        if (b.x < 2 || b.x + width > rt.dims.w - 2 || b.y < 5 || b.y + size > rt.dims.h - 5 || overlaps(b)) {
          continue;
        }
        ctx.globalAlpha = p.fade * (marker ? 1 : 0.82);
        if (marker && pinRef) {
          ctx.strokeStyle = primary
            ? rt.night
              ? '#f0a277'
              : '#943418'
            : rt.night
              ? '#cda875'
              : '#65401d';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(p.x + u * 5, p.y + Math.sign(v) * 4);
          ctx.lineTo(x - u * (width / 2), y);
          ctx.stroke();
          ctx.fillStyle = primary
            ? rt.night
              ? '#a7472d'
              : '#923c27'
            : rt.night
              ? '#2b251ff2'
              : '#fff8e8f5';
          ctx.shadowColor = '#28180844';
          ctx.shadowBlur = 4;
          ctx.shadowOffsetY = 1;
          ctx.fillRect(b.x, b.y, width, size);
          ctx.shadowColor = 'transparent';
          if (!primary && rt.night) {
            ctx.strokeStyle = '#cda87566';
            ctx.lineWidth = 0.8;
            ctx.strokeRect(b.x + 0.4, b.y + 0.4, width - 0.8, size - 0.8);
          }
          ctx.fillStyle = primary ? '#fff6e4' : rt.night ? '#f4e7ce' : '#302920';
          ctx.fillText(textLabel, x, y + 0.45);
          rt.pickLabels.push({ ...b, p: pinRef });
        } else {
          ctx.lineWidth = 2.5;
          ctx.strokeStyle =
            kind === 3
              ? rt.night
                ? '#0d1e20a0'
                : '#122e2f85'
              : rt.night
                ? '#1d1712a8'
                : '#fff6e394';
          ctx.strokeText(textLabel, x, y);
          ctx.fillStyle = kind === 3 ? '#fff6d9' : rt.night ? '#f2e5cb' : '#35291d';
          ctx.fillText(textLabel, x, y);
        }
        boxes.push(b);
        return true;
      }
      return false;
    };

    let count = 0;
    for (const p of rt.overlayPins) {
      if (!p.major && count >= (big ? 7 : 3) + (rt.cam.zoom > 1.8 ? 4 : 0)) break;
      if (!p.major && !rt.current && p.n > 3 && rt.cam.zoom < 1.5) continue;
      if (drawLabel(p, shortName(rt.lang, p.item), p.n === 0 ? 0 : 1, p)) count++;
    }
    for (const o of rt.extras) {
      const p = project(rt, o.v);
      if (p && onscreen(p, 22)) {
        drawLabel(p, tr(rt.lang, o.zh.split('').join('  '), o.en), o.ocean ? 3 : 2);
      }
    }
    if (rt.cam.zoom > 1.18) {
      for (const o of rt.regions) {
        if (o === rt.current || o === focus || dot(rt.look, o.v) < 0.35) continue;
        const p = project(rt, o.v);
        if (p && onscreen(p, 30)) drawLabel(p, shortName(rt.lang, o), 2);
      }
    }
    ctx.globalAlpha = 1;
  }

  function paint(): void {
    if (!rt.dims.w || !rt.ready || rt.lost) return;
    basis(rt);
    surface();
    ctx.clearRect(0, 0, rt.dims.w, rt.dims.h);
    dial();
    borders();
    routes();
    labels();
    vehicle();
    rt.frames++;
    const posText = `${coord([rt.cam.lon, rt.cam.lat])}  /  ${rt.cam.zoom.toFixed(1)}×`;
    const posEl = byId('fa-position');
    if (posEl && posEl.textContent !== posText) posEl.textContent = posText;
    const bar = root.querySelector<HTMLElement>('.fa-track i');
    if (bar) {
      bar.style.transform = `scaleX(${(rt.index + (rt.phase === 'idle' ? 1 : rt.progress)) / Math.max(1, rt.trips.length)})`;
    }
  }

  function pick(x: number, y: number, touch = false): PickResult | null {
    for (const b of rt.pickLabels) {
      if (x > b.x - 3 && x < b.x + b.w + 3 && y > b.y - 4 && y < b.y + b.h + 4) {
        return { kind: 'place', item: b.p.item, group: b.p.group };
      }
    }
    let nearPin: (typeof rt.overlayPins)[number] | null = null;
    let d = touch ? 22 : 11;
    for (const p of rt.overlayPins) {
      const l = Math.hypot(x - p.x, y - p.y);
      if (l < d) {
        nearPin = p;
        d = l;
      }
    }
    if (nearPin) return { kind: 'place', item: nearPin.item, group: nearPin.group };

    let nearTrip: PickResult | null = null;
    d = touch ? 9 : 4.6;
    for (const hit of rt.arcHits) {
      for (const [a, b] of hit.segments) {
        const u = b.x - a.x;
        const v = b.y - a.y;
        const t = clamp(((x - a.x) * u + (y - a.y) * v) / (u * u + v * v || 1), 0, 1);
        const l = Math.hypot(x - a.x - t * u, y - a.y - t * v);
        if (l < d) {
          nearTrip = { kind: 'trip', item: hit.item };
          d = l;
        }
      }
    }
    if (nearTrip) return nearTrip;

    const geo = intersect(rt, x, y);
    if (!geo) return null;

    if (rt.current?.detail && rt.cam.zoom > 1.5) {
      for (const sub of rt.current.detail.sub) {
        if (!sub._faRings) {
          const inv = inverter(rt.current.detail);
          const rs = sub.d.split('M').slice(1).map((path) => {
            const p = path.match(/-?[\d.]+/g)?.map(Number) || [];
            const ll: number[] = [];
            for (let i = 0; i < p.length; i += 2) ll.push(...inv([p[i], p[i + 1]]));
            return ring(ll);
          });
          Object.defineProperty(sub, '_faRings', { value: rs, enumerable: false });
        }
        const rings = sub._faRings as RingGeom[];
        if (rings.some((r) => inside(r, geo[0], geo[1]))) {
          const match = rt.current.cities.find(
            (p) => p.zh === sub.zh || p.sub === sub.en || p.sub === sub.zh
          );
          if (match) return { kind: 'place', item: match };
        }
      }
    }
    const obj = hitGeo(rt, geo[0], geo[1]);
    return obj ? { kind: 'place', item: obj } : null;
  }

  rt.startSurface = startSurface;
  rt.resize = resize;
  rt.fallback = fallback;
  rt.paint = paint;
  rt.pick = pick;
}
