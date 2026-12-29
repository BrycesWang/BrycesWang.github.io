/**
 * ACT 04: Demand-driven rAF loop, great-circle flight, pointer/pinch/wheel/keyboard
 * interaction, offscreen IntersectionObserver hibernation, WebGL context recovery,
 * and atmosphere/sound synchronization.
 */

import { getAtmosphereMood, subscribeAtmosphere, subscribeSound } from '../store';
import {
  RAD,
  DEG,
  byId,
  clamp,
  cue,
  esc,
  getStatus,
  isPlaceItem,
  labelName,
  lin,
  norm,
  shortName,
  slerp,
  stateName,
  toLL,
  tr,
  txt,
  unit,
  wrap,
} from './geo';
import type { AtlasTab, CameraState, GlobeRuntime, PickResult } from './types';

const MIN_ZOOM = 0.85;
const MAX_ZOOM = 6.5;
const SPEEDS = [0.75, 1, 1.5, 2] as const;

interface TrackedPointer {
  x: number;
  y: number;
  sx: number;
  sy: number;
  type: string;
}

export function attachGlobeInteraction(
  rt: GlobeRuntime,
  ensureDataReady: () => Promise<void>
): void {
  const { root, stage, canvas } = rt;
  const pointers = new Map<number, TrackedPointer>();
  let dragging = false;
  let dragMoved = false;
  let lastX = 0;
  let lastY = 0;
  let lastT = 0;
  let pinchDist = 0;
  let pinchZoom = 1;
  let pinchMid: [number, number] | null = null;

  const rtInternal = rt as GlobeRuntime & {
    _save?: () => void;
    _focusEl?: (el: Element | null | undefined) => void;
  };

  function go(target: Partial<CameraState>, ms = 680): void {
    if (!target) return;
    const targetLon = wrap(target.lon ?? rt.cam.lon);
    const targetLat = clamp(target.lat ?? rt.cam.lat, -84, 84);
    const targetZoom = clamp(target.zoom ?? rt.cam.zoom, MIN_ZOOM, MAX_ZOOM);
    rt.dxdt = 0;
    rt.dydt = 0;
    if (rt.motion.matches || ms <= 0 || !rt.ready) {
      rt.cam.lon = targetLon;
      rt.cam.lat = targetLat;
      rt.cam.zoom = targetZoom;
      rt.fly = null;
      rt.dirty = true;
      request();
      return;
    }
    rt.fly = {
      start: 0,
      dur: Math.max(120, ms),
      fromVec: unit([rt.cam.lon, rt.cam.lat]),
      toVec: unit([targetLon, targetLat]),
      fromZoom: rt.cam.zoom,
      toZoom: targetZoom,
      targetLon,
      targetLat,
    };
    rt.dirty = true;
    request();
  }

  function stopLoop(): void {
    if (rt.frame) {
      cancelAnimationFrame(rt.frame);
      rt.frame = 0;
    }
    rt.last = 0;
    rt.rendering = false;
  }

  function request(): void {
    rt.dirty = true;
    if (!rt.visible || !rt.active || !rt.ready || rt.lost) return;
    if (!rt.frame) rt.frame = requestAnimationFrame(tick);
  }

  function tick(ts: number): void {
    rt.frame = 0;
    if (!rt.visible || !rt.active || !rt.ready || rt.lost) {
      rt.rendering = false;
      rt.last = 0;
      return;
    }
    rt.rendering = true;
    const dt = rt.last ? clamp((ts - rt.last) / 1000, 0.001, 0.08) : 0.016;
    rt.last = ts;
    if (dt > 0.045) rt.quality = Math.max(0.74, rt.quality - 0.07);
    else if (dt < 0.022 && rt.quality < 1) rt.quality = Math.min(1, rt.quality + 0.04);

    let moving = false;
    if (rt.fly) {
      if (!rt.fly.start) rt.fly.start = ts;
      const u = clamp((ts - rt.fly.start) / rt.fly.dur, 0, 1);
      const ease = 1 - Math.pow(1 - u, 3);
      const [lon, lat] = toLL(slerp(rt.fly.fromVec, rt.fly.toVec, ease));
      rt.cam.lon = u >= 1 ? rt.fly.targetLon : wrap(lon);
      rt.cam.lat = u >= 1 ? rt.fly.targetLat : clamp(lat, -84, 84);
      rt.cam.zoom =
        u >= 1
          ? rt.fly.toZoom
          : rt.fly.fromZoom * Math.pow(rt.fly.toZoom / rt.fly.fromZoom, ease);
      if (u >= 1) rt.fly = null;
      moving = true;
    } else if (!dragging && (Math.abs(rt.dxdt) > 0.04 || Math.abs(rt.dydt) > 0.04)) {
      rt.cam.lon = wrap(rt.cam.lon + rt.dxdt * dt);
      rt.cam.lat = clamp(rt.cam.lat + rt.dydt * dt, -84, 84);
      const decay = Math.exp(-dt * 6.4);
      rt.dxdt *= decay;
      rt.dydt *= decay;
      if (Math.abs(rt.dxdt) <= 0.04) rt.dxdt = 0;
      if (Math.abs(rt.dydt) <= 0.04) rt.dydt = 0;
      moving = true;
    }

    if (rt.playing) {
      const trip = rt.records[rt.index];
      rt.animTime += dt;
      if (!trip?.pts.length || !trip.at) {
        rt.playing = false;
        rt.phase = 'idle';
        rt.controls();
      } else if (!rt.fly) {
        if (rt.phase === 'travel') {
          rt.progress = Math.min(1, rt.progress + (dt * rt.speed) / trip.duration);
          if (rt.follow && !dragging) {
            const targetV = trip.at(rt.progress).v;
            const curV = unit([rt.cam.lon, rt.cam.lat]);
            const [lon, lat] = toLL(slerp(curV, targetV, 1 - Math.exp(-dt * 4.5)));
            rt.cam.lon = wrap(lon);
            rt.cam.lat = clamp(lat, -84, 84);
          }
          if (rt.progress >= 1) {
            rt.progress = 1;
            rt.phase = 'arrive';
            rt.hold = 0;
            cue(rt);
          }
        } else if (rt.phase === 'arrive') {
          rt.hold += dt * rt.speed;
          if (rt.hold >= (rt.motion.matches ? 1.1 : 2.2)) {
            if (rt.mode === 'solo') {
              rt.phase = 'done';
              rt.playing = false;
              rt.controls();
            } else {
              rt.index = (rt.index + 1) % rt.trips.length;
              rt.phase = 'travel';
              rt.progress = 0;
              rt.hold = 0;
              rt.story();
              const next = rt.records[rt.index];
              if (rt.follow && next?.pts.length && next.start && next.end && next.arc != null) {
                const [lon, lat] = toLL(slerp(next.start, next.end, 0.5));
                const zoom = clamp(0.92 / (Math.sin(next.arc / 2) * 1.32 + 0.13), 0.94, 4.1);
                go({ lon, lat, zoom }, 620);
              }
            }
          }
        }
      }
      moving = moving || rt.playing;
    }

    rt.paint();
    rt.dirty = false;
    if (moving || rt.dirty) {
      rt.frame = requestAnimationFrame(tick);
    } else {
      rt.last = 0;
      rt.rendering = false;
    }
  }

  function hideHover(): void {
    const changed = Boolean(rt.hover);
    rt.hover = null;
    const tt = byId('life-tooltip');
    if (tt) tt.hidden = true;
    canvas.style.cursor = dragging ? 'grabbing' : 'grab';
    if (changed) request();
  }

  function showHover(hit: PickResult | null, x: number, y: number): void {
    const tt = byId('life-tooltip');
    if (!tt) return;
    if (!hit) {
      hideHover();
      return;
    }
    const prev = rt.hover?.item;
    rt.hover = hit;
    if (hit.kind === 'trip') {
      const t = hit.item.t;
      tt.innerHTML = `<strong>${esc(
        `${txt(rt.lang, t.origin)} → ${txt(rt.lang, t.destination)}`
      )}</strong><br><span>${esc(`${txt(rt.lang, t.time)} · ${txt(rt.lang, t.title)}`)}</span>`;
    } else {
      const o = hit.item;
      const st = stateName(rt.lang, getStatus(rt, o));
      if (hit.group && hit.group.length > 1) {
        const names =
          hit.group
            .slice(0, 4)
            .map((p) => shortName(rt.lang, p))
            .join(' · ') + (hit.group.length > 4 ? '…' : '');
        const sub =
          rt.cam.zoom < 3.4
            ? tr(rt.lang, '点击放大查看相邻地点', 'Click to zoom into nearby places')
            : `${isPlaceItem(o) ? `${shortName(rt.lang, o.parent)} · ` : ''}${st}`;
        tt.innerHTML = `<strong>${esc(names)}</strong><br><span>${esc(sub)}</span>`;
      } else {
        const sub = [isPlaceItem(o) ? labelName(rt.lang, o.parent) : '', st, txt(rt.lang, o.period)]
          .filter(Boolean)
          .join(' · ');
        tt.innerHTML = `<strong>${esc(labelName(rt.lang, o))}</strong>${
          sub ? `<br><span>${esc(sub)}</span>` : ''
        }`;
      }
    }
    tt.hidden = false;
    const w = tt.offsetWidth || 180;
    const h = tt.offsetHeight || 52;
    const left = clamp(x + 16, 8, Math.max(8, rt.dims.w - w - 10));
    const top = y - h - 14 > 8 ? y - h - 14 : clamp(y + 18, 8, Math.max(8, rt.dims.h - h - 10));
    tt.style.left = `${left}px`;
    tt.style.top = `${top}px`;
    canvas.style.cursor = 'pointer';
    if (prev !== hit.item) request();
  }

  function zoomBy(factor: number): void {
    if (!rt.ready || rt.lost) return;
    go({ lon: rt.cam.lon, lat: rt.cam.lat, zoom: clamp(rt.cam.zoom * factor, MIN_ZOOM, MAX_ZOOM) }, 240);
  }

  function resetView(): void {
    rt.playing = false;
    rt.phase = 'idle';
    rt.mode = 'tour';
    rt.progress = 0;
    rt.hold = 0;
    rt.dxdt = 0;
    rt.dydt = 0;
    if (rt.saved) {
      rt.leave();
      return;
    }
    rt.panel('story');
    rt.story();
    go(rt.home, 680);
    cue(rt);
  }

  const stageXY = (e: PointerEvent): [number, number] => {
    const rect = stage.getBoundingClientRect();
    return [e.clientX - rect.left, e.clientY - rect.top];
  };

  const pinchMetrics = () => {
    const [a, b] = [...pointers.values()];
    return {
      dist: Math.hypot(b.x - a.x, b.y - a.y),
      mid: [(a.x + b.x) / 2, (a.y + b.y) / 2] as [number, number],
    };
  };

  function onPointerDown(e: PointerEvent): void {
    if (!rt.ready || rt.lost || (e.pointerType === 'mouse' && e.button !== 0)) return;
    try {
      canvas.setPointerCapture?.(e.pointerId);
    } catch {
      // Synthetic pointer events may reject capture
    }
    rt.fly = null;
    rt.dxdt = 0;
    rt.dydt = 0;
    pointers.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
      sx: e.clientX,
      sy: e.clientY,
      type: e.pointerType,
    });
    if (pointers.size === 1) {
      dragging = true;
      dragMoved = false;
      lastX = e.clientX;
      lastY = e.clientY;
      lastT = performance.now();
      canvas.style.cursor = 'grabbing';
    } else if (pointers.size === 2) {
      dragging = true;
      dragMoved = true;
      hideHover();
      const m = pinchMetrics();
      pinchDist = Math.max(10, m.dist);
      pinchZoom = rt.cam.zoom;
      pinchMid = m.mid;
    }
  }

  function onPointerMove(e: PointerEvent): void {
    if (!rt.ready || rt.lost) return;
    const p = pointers.get(e.pointerId);
    if (p) {
      p.x = e.clientX;
      p.y = e.clientY;
      if (pointers.size === 2) {
        const m = pinchMetrics();
        rt.cam.zoom = clamp(pinchZoom * (m.dist / pinchDist), MIN_ZOOM, MAX_ZOOM);
        if (pinchMid) {
          const dx = m.mid[0] - pinchMid[0];
          const dy = m.mid[1] - pinchMid[1];
          const k = DEG / Math.max(90, rt.R * 1.275);
          rt.cam.lon = wrap(rt.cam.lon - (dx * k) / Math.max(0.28, Math.cos(rt.cam.lat * RAD)));
          rt.cam.lat = clamp(rt.cam.lat + dy * k, -84, 84);
        }
        pinchMid = m.mid;
        rt.dirty = true;
        request();
        return;
      }
      if (pointers.size === 1) {
        const now = performance.now();
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        if (!dragMoved && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 6) {
          dragMoved = true;
          hideHover();
          if (rt.playing) {
            rt.playing = false;
            rt.controls();
          }
        }
        if (dragMoved) {
          const k = DEG / Math.max(90, rt.R * 1.275);
          const dlon = (-dx * k) / Math.max(0.28, Math.cos(rt.cam.lat * RAD));
          const dlat = dy * k;
          rt.cam.lon = wrap(rt.cam.lon + dlon);
          rt.cam.lat = clamp(rt.cam.lat + dlat, -84, 84);
          const dt = Math.max(0.008, (now - lastT) / 1000);
          if (!rt.motion.matches) {
            rt.dxdt = clamp(lin(rt.dxdt, dlon / dt, 0.45), -260, 260);
            rt.dydt = clamp(lin(rt.dydt, dlat / dt, 0.45), -180, 180);
          }
          rt.dirty = true;
          request();
        }
        lastX = e.clientX;
        lastY = e.clientY;
        lastT = now;
      }
      return;
    }
    if (e.pointerType === 'mouse') {
      const [x, y] = stageXY(e);
      showHover(rt.pick(x, y, false), x, y);
    }
  }

  function onPointerUp(e: PointerEvent): void {
    const wasTracked = pointers.has(e.pointerId);
    pointers.delete(e.pointerId);
    if (pointers.size === 1) {
      const rem = [...pointers.values()][0];
      lastX = rem.x;
      lastY = rem.y;
      lastT = performance.now();
      pinchMid = null;
      return;
    }
    if (pointers.size === 0) {
      dragging = false;
      pinchMid = null;
      canvas.style.cursor = rt.hover ? 'pointer' : 'grab';
      if (wasTracked && !dragMoved && e.type === 'pointerup') {
        const [x, y] = stageXY(e);
        const hit = rt.pick(x, y, e.pointerType !== 'mouse');
        if (!hit) {
          hideHover();
          return;
        }
        hideHover();
        if (hit.kind === 'trip') {
          const i = rt.records.indexOf(hit.item);
          if (i >= 0) rt.selectTrip(i, true, true);
        } else if (hit.kind === 'place') {
          if (hit.group && hit.group.length > 1 && rt.cam.zoom < 3.4) {
            rtInternal._save?.();
            const pts = hit.group.map((o) => o.v).filter((v): v is [number, number, number] => Boolean(v));
            const avg = pts.length
              ? norm(
                  pts.reduce<[number, number, number]>(
                    (acc, v) => [acc[0] + v[0], acc[1] + v[1], acc[2] + v[2]],
                    [0, 0, 0]
                  )
                )
              : hit.item.v;
            const [lon, lat] = avg ? toLL(avg) : hit.item.point;
            go({ lon, lat, zoom: clamp(Math.max(rt.cam.zoom * 1.9, 2.55), 2.55, 4.5) }, 560);
            const names = hit.group
              .slice(0, 4)
              .map((o) => shortName(rt.lang, o))
              .join(' / ');
            const ann = byId('fa-announce');
            if (ann) {
              ann.textContent = tr(
                rt.lang,
                `已放大查看相邻地点：${names}`,
                `Zoomed into nearby places: ${names}`
              );
            }
            cue(rt);
          } else {
            rt.visit(hit.item);
          }
        }
      } else if (wasTracked && dragMoved && !rt.motion.matches) {
        request();
      }
    }
  }

  function onWheel(e: WheelEvent): void {
    if (!rt.ready || rt.lost) return;
    const standalone =
      root.classList.contains('standalone-active') ||
      document.body.classList.contains('standalone-mode');
    if (!(e.shiftKey || e.ctrlKey || standalone)) return;
    e.preventDefault();
    rt.fly = null;
    rt.dxdt = 0;
    rt.dydt = 0;
    const stepDelta = clamp(e.deltaY, -140, 140);
    rt.cam.zoom = clamp(rt.cam.zoom * Math.exp(-stepDelta * 0.0024), MIN_ZOOM, MAX_ZOOM);
    rt.dirty = true;
    request();
  }

  function onCanvasKeyDown(e: KeyboardEvent): void {
    if (!rt.ready || rt.lost) return;
    const stepDeg = 12 / Math.max(0.8, rt.cam.zoom);
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      rt.fly = null;
      rt.dxdt = 0;
      rt.dydt = 0;
      rt.cam.lon = wrap(rt.cam.lon - stepDeg);
      request();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      rt.fly = null;
      rt.dxdt = 0;
      rt.dydt = 0;
      rt.cam.lon = wrap(rt.cam.lon + stepDeg);
      request();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      rt.fly = null;
      rt.dxdt = 0;
      rt.dydt = 0;
      rt.cam.lat = clamp(rt.cam.lat + stepDeg, -84, 84);
      request();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      rt.fly = null;
      rt.dxdt = 0;
      rt.dydt = 0;
      rt.cam.lat = clamp(rt.cam.lat - stepDeg, -84, 84);
      request();
    } else if (e.key === '+' || e.key === '=' || e.code === 'NumpadAdd') {
      e.preventDefault();
      zoomBy(1.25);
    } else if (e.key === '-' || e.key === '_' || e.code === 'NumpadSubtract') {
      e.preventDefault();
      zoomBy(1 / 1.25);
    } else if (e.key === '0' || e.key === 'Home' || e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      resetView();
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      rtInternal._save?.();
      rt.directory(rt.tab);
      rtInternal._focusEl?.(byId('fa-query'));
    }
  }

  function syncAtmosphere(): void {
    const forced = rt.atmosphereForced ? root.dataset.atmosphere : '';
    const storeMood = getAtmosphereMood();
    const rawMood =
      forced ||
      document.documentElement.dataset.atmosphere ||
      byId('sec-home')?.dataset.mood ||
      byId('atelier-app')?.dataset.mood ||
      document.documentElement.dataset.mood ||
      storeMood ||
      'day';
    const mapped = rawMood === 'sunset' ? 'dusk' : rawMood;
    const normMood = mapped === 'day' || mapped === 'dusk' || mapped === 'night' ? mapped : 'day';
    const prevMood = root.dataset.atmosphere || 'day';
    if (prevMood !== normMood) {
      root.dataset.atmosphere = normMood;
      window.__OSCAR_DIRECTOR__?.syncNavPolarity?.();
    }
    const nextNight = normMood === 'night';
    if (nextNight !== rt.night || prevMood !== normMood) {
      rt.night = nextNight;
      rt.dirty = true;
      request();
    }
  }

  function bindEvents(): void {
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('pointerleave', hideHover);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('keydown', onCanvasKeyDown);
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      rt.lost = true;
      rt.ready = false;
      rt.loading = false;
      hideHover();
      rt.fallback('WebGL context lost');
    });
    canvas.addEventListener('webglcontextrestored', () => {
      rt.lost = false;
      rt.ready = false;
      rt.loading = false;
      void ensureDataReady().then(() => rt.startSurface());
    });

    byId('life-globe-zoom-in')?.addEventListener('click', () => zoomBy(1.28));
    byId('life-globe-zoom-out')?.addEventListener('click', () => zoomBy(1 / 1.28));
    byId('life-globe-reset')?.addEventListener('click', resetView);
    byId('life-globe-follow')?.addEventListener('click', () => {
      rt.follow = !rt.follow;
      rt.controls();
      cue(rt);
      request();
    });
    byId('life-sound-btn')?.addEventListener('click', () => window.toggleLifeMapSound?.());
    byId('life-solo-btn')?.addEventListener('click', () => window.toggleStandalonePage?.('sec-life'));
    byId('life-tour-prev')?.addEventListener('click', () => rt.step(-1));
    byId('life-tour-next')?.addEventListener('click', () => rt.step(1));
    byId('life-tour-play')?.addEventListener('click', () => rt.toggle());
    byId('life-tour-speed')?.addEventListener('click', () => {
      const idx = SPEEDS.indexOf(rt.speed as (typeof SPEEDS)[number]);
      rt.speed = SPEEDS[(idx + 1) % SPEEDS.length];
      rt.controls();
      cue(rt);
    });
    byId('life-tour-ticker')?.addEventListener('click', () => {
      const r = rt.records[rt.index];
      if (r?.pts.length && r.b) {
        rtInternal._save?.();
        go({ lon: r.b[0], lat: r.b[1], zoom: Math.max(rt.cam.zoom, 2.45) }, 680);
        cue(rt);
      } else {
        rt.media('story');
      }
    });
    byId('fa-postcard')?.addEventListener('click', () => rt.media('photo'));
    byId('life-solo-showcase-btn')?.addEventListener('click', () => rt.media('story'));
    byId('life-solo-exit-btn')?.addEventListener('click', () => rt.leave());
    byId('life-add-memory-btn')?.addEventListener('click', () => rt.media('add'));
    byId('fa-index')?.addEventListener('click', () => {
      void ensureDataReady().then(() => {
        if (rt.view !== 'story') {
          if (rt.saved) rt.leave();
          else {
            rt.panel('story');
            rt.story();
            rtInternal._focusEl?.(byId('fa-index'));
            cue(rt);
          }
        } else {
          rtInternal._save?.();
          rt.directory(rt.tab);
          rtInternal._focusEl?.(byId('fa-query'));
          cue(rt);
        }
      });
    });

    root.querySelectorAll<HTMLButtonElement>('[data-fa-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextTab = (btn.dataset.faTab || 'trips') as AtlasTab;
        rt.directory(nextTab, false);
        rtInternal._focusEl?.(byId('fa-query'));
      });
    });
    byId('fa-query')?.addEventListener('input', () => rt.search());
    root.querySelectorAll<HTMLButtonElement>('.lm-res-pill').forEach((pill) => {
      pill.addEventListener('click', () =>
        window.handleLifeResidencePill?.(pill.dataset.resHub, pill.dataset.resCode)
      );
    });

    const handleRowClick = (e: Event) => {
      const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('.fa-row');
      if (!btn) return;
      const kind = btn.dataset.faKind;
      const id = Number(btn.dataset.faId);
      if (kind === 'trip') rt.selectTrip(id, false, true);
      else if (kind === 'cities' && rt.places[id]) rt.visit(rt.places[id]);
      else if (kind === 'regions' && rt.regions[id]) rt.visit(rt.regions[id]);
    };
    byId('fa-results')?.addEventListener('click', handleRowClick);
    byId('fa-fallback')?.addEventListener('click', handleRowClick);

    byId('fa-region')?.addEventListener('click', (e) => {
      const rowBtn = (e.target as HTMLElement | null)?.closest('.fa-row');
      if (rowBtn) {
        handleRowClick(e);
        return;
      }
      const actBtn = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-fa-action]');
      if (!actBtn) return;
      const action = actBtn.dataset.faAction;
      if (action === 'back') {
        const sameParent =
          Boolean(rt.city && rt.current?.cities?.length === 1 && rt.current.cities[0].zh === rt.current.zh);
        if (rt.city && rt.current && !sameParent) {
          rt.visit(rt.current);
        } else if (rt.saved?.view === 'index') {
          rt.directory(rt.saved.tab, false);
          const resEl = byId('fa-results');
          if (resEl) resEl.scrollTop = rt.saved.scroll;
          rtInternal._focusEl?.(byId('fa-query'));
          cue(rt);
        } else {
          rt.leave();
        }
      } else if (action === 'showcase') {
        rt.media('story');
      } else if (action === 'replay') {
        const x = rt.city || rt.current;
        const id = x?.tripId || (getStatus(rt, x) !== 'idle' ? rt.current?.tripId : null);
        const i = rt.trips.findIndex((t) => t.id === id);
        if (i >= 0) rt.selectTrip(i, true, true);
      } else if (action === 'toggle') {
        rt.toggleLit();
      } else if (action === 'edit') {
        rt.media('edit');
      }
    });

    document.addEventListener(
      'keydown',
      (e) => {
        if (e.key !== 'Escape') return;
        if (
          document.querySelector(
            '#life-lightbox.is-open,#life-trip-modal.is-open,#reader-modal.is-open,#info-modal.is-open'
          )
        ) {
          return;
        }
        if (rt.view !== 'story' || rt.saved) {
          if (
            rt.visible ||
            root.contains(document.activeElement) ||
            root.classList.contains('standalone-active') ||
            document.body.classList.contains('standalone-mode')
          ) {
            e.preventDefault();
            e.stopImmediatePropagation();
            rt.leave();
          }
        }
      },
      true
    );

    document.addEventListener('visibilitychange', () => {
      rt.active = !document.hidden;
      if (!rt.active) {
        stopLoop();
      } else if (rt.visible) {
        if (!rt.ready && !rt.lost) void ensureDataReady().then(() => rt.startSurface());
        else request();
      }
    });

    if (typeof IntersectionObserver === 'function') {
      new IntersectionObserver(
        (entries) => {
          const ent = entries[0];
          if (!ent) return;
          rt.visible = ent.isIntersecting;
          root.classList.toggle('is-offscreen', !rt.visible);
          if (!rt.visible) {
            stopLoop();
            hideHover();
          } else {
            rt.resize();
            if (!rt.ready && !rt.lost) void ensureDataReady().then(() => rt.startSurface());
            else request();
          }
        },
        { threshold: 0.01, rootMargin: '80px 0px' }
      ).observe(root);
    } else {
      rt.visible = true;
    }

    if (typeof ResizeObserver === 'function') {
      new ResizeObserver(() => rt.resize()).observe(stage);
    }
    window.addEventListener('resize', () => rt.resize(), { passive: true });
    rt.motion.addEventListener?.('change', () => {
      if (rt.motion.matches) {
        rt.fly = null;
        rt.dxdt = 0;
        rt.dydt = 0;
        request();
      }
    });

    // Restore focus to bookmark when media showcase or lightbox closes
    const modalObserver = new MutationObserver(() => {
      const open = Boolean(document.querySelector('#life-trip-modal.is-open,#life-lightbox.is-open'));
      if (!open && rt.bookmark) {
        const target = rt.bookmark;
        rt.bookmark = null;
        setTimeout(() => rtInternal._focusEl?.(target), 0);
      }
    });
    for (const id of ['life-trip-modal', 'life-lightbox']) {
      const el = byId(id);
      if (el) modalObserver.observe(el, { attributes: true, attributeFilter: ['class', 'aria-hidden'] });
    }

    // Sync atmosphere with 01 Atelier day/dusk/night mood + shared store
    const moodObserver = new MutationObserver(() => syncAtmosphere());
    for (const el of [document.documentElement, root, byId('sec-home'), byId('atelier-app')]) {
      if (el) {
        moodObserver.observe(el, {
          attributes: true,
          attributeFilter: ['data-mood', 'data-atmosphere', 'data-theme'],
        });
      }
    }

    subscribeAtmosphere((mood) => {
      rt.atmosphereForced = false;
      const mapped = mood === 'sunset' ? 'dusk' : mood;
      root.dataset.atmosphere = mapped;
      syncAtmosphere();
    });

    subscribeSound(() => {
      rt.syncSound();
    });
  }

  rt.go = go;
  rt.request = request;
  rt.stopLoop = stopLoop;
  rt.hideHover = hideHover;
  rt.syncAtmosphere = syncAtmosphere;

  bindEvents();
}
