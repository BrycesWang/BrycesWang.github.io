/**
 * 01 Atelier — Wall UV Projection, Interruptible Shared-Element Poster Flight,
 * Modal Focus Trap & Esc Restoration, Unified Wheel/Touch Gestures, and Archival Rag-Fibre Tile.
 */

import type { AtelierConfig, HotspotConfig } from '../../../data/atelier';
import type { SiteLang } from '../../../data/site';
import type { AtelierAudioEngine } from './bus';
import type { AtelierCameraSystem } from './engine';
import { renderWallPrint, type AtelierPostersModal } from './folio';
import {
  returnTonearmAnimation,
  shutBookAnimation,
  type AtelierBookModal,
  type AtelierProjectorModal,
  type AtelierVinylModal,
} from './machinery';
import type { AtelierPropFxLayer } from './propfx';

export type AtelierModalKey = 'posters' | 'book' | 'vinyl' | 'projector';

export interface AtelierStageDeps {
  config: AtelierConfig;
  root: HTMLElement;
  portal: HTMLElement;
  spatialStage: HTMLElement;
  audio: AtelierAudioEngine;
  camera: AtelierCameraSystem;
  propFx: AtelierPropFxLayer;
  hosts: Record<AtelierModalKey, HTMLElement>;
  modals: {
    posters: AtelierPostersModal;
    book: AtelierBookModal;
    vinyl: AtelierVinylModal;
    projector: AtelierProjectorModal;
  };
  getActiveModal: () => AtelierModalKey | null;
  getActiveHotspotId: () => string | null;
  isReducedMotion: () => boolean;
  onCloseModal: (silent?: boolean, reason?: 'manual' | 'scroll-next' | 'scroll-prev') => void;
  onPosterScrollBeyond?: (dir: -1 | 1) => void;
}

export interface AtelierStageController {
  wallEl: HTMLDivElement;
  dressWall(lang: SiteLang, alexIdleSrc: string): void;
  hydrateWallImages(alexIdleSrc: string): void;
  placeWall(): void;
  resizeWall(): void;
  finishFlight(): void;
  prepareOpen(hs: HotspotConfig): void;
  afterOpen(hs: HotspotConfig): void;
  beforeClose(silent: boolean): void;
  pauseOnHidden(): void;
  handleKeydown(e: KeyboardEvent): boolean;
}

function findScrollableAncestor(el: HTMLElement | null, host: HTMLElement): HTMLElement | null {
  for (let a = el; a && a !== host; a = a.parentElement) {
    if (a.scrollHeight > a.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(a).overflowY)) {
      return a;
    }
  }
  return null;
}

function applyDeterministicRagFibre(targets: Array<HTMLElement | null>): void {
  const c = document.createElement('canvas');
  c.width = 164;
  c.height = 164;
  const g = c.getContext('2d');
  if (!g) return;
  let seed = 879;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  g.globalAlpha = 0.31;
  for (let j = 0; j < 20500; j++) {
    g.fillStyle = rand() > 0.57 ? 'rgba(58,28,9,.076)' : 'rgba(255,245,209,.135)';
    g.fillRect(rand() * 164, rand() * 164, rand() * 1.6 + 0.35, rand() * 1.25 + 0.3);
  }
  for (let j = 0; j < 370; j++) {
    const x = rand() * 164;
    const y = rand() * 164;
    g.strokeStyle = 'rgba(134,85,42,.086)';
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + 2, y + rand() * 3, x + rand() * 7, y + rand() * 4 - 2);
    g.stroke();
  }
  const tile = `url(${c.toDataURL()})`;
  for (const target of targets) {
    if (target) target.style.setProperty('--af-fibre', tile);
  }
}

/**
 * Pixel-calibrated inner opening bounds of the three baked wooden frames in
 * `room-day.webp` & `room-night.webp` (1672×941), tucked ~1px inside the dark wood
 * rabbet so zero cream mat or edge gap ever appears at any viewport or zoom.
 */
const WALL_FRAME_RECTS: ReadonlyArray<{ left: number; top: number; width: number; height: number }> = [
  { left: 35.3469, top: 11.5834, width: 8.6124, height: 22.0 },
  { left: 47.7273, top: 11.5834, width: 8.7321, height: 22.0 },
  { left: 60.2273, top: 11.5834, width: 8.7321, height: 22.0 },
];

export function createAtelierStage(deps: AtelierStageDeps): AtelierStageController {
  const {
    root,
    portal,
    spatialStage,
    audio,
    camera,
    propFx,
    hosts,
    modals,
    getActiveModal,
    getActiveHotspotId,
    isReducedMotion,
    onCloseModal,
    onPosterScrollBeyond,
  } = deps;

  const wallEl = document.createElement('div');
  wallEl.className = 'af-wall';
  wallEl.setAttribute('aria-hidden', 'true');
  spatialStage.prepend(wallEl);

  let dressedLang: SiteLang | '' = '';
  let cachedIdleSrc = '';
  let returnFocusEl: HTMLElement | null = null;
  let flyEl: HTMLElement | null = null;
  let activeSheet: HTMLElement | null = null;
  let flyDir = 0;
  let flyRaf = 0;
  let flyPhase = 0;

  applyDeterministicRagFibre([root, portal]);

  function dressWall(lang: SiteLang, alexIdleSrc: string): void {
    if (alexIdleSrc) cachedIdleSrc = alexIdleSrc;
    if (dressedLang === lang) return;
    dressedLang = lang;
    wallEl.innerHTML =
      WALL_FRAME_RECTS.map(
        (rect, i) =>
          `<div class="af-frame" style="left:${rect.left}%;top:${rect.top}%;width:${rect.width}%;height:${rect.height}%">${renderWallPrint(i, lang, cachedIdleSrc)}</div>`
      ).join('') + `<div class="af-stamp"><b>EX LIBRIS</b><span>✦</span></div><div class="af-glass"></div>`;
  }

  function hydrateWallImages(alexIdleSrc: string): void {
    if (!alexIdleSrc) return;
    cachedIdleSrc = alexIdleSrc;
    wallEl.querySelectorAll<HTMLImageElement>('img[data-atelier-idle-img]').forEach((img) => {
      if (!img.getAttribute('src')) {
        img.src = alexIdleSrc;
      }
    });
  }

  function placeWall(): void {
    const o = camera.worldToScreen(0, 0);
    const w = camera.vw / camera.visSpanW;
    const h = camera.vh / camera.visSpanH;
    wallEl.style.transform = `translate3d(${o.x.toFixed(3)}px,${o.y.toFixed(3)}px,0) scale(${(w / 3000).toFixed(6)},${(h / 1688).toFixed(6)})`;
  }

  function finishFlight(): void {
    cancelAnimationFrame(flyRaf);
    flyDir = 0;
    if (flyEl) flyEl.remove();
    flyEl = null;
    if (activeSheet) {
      activeSheet.style.transform = '';
      activeSheet.style.opacity = '';
      activeSheet = null;
    }
    hosts.posters.classList.remove('af-in-flight');
    wallEl.querySelectorAll('.af-lifted').forEach((x) => x.classList.remove('af-lifted'));
  }

  function startFlight(inward: boolean): void {
    if (isReducedMotion() || document.hidden) {
      finishFlight();
      return;
    }
    const idx = modals.posters.activeIndex;
    const frame = wallEl.children[idx] as HTMLElement | undefined;
    const sheet = hosts.posters.querySelector<HTMLElement>('.af-sheet');
    if (!sheet || !frame) return;

    const frameW = frame.offsetWidth || 260;
    const frameH = frame.offsetHeight || 371;
    const prev = activeSheet === sheet && Boolean(flyEl);
    if (!prev) {
      finishFlight();
      activeSheet = sheet;
      flyPhase = inward ? 0 : 1;
      flyEl = frame.cloneNode(true) as HTMLElement;
      flyEl.className = 'af-flying';
      flyEl.style.width = `${frameW}px`;
      flyEl.style.height = `${frameH}px`;
      portal.append(flyEl);
      frame.classList.add('af-lifted');
    }

    hosts.posters.classList.add('af-in-flight');
    flyDir = inward ? 1 : -1;
    let last = performance.now();
    const w = sheet.offsetWidth;
    const h = sheet.offsetHeight;
    const end = { x: sheet.offsetLeft, y: sheet.offsetTop };

    const go = (now: number) => {
      if (activeSheet !== sheet || !flyEl) return;
      flyPhase = Math.max(
        0,
        Math.min(1, flyPhase + (flyDir * Math.max(0, now - last)) / (inward ? 540 : 380))
      );
      last = now;
      const f = flyPhase * flyPhase * (3 - 2 * flyPhase);
      const r = frame.getBoundingClientRect();
      const arc = Math.sin(Math.PI * f);
      const left = r.left * (1 - f) + end.x * f;
      const top = r.top * (1 - f) + end.y * f - arc * 14;
      const width = r.width * (1 - f) + w * f;
      const height = r.height * (1 - f) + h * f;
      const rot = `perspective(1450px) rotateY(${(idx - 1.35) * arc * 9}deg) rotateX(${-arc * 7}deg)`;
      sheet.style.transform = `translate(${left - end.x}px,${top - end.y}px) ${rot} scale(${width / w},${height / h})`;
      sheet.style.opacity = String(Math.min(1, f * 2.25));
      flyEl.style.transform = `translate3d(${left}px,${top}px,0) ${rot} scale(${(r.width * (1 - f) + Math.min(w * 0.46, h * 0.69) * f) / frameW},${height / frameH})`;
      flyEl.style.opacity = String(Math.max(0, Math.min(1, (0.83 - f) * 2.65)));

      if ((flyDir > 0 && flyPhase >= 1) || (flyDir < 0 && flyPhase <= 0)) {
        finishFlight();
        return;
      }
      flyRaf = requestAnimationFrame(go);
    };

    cancelAnimationFrame(flyRaf);
    go(last);
  }

  function resizeWall(): void {
    if (
      camera.isMobileViewport() &&
      !camera.isFocused &&
      Math.abs(camera.mobilePanX - 0.5) < 0.03
    ) {
      camera.mobilePanX = 0.52063;
    }
    if (flyEl) finishFlight();
  }

  function prepareOpen(hs: HotspotConfig): void {
    if (!getActiveModal()) {
      const ae = document.activeElement as HTMLElement | null;
      returnFocusEl =
        ae && root.contains(ae) && ae !== root
          ? ae
          : root.querySelector<HTMLElement>(`[data-hotspot-id="${hs.id}"]`);
    }
    finishFlight();
    if (getActiveModal()) audio.atQuiet();
    root.classList.add('af-focusing');
  }

  function afterOpen(hs: HotspotConfig): void {
    const active = getActiveModal();
    if (!active) return;
    const host = hosts[active];
    host.inert = false;
    root.inert = true;
    if (hs.type === 'poster') startFlight(true);
    if (hs.type === 'book') propFx.setBookState(true);
    host.querySelector<HTMLElement>('.studio-close-btn')?.focus({ preventScroll: true });
  }

  function beforeClose(silent: boolean): void {
    const active = getActiveModal();
    if (active === 'posters' && !silent) startFlight(false);
    else finishFlight();
    if (active === 'book') {
      propFx.setBookState(false);
      if (!silent) shutBookAnimation(hosts.book, audio, isReducedMotion());
    }
    if (active === 'vinyl' && !silent) {
      returnTonearmAnimation(hosts.vinyl, isReducedMotion());
    }
    if (active) hosts[active].inert = true;
    audio.atQuiet();
    root.inert = false;
    root.classList.remove('af-focusing');
    if (!silent && returnFocusEl?.isConnected) {
      returnFocusEl.focus({ preventScroll: true });
    }
    returnFocusEl = null;
  }

  function pauseOnHidden(): void {
    finishFlight();
    if (modals.vinyl.open) {
      modals.vinyl.pauseOnHidden();
    }
    if (modals.projector.open) {
      modals.projector.pauseForHidden();
    }
    audio.atQuiet();
  }

  function stepModal(key: AtelierModalKey, delta: number, fromGesture = false): void {
    if (key === 'book') {
      modals.book.flip(delta);
    } else if (key === 'vinyl') {
      return;
    } else if (key === 'posters') {
      if (fromGesture && onPosterScrollBeyond) {
        const idx = modals.posters.activeIndex;
        if (delta > 0 && idx >= 2) {
          onPosterScrollBeyond(1);
          return;
        }
        if (delta < 0 && idx <= 0) {
          onPosterScrollBeyond(-1);
          return;
        }
      }
      modals.posters.step(delta);
    } else {
      modals.projector.step(delta);
    }
  }

  function handleKeydown(e: KeyboardEvent): boolean {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return true;
    const active = getActiveModal();
    if (!active) {
      if (getActiveHotspotId() && e.key === 'Escape') {
        e.preventDefault();
        onCloseModal();
        return true;
      }
      return false;
    }

    const host = hosts[active];
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      onCloseModal();
      return true;
    }
    if (e.key === 'Tab') {
      const list = Array.from(
        host.querySelectorAll<HTMLElement>(
          'a[href],button:not(:disabled),textarea,[tabindex="0"]'
        )
      ).filter((x) => x.getClientRects().length > 0);
      const idx = list.indexOf(document.activeElement as HTMLElement);
      if (idx < 0 || (!e.shiftKey && idx === list.length - 1) || (e.shiftKey && idx === 0)) {
        e.preventDefault();
        list[e.shiftKey ? list.length - 1 : 0]?.focus({ preventScroll: true });
      }
      return true;
    }

    const targetEl = e.target as HTMLElement | null;
    if (targetEl?.closest?.('input,textarea,select,[contenteditable="true"]')) return true;
    if (e.key === ' ' && targetEl?.closest?.('button,a')) return true;
    if (e.key === 'Enter' && targetEl?.matches?.('.book-hardcover-closed')) {
      e.preventDefault();
      modals.book.unfoldBook();
      return true;
    }
    if (active === 'vinyl') {
      return true;
    }
    return false;
  }

  // Wrap modal renders for focus/scroll preservation + unify capture-phase wheel & touch swipes
  (Object.entries(hosts) as Array<[AtelierModalKey, HTMLElement]>).forEach(([key, host]) => {
    host.inert = true;
    host.dataset.folio = key;
    const obj = modals[key];
    const origRender = obj.render.bind(obj);

    obj.render = () => {
      if (key === 'posters') finishFlight();
      const curr = document.activeElement as HTMLElement | null;
      const keep = Boolean(curr && host.contains(curr));
      const attr = keep
        ? Array.from(curr!.attributes).find((a) => /^data-.*-action$/.test(a.name))
        : null;
      const focusSel = attr
        ? `[${attr.name}="${attr.value}"]${curr!.dataset.index != null ? `[data-index="${curr!.dataset.index}"]` : ''}`
        : '';
      const old = host.querySelector<HTMLElement>('.modal-shell');
      const scroll = old?.scrollTop || 0;

      origRender();

      const el = host.querySelector<HTMLElement>('.modal-shell');
      if (!el) return;
      if (key !== 'posters') el.scrollTop = scroll;
      if (obj.open && keep) {
        const target = focusSel ? host.querySelector<HTMLButtonElement>(focusSel) : null;
        (target && !target.disabled
          ? target
          : host.querySelector<HTMLElement>('.studio-close-btn')
        )?.focus({ preventScroll: true });
      }
      if (
        key === 'posters' &&
        old &&
        obj.open &&
        getActiveModal() === 'posters' &&
        !host.inert &&
        !isReducedMotion()
      ) {
        el.querySelector<HTMLElement>('.af-body')?.animate(
          [{ transform: 'translateX(14px)', opacity: 0.58 }, { transform: 'none', opacity: 1 }],
          { duration: 240, easing: 'cubic-bezier(0.23,1,0.32,1)' }
        );
      }
    };

    let touchStart: { x: number; y: number; vertical: boolean } | null = null;
    let acc = 0;
    let lastWheel = 0;
    let blockUntil = 0;

    host.addEventListener(
      'wheel',
      (e) => {
        if (getActiveModal() !== key || e.ctrlKey) return;
        e.stopImmediatePropagation();
        if (key === 'vinyl') return;
        const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        const now = performance.now();
        const targetEl = e.target as HTMLElement | null;
        const sc = findScrollableAncestor(targetEl, host);
        if (
          sc &&
          Math.abs(e.deltaY) >= Math.abs(e.deltaX) &&
          ((delta < 0 && sc.scrollTop > 1) ||
            (delta > 0 && sc.scrollTop + sc.clientHeight < sc.scrollHeight - 1))
        ) {
          lastWheel = now;
          blockUntil = now + 240;
          return;
        }
        e.preventDefault();
        if (targetEl?.closest('textarea,input,.vinyl-netease-panel') || now < blockUntil) {
          return;
        }
        if (now - lastWheel > 190 || acc * delta < 0) acc = 0;
        acc += delta * (e.deltaMode === 1 ? 22 : e.deltaMode === 2 ? 180 : 1);
        lastWheel = now;
        if (Math.abs(acc) >= 32) {
          stepModal(key, Math.sign(acc), true);
          blockUntil = now + (key === 'book' ? 260 : 380);
          acc = 0;
        }
      },
      { capture: true, passive: false }
    );

    host.addEventListener(
      'touchstart',
      (e) => {
        touchStart = null;
        const targetEl = e.target as HTMLElement | null;
        if (
          getActiveModal() !== key ||
          key === 'vinyl' ||
          e.touches.length !== 1 ||
          targetEl?.closest('input,textarea,.vinyl-netease-panel,.proj-filmstrip')
        ) {
          return;
        }
        const { clientX: x, clientY: y } = e.touches[0];
        const sc = findScrollableAncestor(targetEl, host);
        touchStart = { x, y, vertical: !sc };
      },
      { passive: true }
    );

    host.addEventListener(
      'touchcancel',
      () => {
        touchStart = null;
      },
      { passive: true }
    );

    host.addEventListener(
      'touchend',
      (e) => {
        if (!touchStart || !e.changedTouches[0] || getActiveModal() !== key) return;
        const dx = touchStart.x - e.changedTouches[0].clientX;
        const dy = touchStart.y - e.changedTouches[0].clientY;
        if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.24) {
          stepModal(key, Math.sign(dx), true);
        } else if (touchStart.vertical && Math.abs(dy) > 54 && Math.abs(dy) > Math.abs(dx) * 1.35) {
          stepModal(key, Math.sign(dy), true);
        }
        touchStart = null;
      },
      { passive: true }
    );
  });

  return {
    wallEl,
    dressWall,
    hydrateWallImages,
    placeWall,
    resizeWall,
    finishFlight,
    prepareOpen,
    afterOpen,
    beforeClose,
    pauseOnHidden,
    handleKeydown,
  };
}
