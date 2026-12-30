/**
 * 01 Atelier (阁楼书房) — Unified Main-Site Orchestrator
 *
 * Exports `initAtelierChapter(): void` and bridges all Phase 0 & cross-chapter contracts:
 * - On-demand asset warmup via `onChapterApproach('sec-home')`:
 *   - `room-day.webp` & `alex-*.webp` load on chapter approach / first activation
 *   - `room-night.webp` loads lazily only when switching to `dusk` / `night`
 *   - `poster-*.webp` & `cover-*.webp` load only when their modal opens
 * - Bidirectional atmosphere sync via `setAtmosphereMood()` / `subscribeAtmosphere()`
 * - Bidirectional language & master sound sync via `subscribeLang()` / `subscribeSound()`
 * - Strict chapter-gated rAF loop (zero idle GPU cost offscreen) & 65ms sub-bus audio silence
 * - QA-03 closed-loop fix: `layoutHotspots()` strictly clamps hotspot button rects to
 *   `[0, vw] × [navH, vh]` (in viewport space) and hides off-screen mobile pins to prevent
 *   unintended scroll pullback on `deskBook` / `filmProjector`.
 */

import {
  ATELIER_CONFIG,
  ATELIER_I18N,
  getAtelierAssets,
  type AtelierMood,
  type HotspotConfig,
} from '../../../data/atelier';
import { ASSET_MANIFEST, type AtmosphereMood, type ChapterId, type SiteLang } from '../../../data/site';
import { preloadImage } from '../../../lib/assets';
import { onReducedMotionChange, prefersReducedMotion, type AtelierBridgeAPI } from '../runtime';
import {
  getAtmosphereMood,
  getMasterMuted,
  getSiteLang,
  onChapterApproach,
  resolveLocalTimeMood,
  setAtmosphereMood,
  subscribeAtmosphere,
  subscribeLang,
  subscribeSound,
} from '../store';
import { AtelierAudioEngine, AtelierPlaylistParser } from './bus';
import {
  AtelierCameraSystem,
  AtelierCharacterController,
  AtelierWebGLRenderer,
} from './engine';
import { AtelierPostersModal } from './folio';
import {
  AtelierBookModal,
  AtelierProjectorModal,
  AtelierVinylModal,
} from './machinery';
import { AtelierPropFxLayer } from './propfx';
import { createAtelierStage, type AtelierModalKey } from './stage';

declare global {
  interface Window {
    initHomeRoom?: () => void;
  }
}

interface AtelierFullPublicAPI extends AtelierBridgeAPI {
  getConfig(): typeof ATELIER_CONFIG;
  getState(): {
    backend: string;
    lang: SiteLang;
    mood: AtelierMood;
    dofEnabled: boolean;
    muted: boolean;
    bootProgress: number;
    activeModal: AtelierModalKey | null;
    activeHotspotId: string | null;
    isChapterActive: boolean;
    isInViewport: boolean;
    rafRunning: boolean;
    assetsReady: { day: boolean; night: boolean; alexIdle: boolean; alexWalk: boolean };
    character: ReturnType<AtelierCharacterController['getState']>;
    book: ReturnType<AtelierBookModal['getState']>;
    vinyl: ReturnType<AtelierVinylModal['getState']>;
    projector: ReturnType<AtelierProjectorModal['getState']>;
    posterIndex: number;
    perf: { samples: number; avgMs: number; p95Ms: number };
  };
  worldToScreen(nx: number, ny: number): { x: number; y: number };
  screenToWorld(sx: number, sy: number): { x: number; y: number };
  enterAtelier(): void;
  returnToBoot(): void;
  setMood(mood: AtelierMood): void;
  setDofEnabled(enabled: boolean): void;
  openHotspot(id: string, options?: { immediate?: boolean }): void;
  walkTo(nx: number, ny: number): void;
  snapCamera(): void;
  resetFrameStats(): void;
  modals: {
    posters: AtelierPostersModal;
    book: AtelierBookModal;
    vinyl: AtelierVinylModal;
    projector: AtelierProjectorModal;
  };
  parser: typeof AtelierPlaylistParser;
}

let initialized = false;

function normalizeAtelierMood(m: AtmosphereMood | string): AtelierMood {
  if (m === 'night') return 'night';
  if (m === 'dusk' || m === 'sunset') return 'dusk';
  return 'day';
}

export function initAtelierChapter(): void {
  if (initialized || typeof window === 'undefined' || typeof document === 'undefined') return;

  const sectionEl = document.getElementById('sec-home');
  const root = document.getElementById('atelier-app');
  const portal = document.getElementById('atelier-modals-portal');
  const canvas = document.getElementById('atelier-canvas') as HTMLCanvasElement | null;
  const propFxCanvas = document.getElementById('prop-fx-canvas') as HTMLCanvasElement | null;
  const spatialStage = document.getElementById('spatial-stage');
  const hotspotLayer = document.getElementById('hotspot-layer');
  const dock = document.getElementById('atelier-dock');
  const storyRail = document.getElementById('story-rail');
  const toastEl = document.getElementById('atelier-toast');
  const panLeftBtn = document.getElementById('at-mobile-pan-left');
  const panRightBtn = document.getElementById('at-mobile-pan-right');

  const alexWrap = document.getElementById('alex-wrap');
  const alexIdleImg = document.getElementById('alex-idle-img') as HTMLImageElement | null;
  const alexWalkImg = document.getElementById('alex-walk-img') as HTMLImageElement | null;
  const alexShadow = document.getElementById('alex-shadow');
  const floorRipple = document.getElementById('floor-ripple');

  const postersHost = document.getElementById('modal-posters');
  const bookHost = document.getElementById('modal-book');
  const vinylHost = document.getElementById('modal-vinyl');
  const projectorHost = document.getElementById('modal-projector');

  if (
    !root ||
    !portal ||
    !canvas ||
    !spatialStage ||
    !hotspotLayer ||
    !postersHost ||
    !bookHost ||
    !vinylHost ||
    !projectorHost
  ) {
    return;
  }

  initialized = true;

  const CONFIG = ATELIER_CONFIG;
  const ASSETS = getAtelierAssets();
  window.ATELIER_ASSETS = ASSETS as unknown as Record<string, unknown>;

  let reducedMotion = prefersReducedMotion();
  let lang: SiteLang = getSiteLang();
  let mood: AtelierMood = normalizeAtelierMood(getAtmosphereMood() || resolveLocalTimeMood());
  let dofEnabled = true;
  let activeModal: AtelierModalKey | null = null;
  let activeHotspotId: string | null = null;
  let bootProgressTarget = 1;
  let isChapterActive = false;
  let isInViewport = false;
  let rafId: number | null = null;
  let lastTs = 0;
  let toastTimer: ReturnType<typeof setTimeout> | null = null;
  let masterMuted = getMasterMuted();
  let warmupStarted = false;
  let nightLoadRequested = false;
  let modalOpenedAt = 0;
  let cachedNavH = 68;
  let cachedRootOffsetTop = 0;

  // Downward-scroll poster showcase gesture state (smooth 01 -> Posters I/II/III -> 02 Blog)
  let skipAutoPosterUntilLeave = false;
  let posterScrollLockUntil = 0;
  let wheelDownAccum = 0;
  let lastWheelDownTs = 0;

  const assetsReady = { day: false, night: false, alexIdle: false, alexWalk: false };
  const frameTimes: number[] = [];
  const MAX_FRAME_SAMPLES = 240;

  const audio = new AtelierAudioEngine();
  audio.setMuted(masterMuted);

  const camera = new AtelierCameraSystem(CONFIG);
  const renderer = new AtelierWebGLRenderer(canvas, CONFIG);
  const propFx = new AtelierPropFxLayer(propFxCanvas, CONFIG);
  const character = new AtelierCharacterController(
    CONFIG,
    {
      wrap: alexWrap,
      spriteIdle: alexIdleImg,
      spriteWalk: alexWalkImg,
      shadow: alexShadow,
      ripple: floorRipple,
    },
    audio
  );

  // Shared paper foley hook for downstream chapters (e.g. 04 Footprints)
  window.HomeRoomAudio = {
    playPageFlip: () => {
      if (!masterMuted) audio.playPageTurn(1);
    },
  };

  camera.setReducedMotion(reducedMotion);
  renderer.setReducedMotion(reducedMotion);
  propFx.setReducedMotion(reducedMotion);
  character.setReducedMotion(reducedMotion);
  camera.setBootTarget(1);
  camera.snapToTargets();

  function showToast(msg: string): void {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-shown');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-shown'), 2000);
  }

  function isHostModalBlocking(): boolean {
    return (
      document.body.classList.contains('reader-open') ||
      Boolean(
        document.querySelector(
          '#info-modal.is-open, #shop-detail-modal.is-open, #life-detail-modal.is-open, #life-trip-modal.is-open, #life-lightbox.is-open, #cinema-overlay.is-open'
        )
      )
    );
  }

  function syncBodyModalFlag(): void {
    document.body.classList.toggle('room-modal-open', Boolean(activeModal));
    window.__OSCAR_DIRECTOR__?.syncModalState?.();
  }

  const postersModal = new AtelierPostersModal(postersHost, {
    audio,
    onClose: () => closeModal(),
    onToast: showToast,
    onFrameFocus: (idx) => {
      const hs = CONFIG.hotspots[`poster${idx + 1}`];
      if (hs) {
        activeHotspotId = hs.id;
        camera.focusHotspot(hs);
        ensureLoopRunning();
      }
    },
    onJumpChapter: (targetSecId: ChapterId) => {
      closeModal(true);
      if (window.__OSCAR_DIRECTOR__?.navigateTo) {
        window.__OSCAR_DIRECTOR__.navigateTo(targetSecId);
      } else if (typeof window.jumpToSection === 'function') {
        window.jumpToSection(targetSecId);
      }
    },
  });

  const bookModal = new AtelierBookModal(bookHost, {
    audio,
    onClose: () => closeModal(),
    isReducedMotion: () => reducedMotion,
    onTurnStateChange: (turning) => {
      if (turning) {
        stopLoop();
      }
    },
  });

  const vinylModal = new AtelierVinylModal(vinylHost, {
    audio,
    portal,
    onClose: () => closeModal(),
    onToast: showToast,
    onPlayStateChange: (playing) => {
      propFx.setVinylPlaying(playing);
    },
    onLabelColorChange: (color) => {
      propFx.setVinylLabelColor(color);
    },
    isReducedMotion: () => reducedMotion,
  });

  const projectorModal = new AtelierProjectorModal(projectorHost, {
    audio,
    onClose: () => closeModal(),
    onBeamChange: (lit) => renderer.setProjectorBeamActive(lit),
    onPhaseChange: (phase) => propFx.setProjectorState(phase),
    isReducedMotion: () => reducedMotion,
  });

  const stage = createAtelierStage({
    config: CONFIG,
    root,
    portal,
    spatialStage,
    audio,
    camera,
    propFx,
    hosts: {
      posters: postersHost,
      book: bookHost,
      vinyl: vinylHost,
      projector: projectorHost,
    },
    modals: {
      posters: postersModal,
      book: bookModal,
      vinyl: vinylModal,
      projector: projectorModal,
    },
    getActiveModal: () => activeModal,
    getActiveHotspotId: () => activeHotspotId,
    isReducedMotion: () => reducedMotion,
    onCloseModal: (silent, reason) => closeModal(silent, reason),
    onPosterScrollBeyond: (dir) => {
      if (dir > 0) {
        // Finished Poster III -> smoothly close and advance to 02 Blog
        skipAutoPosterUntilLeave = true;
        posterScrollLockUntil = performance.now() + 480;
        closeModal(true, 'scroll-next');
        if (window.__OSCAR_DIRECTOR__?.navigateTo) {
          window.__OSCAR_DIRECTOR__.navigateTo('sec-blog');
        } else if (typeof window.jumpToSection === 'function') {
          window.jumpToSection('sec-blog');
        }
      } else {
        // Scrolled up at Poster I -> return cleanly to 01 Atelier room overview
        posterScrollLockUntil = performance.now() + 420;
        closeModal(false, 'scroll-prev');
      }
    },
  });

  // Unlock WebAudio once on first real user gesture
  const unlockOnce = () => {
    audio.unlock();
    window.removeEventListener('pointerdown', unlockOnce);
    window.removeEventListener('wheel', unlockOnce);
    window.removeEventListener('keydown', unlockOnce);
  };
  window.addEventListener('pointerdown', unlockOnce, { passive: true });
  window.addEventListener('wheel', unlockOnce, { passive: true });
  window.addEventListener('keydown', unlockOnce, { passive: true });

  // ==================== HOTSPOT DOM & QA-03 VIEWPORT CLAMP ====================
  const hotspotEls = new Map<string, { el: HTMLButtonElement; config: HotspotConfig }>();

  function buildHotspotPins(): void {
    hotspotLayer!.innerHTML = '';
    hotspotEls.clear();
    for (const hs of Object.values(CONFIG.hotspots)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `hotspot-zone hotspot-${hs.type}`;
      btn.dataset.hotspotId = hs.id;
      btn.innerHTML =
        '<span class="hotspot-pin"><span class="hotspot-dot"></span><span class="hotspot-text"></span></span>';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        audio.unlock();
        openHotspot(hs.id);
      });
      hotspotLayer!.appendChild(btn);
      hotspotEls.set(hs.id, { el: btn, config: hs });
    }
    updateHotspotLabels();
  }

  function updateHotspotLabels(): void {
    stage.dressWall(lang, warmupStarted ? ASSETS.alexIdle : '');
    for (const { el, config } of hotspotEls.values()) {
      const txt = el.querySelector<HTMLElement>('.hotspot-text');
      if (txt) txt.textContent = config.label[lang];
      el.setAttribute('aria-label', `${config.label[lang]} - ${config.hint[lang]}`);
    }
    if (panLeftBtn) panLeftBtn.textContent = lang === 'en' ? '‹ Desk Book' : '‹ 书桌精装书';
    if (panRightBtn) panRightBtn.textContent = lang === 'en' ? '16mm Cinema ›' : '16mm 放映机 ›';
  }

  function layoutHotspots(): void {
    stage.placeWall();
    const showHotspots = bootProgressTarget > 0.75 && !activeModal;
    hotspotLayer!.style.opacity = showHotspots ? '1' : '0';
    hotspotLayer!.style.pointerEvents = showHotspots ? 'auto' : 'none';

    const vw = camera.vw;
    const vh = camera.vh;
    const isMob = camera.isMobileViewport();

    // QA-03: Clamp hotspot button rectangles strictly inside [0, vw] x [navH, vh]
    // Use cached navH / rootOffsetTop (updated on resize) to avoid forced synchronous reflow in rAF.
    const minX = 0;
    const maxX = Math.max(44, Math.floor(vw));
    const minY = Math.max(0, cachedNavH - cachedRootOffsetTop);
    const maxY = Math.max(minY + 44, Math.floor(vh));

    let bookOffLeft = false;
    let projOffRight = false;

    for (const { el, config } of hotspotEls.values()) {
      const tl = camera.worldToScreen(config.bbox.x, config.bbox.y);
      const br = camera.worldToScreen(config.bbox.x + config.bbox.w, config.bbox.y + config.bbox.h);
      const pin = camera.worldToScreen(config.pin.x, config.pin.y);

      const cl = Math.max(minX, Math.min(maxX, tl.x));
      const ct = Math.max(minY, Math.min(maxY, tl.y));
      const cr = Math.max(minX, Math.min(maxX, br.x));
      const cb = Math.max(minY, Math.min(maxY, br.y));

      const rawInterW = cr - cl;
      const rawInterH = cb - ct;

      const targetW = Math.min(maxX - minX, Math.max(44, rawInterW));
      const targetH = Math.min(maxY - minY, Math.max(44, rawInterH));
      const leftPx = Math.max(minX, Math.min(maxX - Math.ceil(targetW), Math.floor(cl)));
      const widthPx = Math.min(maxX - leftPx, Math.max(44, Math.floor(targetW)));
      const topPx = Math.max(minY, Math.min(maxY - Math.ceil(targetH), Math.floor(ct)));
      const heightPx = Math.min(maxY - topPx, Math.max(44, Math.floor(targetH)));

      el.style.left = `${leftPx}px`;
      el.style.top = `${topPx}px`;
      el.style.width = `${widthPx}px`;
      el.style.height = `${heightPx}px`;

      const margin = isMob ? 30 : 20;
      const isPinVisible = pin.x >= margin && pin.x <= vw - margin;
      const isRectVisible = rawInterW >= 18 && rawInterH >= 18;
      el.classList.toggle('is-offscreen', !isPinVisible);
      el.classList.toggle('is-clipped-out', !isRectVisible);
      el.tabIndex = isRectVisible && showHotspots ? 0 : -1;
      if (isRectVisible) el.removeAttribute('aria-hidden');
      else el.setAttribute('aria-hidden', 'true');

      if (isMob) {
        if (config.id === 'deskBook' && pin.x < margin) bookOffLeft = true;
        if (config.id === 'filmProjector' && pin.x > vw - margin) projOffRight = true;
      }

      const pinEl = el.querySelector<HTMLElement>('.hotspot-pin');
      if (pinEl) {
        const clampedPinX = isPinVisible ? Math.max(54, Math.min(vw - 54, pin.x)) : pin.x;
        const clampedPinY = Math.max(minY + 18, Math.min(maxY - 18, pin.y));
        pinEl.style.left = `${(clampedPinX - leftPx).toFixed(1)}px`;
        pinEl.style.top = `${(clampedPinY - topPx).toFixed(1)}px`;
      }
    }

    if (panLeftBtn) {
      const showL = isMob && showHotspots && bookOffLeft;
      panLeftBtn.classList.toggle('is-visible', showL);
      panLeftBtn.setAttribute('aria-hidden', String(!showL));
    }
    if (panRightBtn) {
      const showR = isMob && showHotspots && projOffRight;
      panRightBtn.classList.toggle('is-visible', showR);
      panRightBtn.setAttribute('aria-hidden', String(!showR));
    }
  }

  // ==================== LAZY ASSET WARMUP ====================
  function ensureNightRoomLoaded(): void {
    if (nightLoadRequested || assetsReady.night) return;
    nightLoadRequested = true;
    preloadImage(ASSET_MANIFEST.atelier.roomNight)
      .then((img) => {
        renderer.uploadRoomImage('night', img);
        assetsReady.night = true;
        renderOneFrameIfIdle();
      })
      .catch(() => {
        nightLoadRequested = false;
      });
  }

  function startStagedWarmup(): void {
    if (warmupStarted) return;
    warmupStarted = true;
    stage.hydrateWallImages(ASSETS.alexIdle);

    requestAnimationFrame(() => {
      preloadImage(ASSET_MANIFEST.atelier.roomDay)
        .then((img) => {
          CONFIG.scene.naturalWidth = img.naturalWidth || CONFIG.scene.naturalWidth;
          CONFIG.scene.naturalHeight = img.naturalHeight || CONFIG.scene.naturalHeight;
          camera.imgW = CONFIG.scene.naturalWidth;
          camera.imgH = CONFIG.scene.naturalHeight;
          handleResize();
          renderer.uploadRoomImage('day', img);
          assetsReady.day = true;
          renderOneFrameIfIdle();
        })
        .catch(() => {});

      const loadSprites = () => {
        if (alexIdleImg) {
          alexIdleImg.onload = () => {
            if (alexIdleImg.naturalWidth && alexIdleImg.naturalHeight && alexWrap) {
              alexWrap.style.aspectRatio = `${alexIdleImg.naturalWidth} / ${alexIdleImg.naturalHeight}`;
            }
          };
          alexIdleImg.src = ASSETS.alexIdle;
          assetsReady.alexIdle = true;
        }
        if (alexWalkImg) {
          alexWalkImg.src = ASSETS.alexWalkRight;
          assetsReady.alexWalk = true;
        }
        if (mood === 'dusk' || mood === 'night') {
          ensureNightRoomLoaded();
        }
      };

      const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => void })
        .requestIdleCallback;
      if (typeof ric === 'function') ric(loadSprites, { timeout: 260 });
      else setTimeout(loadSprites, 40);
    });
  }

  // ==================== STATE ACTIONS ====================
  function setBootProgress(val: number): void {
    const prev = bootProgressTarget;
    bootProgressTarget = Math.max(0, Math.min(1, val));
    if (prev < 0.98 && bootProgressTarget >= 0.98) {
      posterScrollLockUntil = performance.now() + 340;
      wheelDownAccum = 0;
    }
    if (bootProgressTarget < 0.5) {
      skipAutoPosterUntilLeave = false;
    }
    camera.setBootTarget(bootProgressTarget);
    syncChromeVisibility();
    if (bootProgressTarget > 0.01) {
      startStagedWarmup();
      ensureLoopRunning();
    }
  }

  function setMood(nextMood: AtelierMood, opts: { fromStore?: boolean } = {}): void {
    if (nextMood !== 'day' && nextMood !== 'dusk' && nextMood !== 'night') return;
    mood = nextMood;
    root!.dataset.mood = mood;
    portal!.dataset.mood = mood;
    if (sectionEl) sectionEl.dataset.mood = mood;
    renderer.setMood(mood);
    character.setMood(mood);
    propFx.setAtelierMood(mood);

    if (mood === 'dusk' || mood === 'night') {
      ensureNightRoomLoaded();
    }
    if (!opts.fromStore) {
      if (!masterMuted) audio.playUiTick();
      setAtmosphereMood(mood);
    }
    syncHudButtons();
    window.__OSCAR_DIRECTOR__?.syncNavPolarity?.();
    renderOneFrameIfIdle();
  }

  function setDofEnabled(_enabled: boolean): void {
    // Depth of field is permanently enabled in 01 Atelier
    dofEnabled = true;
    renderer.setDofEnabled(true);
    renderOneFrameIfIdle();
  }

  function setSoundMuted(muted: boolean): void {
    masterMuted = Boolean(muted);
    audio.setMuted(masterMuted);
    syncHudButtons();
  }

  function setLanguage(nextLang: SiteLang): void {
    lang = nextLang === 'en' ? 'en' : 'zh';
    if (toastEl) {
      toastEl.classList.remove('is-shown');
      toastEl.textContent = '';
    }
    postersModal.setLang(lang);
    bookModal.setLang(lang);
    vinylModal.setLang(lang);
    projectorModal.setLang(lang);
    updateHotspotLabels();
    applyUiTranslations();
    syncHudButtons();
  }

  function openHotspot(hotspotId: string, options: { immediate?: boolean } = {}): void {
    const hs = CONFIG.hotspots[hotspotId];
    if (!hs) return;
    stage.prepareOpen(hs);
    startStagedWarmup();
    if (bootProgressTarget < 1) setBootProgress(1);

    postersModal.hide();
    bookModal.hide();
    vinylModal.hide();
    projectorModal.hide();

    activeHotspotId = hotspotId;
    camera.focusHotspot(hs);
    syncChromeVisibility();
    ensureLoopRunning();

    const openTargetModal = () => {
      if (activeHotspotId !== hotspotId) return;
      modalOpenedAt = performance.now();
      if (hs.type === 'book') {
        activeModal = 'book';
        bookModal.show();
      } else if (hs.type === 'vinyl') {
        activeModal = 'vinyl';
        vinylModal.show();
      } else if (hs.type === 'projector') {
        activeModal = 'projector';
        projectorModal.show();
      } else if (hs.type === 'poster') {
        activeModal = 'posters';
        postersModal.show(hs.posterIndex || 0);
      }
      stage.afterOpen(hs);
      spatialStage!.classList.add('is-modal-open');
      dock?.classList.add('is-modal-open');
      syncBodyModalFlag();
      syncHudButtons();
      syncStoryRail();
    };

    if (options.immediate || reducedMotion || !hs.walkTarget || hs.type === 'poster') {
      if (hs.walkTarget) character.walkTo(hs.walkTarget, { fast: true });
      openTargetModal();
    } else {
      let opened = false;
      const safeOpen = () => {
        if (opened) return;
        opened = true;
        openTargetModal();
      };
      character.walkTo(hs.walkTarget, { fast: true, onArrive: safeOpen });
      setTimeout(safeOpen, 460);
    }
  }

  function closeModal(silent = false, reason: 'manual' | 'scroll-next' | 'scroll-prev' = 'manual'): void {
    if (!activeModal && !activeHotspotId) return;
    if (activeModal === 'posters') {
      if (reason === 'manual' || reason === 'scroll-next') {
        skipAutoPosterUntilLeave = true;
      }
      posterScrollLockUntil = performance.now() + 340;
      wheelDownAccum = 0;
    }
    stage.beforeClose(silent);
    postersModal.hide();
    bookModal.hide();
    vinylModal.hide();
    projectorModal.hide();
    activeModal = null;
    activeHotspotId = null;
    spatialStage!.classList.remove('is-modal-open');
    camera.resetOverview();
    if (!silent && !masterMuted) audio.playUiTick();
    syncBodyModalFlag();
    syncChromeVisibility();
    syncHudButtons();
    syncStoryRail();
    ensureLoopRunning();
  }

  function pauseAudioOnLeave(): void {
    if (projectorModal.open || audio.projectorActive) {
      audio.setProjectorRunning(false);
      renderer.setProjectorBeamActive(false);
      propFx.setProjectorState('idle');
    }
    if (vinylModal.open) {
      vinylModal.pauseOnHidden();
    }
    audio.setVinylAmbientCrackle(false);
    audio.atQuiet();
    if (audio.masterGain && audio.ctx) {
      audio.masterGain.gain.setTargetAtTime(0.0001, audio.ctx.currentTime, 0.08);
    }
  }

  function restoreAudioOnEnter(): void {
    if (audio.masterGain && audio.ctx) {
      audio.masterGain.gain.setTargetAtTime(masterMuted ? 0 : 0.85, audio.ctx.currentTime, 0.08);
    }
  }

  function applyUiTranslations(): void {
    const ui = ATELIER_I18N.ui[lang];
    root!.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n as keyof typeof ui | undefined;
      if (key && ui[key] != null) el.textContent = ui[key];
    });
  }

  function syncHudButtons(): void {
    root!.querySelectorAll<HTMLElement>('[data-dock-action]').forEach((b) => {
      const act = b.dataset.dockAction;
      const isAct =
        (act === 'book' && activeModal === 'book') ||
        (act === 'vinyl' && activeModal === 'vinyl') ||
        (act === 'projector' && activeModal === 'projector') ||
        (act === 'posters' && activeModal === 'posters') ||
        (act === 'reset' && !activeModal && bootProgressTarget >= 0.99);
      b.classList.toggle('is-active', isAct);
    });
  }

  function syncStoryRail(): void {
    if (!storyRail) return;
    const step = bootProgressTarget < 0.85 ? 'boot' : activeModal || 'room';
    storyRail.querySelectorAll<HTMLElement>('[data-rail]').forEach((dot) => {
      dot.classList.toggle('is-active', dot.dataset.rail === step);
    });
  }

  function syncChromeVisibility(): void {
    const entered = bootProgressTarget > 0.7;
    if (dock) {
      dock.classList.toggle('is-visible', entered);
      dock.classList.toggle('is-modal-open', Boolean(activeModal));
    }
    if (storyRail) storyRail.classList.toggle('is-visible', entered);
    spatialStage!.classList.toggle('is-booting', !entered);
    syncStoryRail();
    syncHudButtons();
  }

  function isAtelierSeated(): boolean {
    if (!sectionEl || !isChapterActive || !isInViewport || activeModal || isHostModalBlocking()) {
      return false;
    }
    if (document.body.classList.contains('standalone-mode')) return false;
    if (bootProgressTarget < 0.98) return false;
    if (window.__OSCAR_DIRECTOR__?.getState?.().dollyActive) return false;
    const r = sectionEl.getBoundingClientRect();
    return Math.abs(r.top) <= 22 && r.bottom >= window.innerHeight * 0.85;
  }

  // Downward wheel in 01 Overview smoothly opens the three wall posters showcase
  window.addEventListener(
    'wheel',
    (e) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      if (!isAtelierSeated() || skipAutoPosterUntilLeave) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.deltaY <= 0.5) {
        wheelDownAccum = 0;
        return;
      }
      const now = performance.now();
      if (now < posterScrollLockUntil) {
        e.preventDefault();
        return;
      }
      if (now - lastWheelDownTs > 320) wheelDownAccum = 0;
      lastWheelDownTs = now;
      const dy = e.deltaY * (e.deltaMode === 1 ? 22 : e.deltaMode === 2 ? 180 : 1);
      wheelDownAccum += dy;
      e.preventDefault();
      if (wheelDownAccum >= 38) {
        wheelDownAccum = 0;
        posterScrollLockUntil = now + 420;
        audio.unlock();
        openHotspot('poster1', { immediate: true });
      }
    },
    { passive: false }
  );

  // ==================== SCOPED INPUT & MOBILE PAN ====================
  let touchStartY: number | null = null;
  let touchStartX: number | null = null;
  let touchMoved = false;

  root.addEventListener(
    'touchstart',
    (e) => {
      if (activeModal || !e.touches.length) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      touchMoved = false;
    },
    { passive: true }
  );

  root.addEventListener(
    'touchmove',
    (e) => {
      if (activeModal || touchStartX == null || touchStartY == null || !e.touches.length) return;
      const x = e.touches[0].clientX;
      const y = e.touches[0].clientY;
      const dx = x - touchStartX;
      const dy = y - touchStartY;
      if (camera.isMobileViewport() && Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 5) {
        touchMoved = true;
        camera.panMobileByDeltaPx(dx);
        touchStartX = x;
        ensureLoopRunning();
      }
    },
    { passive: true }
  );

  root.addEventListener(
    'touchend',
    (e) => {
      if (
        !touchMoved &&
        touchStartY != null &&
        touchStartX != null &&
        e.changedTouches[0] &&
        isAtelierSeated() &&
        !skipAutoPosterUntilLeave &&
        performance.now() >= posterScrollLockUntil
      ) {
        const swipeUp = touchStartY - e.changedTouches[0].clientY;
        const swipeX = Math.abs(touchStartX - e.changedTouches[0].clientX);
        if (swipeUp > 44 && swipeUp > swipeX * 1.35) {
          posterScrollLockUntil = performance.now() + 420;
          audio.unlock();
          openHotspot('poster1', { immediate: true });
        }
      }
      touchStartX = null;
      touchStartY = null;
    },
    { passive: true }
  );

  panLeftBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    audio.unlock();
    if (!masterMuted) audio.playUiTick();
    camera.mobilePanX = 0.24;
    camera.targetX = 0.24;
    ensureLoopRunning();
  });

  panRightBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    audio.unlock();
    if (!masterMuted) audio.playUiTick();
    camera.mobilePanX = 0.78;
    camera.targetX = 0.78;
    ensureLoopRunning();
  });

  window.addEventListener(
    'pointermove',
    (e) => {
      if (!isInViewport || isHostModalBlocking()) return;
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      camera.setPointerNormalized(nx, ny);
    },
    { passive: true }
  );

  spatialStage.addEventListener('click', (e) => {
    if (touchMoved || activeModal || bootProgressTarget < 0.85) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('.hotspot-zone, .at-mobile-pan-cue')) return;
    const rect = root.getBoundingClientRect();
    const worldPt = camera.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
    audio.unlock();
    character.walkTo(worldPt, { showRipple: true, camera });
    ensureLoopRunning();
  });

  dock?.querySelector('[data-dock-action="reset"]')?.addEventListener(
    'click',
    () => {
      if (camera.isMobileViewport()) {
        camera.mobilePanX = 0.52063;
        camera.targetX = 0.52063;
      }
    },
    true
  );

  root.querySelectorAll<HTMLElement>('[data-dock-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.unlock();
      const act = btn.dataset.dockAction;
      if (act === 'book') openHotspot('deskBook');
      else if (act === 'vinyl') openHotspot('vinylPlayer');
      else if (act === 'projector') openHotspot('filmProjector');
      else if (act === 'posters') openHotspot('poster1');
      else if (act === 'reset') {
        if (bootProgressTarget < 1) setBootProgress(1);
        closeModal();
      }
    });
  });

  storyRail?.addEventListener('click', (e) => {
    const targetEl = e.target as HTMLElement | null;
    const btn = targetEl?.closest<HTMLElement>('[data-rail]');
    if (!btn) return;
    const target = btn.dataset.rail;
    if (target === 'boot') {
      closeModal(true);
      if (window.__OSCAR_DIRECTOR__) window.__OSCAR_DIRECTOR__.navigateTo('top');
      else if (typeof window.jumpToSection === 'function') window.jumpToSection('top');
    } else if (target === 'room') {
      setBootProgress(1);
      closeModal();
    } else if (target === 'book') openHotspot('deskBook');
    else if (target === 'vinyl') openHotspot('vinylPlayer');
    else if (target === 'projector') openHotspot('filmProjector');
    else if (target === 'posters') openHotspot('poster1');
  });

  window.addEventListener('keydown', (e) => {
    if (stage.handleKeydown(e) || !activeModal) return;
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeModal();
    } else if (activeModal === 'book') {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        bookModal.flip(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        bookModal.flip(-1);
      }
    } else if (activeModal === 'posters') {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        postersModal.step(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        postersModal.step(-1);
      }
    } else if (activeModal === 'projector') {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        projectorModal.step(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        projectorModal.step(-1);
      } else if (e.key === ' ') {
        e.preventDefault();
        projectorModal.togglePlay();
      }
    }
  });

  function handleResize(): void {
    const rect = root!.getBoundingClientRect();
    const vw = Math.max(1, rect.width || window.innerWidth);
    const vh = Math.max(1, rect.height || window.innerHeight);
    const navEl = document.getElementById('floating-nav');
    cachedNavH = navEl ? Math.max(0, navEl.offsetHeight) : vw <= 768 ? 60 : 68;
    cachedRootOffsetTop = root!.offsetTop || 0;
    camera.resize(vw, vh);
    stage.resizeWall();
    renderer.resize(vw, vh);
    propFx.resize(vw, vh);
    applyUiTranslations();
    renderOneFrameIfIdle();
  }

  window.addEventListener('resize', handleResize, { passive: true });

  onReducedMotionChange((reduced) => {
    reducedMotion = reduced;
    camera.setReducedMotion(reducedMotion);
    renderer.setReducedMotion(reducedMotion);
    propFx.setReducedMotion(reducedMotion);
    character.setReducedMotion(reducedMotion);
  });

  // Subscribe to Phase 0 unified cinema store
  subscribeLang((nextLang) => {
    if (nextLang !== lang) setLanguage(nextLang);
  });
  subscribeSound((muted) => {
    if (muted !== masterMuted) setSoundMuted(muted);
  });
  subscribeAtmosphere((nextAtmos) => {
    const normalized = normalizeAtelierMood(nextAtmos);
    if (normalized !== mood) setMood(normalized, { fromStore: true });
  });

  // ==================== STRICT CHAPTER-GATED ANIMATION LOOP ====================
  function shouldPauseRoomForModal(now = performance.now()): boolean {
    if (!activeModal) return false;
    if (activeModal === 'book' && bookModal.isTurning) return true;
    // Let the camera focus / DoF settle briefly (<= 380ms), then pause 3-pass WebGL room rendering
    // so fullscreen modals (especially 3D book page turns and NetEase audio player) get 100% GPU/CPU headroom.
    if (activeModal === 'book' || activeModal === 'vinyl' || activeModal === 'posters') {
      const settled = camera.isSettled() && !character.walking;
      const elapsed = now - modalOpenedAt;
      if (settled || elapsed > 380) return true;
    }
    return false;
  }

  function shouldRunLoop(now = performance.now()): boolean {
    if (document.hidden) return false;
    if (isHostModalBlocking()) return false;
    if (activeModal) return !shouldPauseRoomForModal(now);
    if (bootProgressTarget > 0.01 && bootProgressTarget < 0.99) return true;
    return isChapterActive && isInViewport;
  }

  function renderOneFrameIfIdle(): void {
    if (rafId || document.hidden) return;
    camera.update(0.016);
    renderer.render(0.016, camera);
    propFx.updateAndRender(0.016, camera);
    character.update(0.016, camera);
    layoutHotspots();
  }

  function frame(now: number): void {
    rafId = null;
    if (!shouldRunLoop(now)) return;
    if (!lastTs) lastTs = now;
    const dtMs = now - lastTs;
    lastTs = now;

    if (dtMs > 0 && dtMs < 250) {
      frameTimes.push(dtMs);
      if (frameTimes.length > MAX_FRAME_SAMPLES) frameTimes.shift();
    }

    const dt = Math.min(0.05, Math.max(0.001, dtMs / 1000));
    camera.update(dt);
    renderer.render(dt, camera);
    propFx.updateAndRender(dt, camera);
    character.update(dt, camera);
    layoutHotspots();

    if (shouldRunLoop(now)) {
      rafId = requestAnimationFrame(frame);
    }
  }

  function ensureLoopRunning(): void {
    if (rafId || !shouldRunLoop()) return;
    lastTs = performance.now();
    rafId = requestAnimationFrame(frame);
  }

  function stopLoop(): void {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function setChapterActive(active: boolean): void {
    const next = Boolean(active);
    if (next === isChapterActive) return;
    isChapterActive = next;
    if (next) {
      posterScrollLockUntil = performance.now() + 340;
      wheelDownAccum = 0;
      startStagedWarmup();
      restoreAudioOnEnter();
      handleResize();
      ensureLoopRunning();
    } else {
      skipAutoPosterUntilLeave = false;
      wheelDownAccum = 0;
      if (activeModal || activeHotspotId) closeModal(true, 'manual');
      pauseAudioOnLeave();
      stopLoop();
    }
  }

  if (sectionEl && typeof IntersectionObserver === 'function') {
    const io = new IntersectionObserver(
      (entries) => {
        const ent = entries[0];
        if (!ent) return;
        const nowVis = ent.isIntersecting && ent.intersectionRatio > 0.04;
        if (nowVis === isInViewport) return;
        isInViewport = nowVis;
        if (nowVis) {
          startStagedWarmup();
          ensureLoopRunning();
        } else if (!isChapterActive && !activeModal) {
          pauseAudioOnLeave();
          stopLoop();
        }
      },
      { threshold: [0, 0.05, 0.25] }
    );
    io.observe(sectionEl);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stage.pauseOnHidden();
      stopLoop();
    } else {
      ensureLoopRunning();
    }
  });

  // Register chapter-approach lazy warmup (zero eager asset fetches during 000 BOOT)
  onChapterApproach('sec-home', () => {
    startStagedWarmup();
  });

  // Initial DOM setup (no network asset fetches yet)
  root.dataset.mood = mood;
  portal.dataset.mood = mood;
  if (sectionEl) sectionEl.dataset.mood = mood;
  renderer.setMood(mood);
  renderer.setDofEnabled(true);
  character.setMood(mood);
  propFx.setAtelierMood(mood);
  buildHotspotPins();
  setLanguage(lang);
  handleResize();
  syncChromeVisibility();

  // ==================== PUBLIC BRIDGES ====================
  window.setHomeRoomLang = (l: SiteLang) => setLanguage(l);
  window.initHomeRoom = () => {
    startStagedWarmup();
    handleResize();
  };
  window.syncHomeRoomVisibility = () => {
    const hiddenBySolo =
      document.body.classList.contains('standalone-mode') &&
      !sectionEl?.classList.contains('standalone-active');
    if (hiddenBySolo) {
      isInViewport = false;
      pauseAudioOnLeave();
      stopLoop();
    } else if (sectionEl?.classList.contains('standalone-active')) {
      isInViewport = true;
      startStagedWarmup();
      handleResize();
      ensureLoopRunning();
    }
  };

  const api: AtelierFullPublicAPI = {
    getConfig: () => CONFIG,
    getState: () => {
      const sorted = [...frameTimes].sort((a, b) => a - b);
      const p95 = sorted.length ? sorted[Math.floor(sorted.length * 0.95)] : 0;
      const avg = sorted.length ? sorted.reduce((s, v) => s + v, 0) / sorted.length : 0;
      return {
        backend: renderer.backend,
        lang,
        mood,
        dofEnabled,
        muted: audio.muted,
        bootProgress: Number(camera.bootProgress.toFixed(3)),
        activeModal,
        activeHotspotId,
        isChapterActive,
        isInViewport,
        rafRunning: Boolean(rafId),
        assetsReady: { ...assetsReady },
        character: character.getState(),
        book: bookModal.getState(),
        vinyl: vinylModal.getState(),
        projector: projectorModal.getState(),
        posterIndex: postersModal.activeIndex,
        perf: {
          samples: sorted.length,
          avgMs: Number(avg.toFixed(2)),
          p95Ms: Number(p95.toFixed(2)),
        },
      };
    },
    worldToScreen: (nx, ny) => camera.worldToScreen(nx, ny),
    screenToWorld: (sx, sy) => camera.screenToWorld(sx, sy),
    setBootProgress,
    enterAtelier: () => setBootProgress(1),
    returnToBoot: () => {
      closeModal(true);
      window.__OSCAR_DIRECTOR__?.navigateTo?.('top');
    },
    setMood: (m) => setMood(m),
    setDofEnabled,
    setSoundMuted,
    setLanguage,
    setChapterActive,
    pauseAudioOnLeave,
    restoreAudioOnEnter,
    openHotspot,
    closeModal,
    walkTo: (nx, ny) => {
      character.walkTo({ x: nx, y: ny }, { showRipple: true, camera });
      ensureLoopRunning();
    },
    snapCamera: () => {
      camera.snapToTargets();
      renderOneFrameIfIdle();
    },
    resetFrameStats: () => {
      frameTimes.length = 0;
    },
    modals: {
      posters: postersModal,
      book: bookModal,
      vinyl: vinylModal,
      projector: projectorModal,
    },
    parser: AtelierPlaylistParser,
  };

  window.__ATELIER__ = api;
}
