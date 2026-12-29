/**
 * 03 Gallery Chapter Entrypoint (`initGalleryChapter`)
 * - Exclusively displays Personal Asset Manager (个人资产管理系统) as an Apple Minimalist
 *   Space-Gray & Optical Glass 3D Data Monolith inside the study display cabinet
 * - No Swiss Index / Solo mode tabs; keeps WebGL-disabled static cutaway fallback
 * - `vendor/three-r150.min.js` is strictly lazy-loaded on chapter approach ONLY when WebGL is supported
 * - Projects live 3D-to-2D architectural layer callouts (`L1–L4`) in exploded axonometric mode
 * - Click-to-Load external video embed facade inside `#shop-detail-modal`
 */

import { GALLERY_I18N, PERSONAL_ASSET_MANAGER, PROJECTS } from '../../../data/projects';
import { ASSET_MANIFEST, type SiteLang } from '../../../data/site';
import { assetUrl, loadScriptOnce } from '../../../lib/assets';
import { onReducedMotionChange, prefersReducedMotion } from '../runtime';
import { getSiteLang, onChapterApproach, subscribeLang } from '../store';
import { createThreeView } from './camera';
import { createGalleryInteraction } from './interaction';
import { createGalleryModalController } from './sandboxes';
import type { GalleryView, ProjectedLayerAnchor, ThreeNamespace } from './types';

let initialized = false;

function supportsWebGL(): boolean {
  try {
    const testCanvas = document.createElement('canvas');
    const opts: WebGLContextAttributes = {
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    };
    const gl = testCanvas.getContext('webgl2', opts) || testCanvas.getContext('webgl', opts);
    if (!gl) return false;
    const loseExt = gl.getExtension('WEBGL_lose_context');
    loseExt?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function initGalleryChapter(): void {
  if (initialized || typeof window === 'undefined' || typeof document === 'undefined') return;

  const vaultEl = document.getElementById('sec-projects');
  const stageEl = document.getElementById('proj-route-atelier');
  const worldHostEl = vaultEl?.querySelector<HTMLElement>('.flight[data-world="vault"]') ?? null;
  if (!vaultEl || !stageEl || !worldHostEl) return;

  const vault: HTMLElement = vaultEl;
  const stage: HTMLElement = stageEl;
  const worldHost: HTMLElement = worldHostEl;

  initialized = true;

  const modal = document.getElementById('shop-detail-modal');
  const swipeZone = stage.querySelector<HTMLElement>('.exhibit-grab');
  const calloutRoot = document.getElementById('pam-explode-callouts');
  const calloutMap = new Map<string, HTMLElement>();
  calloutRoot?.querySelectorAll<HTMLElement>('.pam-callout[data-layer-id]').forEach((el) => {
    const id = el.dataset.layerId;
    if (id) calloutMap.set(id, el);
  });

  window.instrumentCatalog = PROJECTS;

  const clock = () => performance.now() / 1000;
  const isSmall = () => getComputedStyle(vault).getPropertyValue('--g-mobile').trim() === '1';
  const isSolo = () => document.body.classList.contains('standalone-mode');

  let lang: SiteLang = getSiteLang();
  let langSyncedOnce = false;
  let split = false;
  let turn = 0;
  let spin = 0;
  let drag: { x: number; t: number; id: number; orig: number } | null = null;
  let suppress = false;
  let px = 0;
  let py = 0;
  let inDetail = false;
  const changeAt = -10;
  let detailTimer = 0;
  let frame = 0;
  let view: GalleryView | null = null;
  let dirty = true;
  let isVisible = false;
  let isChapterActive = false;
  let pausedByDirector = false;
  let lastTime = 0;

  let warmStarted = false;
  let threeLoading = false;
  let threeLoaded = Boolean(window.THREE);
  let webglFailed = false;

  function syncExplodeCallouts(anchors: ProjectedLayerAnchor[], explodeAmount: number): void {
    if (!calloutRoot) return;
    const active = explodeAmount > 0.04 && anchors.length > 0 && !vault.classList.contains('g-static');
    calloutRoot.classList.toggle('is-visible', active);
    calloutRoot.style.setProperty('--callout-alpha', active ? String(Math.min(1, (explodeAmount - 0.04) / 0.65)) : '0');
    if (!active) return;

    const mobile = isSmall();
    // Sort top-to-bottom by screen Y so we can enforce a crisp minimum vertical separation
    const ordered = [...anchors].sort((a, b) => a.yPct - b.yPct);
    const minGap = mobile ? 8.6 : 10.5;
    const minY = mobile ? 10.5 : 17;
    const maxY = mobile ? 43.5 : 78;

    let prevY = minY - minGap;
    for (const item of ordered) {
      const y = Math.min(maxY, Math.max(minY, Math.max(item.yPct, prevY + minGap)));
      prevY = y;
      const el = calloutMap.get(item.id);
      if (!el) continue;
      // Desktop: anchor cleanly near the sculpture's right margin without crossing left editorial copy
      // Mobile: alternate compactly or align neatly near right edge inside safe viewport
      const clampedX = mobile
        ? Math.min(62, Math.max(46, item.xPct + 4))
        : Math.min(82, Math.max(66, item.xPct + 6.5));
      el.style.left = `${clampedX.toFixed(2)}%`;
      el.style.top = `${y.toFixed(2)}%`;
    }
  }

  const onStage = (): boolean => {
    if (isSolo() && !vault.classList.contains('standalone-active')) return false;
    if (pausedByDirector) return false;
    return typeof IntersectionObserver === 'function' ? isVisible || isChapterActive : isChapterActive;
  };

  function isBlocked(): boolean {
    return (
      document.hidden ||
      (isSolo() && !vault.classList.contains('standalone-active')) ||
      document.body.classList.contains('reader-open') ||
      document.body.classList.contains('room-modal-open') ||
      document.body.classList.contains('k5-credits-open') ||
      document.body.classList.contains('shop-modal-open') ||
      Boolean(modal?.classList.contains('is-open'))
    );
  }

  function stop3DRaf(): void {
    if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  function cancelPush(): void {
    if (detailTimer) {
      window.clearTimeout(detailTimer);
      detailTimer = 0;
    }
    inDetail = false;
  }

  function createFallbackView(): GalleryView {
    const img = document.createElement('img');
    img.className = 'fallback';
    img.alt = PERSONAL_ASSET_MANAGER.displayName[lang];
    img.decoding = 'async';
    vault.classList.add('g-static');
    syncExplodeCallouts([], 0);
    interaction.benchLabels();
    let shown = -1;
    return {
      c: img,
      live: false,
      period: () => 1,
      draw() {
        const ix = Number(split);
        if (shown !== ix) {
          const relPath = split
            ? ASSET_MANIFEST.gallery.pamFallbackExploded
            : ASSET_MANIFEST.gallery.pamFallbackAssembled;
          img.src = assetUrl(relPath);
          shown = ix;
        }
      },
      stats: () => ({ fallback: true, index: 0, split }),
    };
  }

  function switchToFallbackView(): void {
    stop3DRaf();
    webglFailed = true;
    if (view && view.live) {
      view.c.remove();
    }
    view = createFallbackView();
    view.c.setAttribute('aria-hidden', 'true');
    if (view.c.parentNode !== worldHost) {
      worldHost.appendChild(view.c);
    }
    view.draw();
  }

  function warmGalleryResources(): void {
    if (warmStarted) return;
    warmStarted = true;

    vault.dataset.galleryBg = 'ready';
    if (vault.dataset.galleryLight === 'dusk' || vault.dataset.galleryLight === 'night') {
      vault.dataset.galleryNightBg = 'ready';
    }

    if (!supportsWebGL()) {
      webglFailed = true;
      if (onStage() && !isBlocked()) {
        ensureView()?.draw();
      }
      return;
    }

    if (window.THREE) {
      threeLoaded = true;
      if (onStage() && !isBlocked()) requestDraw();
      return;
    }

    threeLoading = true;
    void loadScriptOnce(ASSET_MANIFEST.gallery.threeVendor)
      .then(() => {
        threeLoading = false;
        threeLoaded = Boolean(window.THREE);
        if (!threeLoaded) {
          webglFailed = true;
        }
        if (onStage() && !isBlocked()) {
          requestDraw();
        }
      })
      .catch((err) => {
        console.warn('03 Gallery Three.js lazy-load failed, using static fallback:', err);
        threeLoading = false;
        threeLoaded = false;
        webglFailed = true;
        if (onStage() && !isBlocked()) {
          switchToFallbackView();
        }
      });
  }

  function ensureView(): GalleryView | null {
    if (!view) {
      if (!warmStarted) {
        warmGalleryResources();
      }
      if (threeLoading && !webglFailed) {
        return null;
      }

      if (!webglFailed && window.THREE) {
        try {
          view = createThreeView(window.THREE as ThreeNamespace, {
            vault,
            worldHost,
            isReducedMotion: prefersReducedMotion,
            isSmall,
            clock,
            getIndex: () => 0,
            getSplit: () => split,
            getInDetail: () => inDetail,
            getChangeAt: () => changeAt,
            getPointer: () => ({ px, py }),
            isDragging: () => Boolean(drag),
            getTurn: () => turn,
            setTurn: (next) => {
              turn = next;
            },
            getSpin: () => spin,
            setSpin: (next) => {
              spin = next;
            },
            isDirty: () => dirty,
            clearDirty: () => {
              dirty = false;
            },
            onAnchorsUpdate: syncExplodeCallouts,
          });
        } catch (err) {
          console.warn('03 Gallery WebGL init fallback:', err);
          webglFailed = true;
        }
      }

      if (!view) {
        view = createFallbackView();
      }

      view.c.setAttribute('aria-hidden', 'true');
      if (view.live) {
        view.c.addEventListener(
          'webglcontextlost',
          (ev) => {
            if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
            switchToFallbackView();
          },
          { once: true }
        );
      }
    }

    if (view.c.parentNode !== worldHost) {
      worldHost.appendChild(view.c);
      dirty = true;
    }
    return view;
  }

  function tick(ms: number): void {
    frame = 0;
    if (!onStage() || isBlocked()) return;
    const v = ensureView();
    if (!v) return;

    const t = ms / 1000;
    const reduced = prefersReducedMotion();
    if (v.live && !reduced && lastTime && t - lastTime < (drag ? 0.009 : v.period())) {
      requestDraw();
      return;
    }
    const dt = lastTime ? Math.min(0.045, Math.max(0.004, t - lastTime)) : 0.016;
    lastTime = t;

    try {
      v.draw(t, dt);
    } catch (err) {
      if (!v.live) throw err;
      console.warn('03 instrument rendering fallback:', err);
      switchToFallbackView();
      return;
    }

    if (v.live && !reduced) {
      requestDraw();
    }
  }

  function requestDraw(): void {
    if (!onStage() || isBlocked()) {
      stop3DRaf();
      return;
    }
    if (!warmStarted) {
      warmGalleryResources();
    }
    if (threeLoading && !webglFailed) {
      return;
    }
    if (view && !view.live) {
      ensureView()?.draw();
      return;
    }
    if (frame) return;
    frame = requestAnimationFrame(tick);
  }

  function splitText(): void {
    interaction.benchLabels();
    const copy = GALLERY_I18N[lang];
    vault.querySelectorAll<HTMLButtonElement>('[data-act="split"]').forEach((b) => {
      b.setAttribute('aria-pressed', String(split));
      if (!b.classList.contains('grab')) {
        b.textContent = split ? copy.assembleBtn : copy.explodeBtn;
      }
    });
  }

  function renderProjectCopy(): void {
    const p = PERSONAL_ASSET_MANAGER;
    const setTxt = (selector: string, val: string) => {
      const el = vault.querySelector<HTMLElement>(selector);
      if (el) el.textContent = val;
    };

    setTxt('#air-index', p.badgeChip[lang]);
    setTxt('#air-name', p.displayName[lang]);
    setTxt('#air-kind', p.menuBrief[lang]);
    setTxt('#air-text', p.spotSummary[lang]);

    const specEl = vault.querySelector<HTMLElement>('#air-spec');
    if (specEl) {
      specEl.replaceChildren(
        ...p.spotSpecs[lang].map((k) => {
          const span = document.createElement('span');
          span.textContent = k;
          return span;
        })
      );
    }
    splitText();
  }

  function splitNow(): void {
    cancelPush();
    split = !split;
    splitText();
    requestDraw();
  }

  function inspect(autoplayVideo = false): void {
    window.clearTimeout(detailTimer);
    inDetail = true;
    requestDraw();
    detailTimer = window.setTimeout(
      () => {
        detailTimer = 0;
        if (inDetail && onStage() && !isBlocked()) {
          modalCtl.openShopProjectDetail(0, { autoplayVideo });
        }
        inDetail = false;
        requestDraw();
      },
      prefersReducedMotion() ? 0 : 220
    );
  }

  const modalCtl = createGalleryModalController({
    getLang: () => lang,
    getActiveIndex: () => 0,
    selectProject: () => {},
    onModalOpen: () => {
      stop3DRaf();
    },
    onModalClose: () => {
      requestDraw();
    },
  });

  const interaction = createGalleryInteraction({
    vault,
    swipeZone,
    modal,
    getLang: () => lang,
    getSplit: () => split,
    getInDetail: () => inDetail,
    onStage,
    isBlocked,
    cancelPush,
    markDirty: () => {
      dirty = true;
    },
    requestDraw,
    splitNow,
  });

  if (swipeZone) {
    swipeZone.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || e.button !== 0 || vault.classList.contains('g-static')) return;
      cancelPush();
      suppress = false;
      drag = { x: e.clientX, t: clock(), id: e.pointerId, orig: e.clientX };
      spin = 0;
      try {
        swipeZone.setPointerCapture(e.pointerId);
      } catch {
        // Ignore synthetic pointer events
      }
    });

    swipeZone.addEventListener('pointermove', (e) => {
      if (!drag || drag.id !== e.pointerId || e.defaultPrevented) return;
      const t = clock();
      const dx = (e.clientX - drag.x) * 0.013;
      if (Math.abs(e.clientX - drag.orig) > 4) suppress = true;
      turn += dx;
      spin = prefersReducedMotion()
        ? 0
        : Math.min(5, Math.max(-5, dx / Math.max(0.017, t - drag.t)));
      drag.x = e.clientX;
      drag.t = t;
      requestDraw();
    });

    const endDrag = (e?: PointerEvent) => {
      if (drag && (!e || e.pointerId == null || drag.id === e.pointerId)) {
        drag = null;
      }
    };
    swipeZone.addEventListener('pointerup', endDrag);
    swipeZone.addEventListener('pointercancel', endDrag);
    swipeZone.addEventListener('lostpointercapture', () => {
      drag = null;
    });

    swipeZone.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.stopPropagation();
        e.preventDefault();
        turn += (e.key === 'ArrowRight' ? 1 : -1) * 0.4;
        requestDraw();
      }
    });
  }

  vault.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-act]');
    if (!b) return;
    if (b.dataset.act === 'split') {
      if (e.detail && suppress && b === swipeZone) {
        suppress = false;
        return;
      }
      splitNow();
      return;
    }
    if (b.dataset.act === 'video') {
      inspect(true);
      return;
    }
    if (b.dataset.act === 'open') {
      inspect(false);
    }
  });

  vault.addEventListener(
    'pointermove',
    (e) => {
      if (!onStage() || prefersReducedMotion() || e.pointerType === 'touch' || isBlocked()) return;
      px = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      py = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      requestDraw();
    },
    { passive: true }
  );

  if (typeof IntersectionObserver === 'function') {
    new IntersectionObserver(
      (rows) => {
        const ent = rows[0];
        if (!ent) return;
        const wasVisible = isVisible;
        isVisible = ent.isIntersecting && ent.intersectionRatio > 0.08;
        if (isVisible && !wasVisible) {
          pausedByDirector = false;
        }
        if (!isVisible) {
          cancelPush();
          stop3DRaf();
        }
        worldHost.classList.toggle('live', isVisible);
        if (isVisible) requestDraw();
      },
      { threshold: [0, 0.1, 0.4] }
    ).observe(vault);
  }

  if (typeof MutationObserver === 'function') {
    new MutationObserver(requestDraw).observe(vault, {
      attributes: true,
      attributeFilter: ['class'],
    });
    if (modal) {
      new MutationObserver(requestDraw).observe(modal, {
        attributes: true,
        attributeFilter: ['class'],
      });
    }
  }
  document.addEventListener('visibilitychange', requestDraw);
  window.addEventListener(
    'resize',
    () => {
      dirty = true;
      requestDraw();
    },
    { passive: true }
  );
  onReducedMotionChange(() => {
    spin = 0;
    requestDraw();
  });

  function setProjectsLang(nextLang: SiteLang): void {
    const normalized: SiteLang = nextLang === 'en' ? 'en' : 'zh';
    if (langSyncedOnce && normalized === lang) return;
    lang = normalized;
    langSyncedOnce = true;

    vault
      .querySelectorAll<HTMLElement>(
        '.exhibit-copy [data-zh], .maker-note [data-zh], .pam-explode-callouts [data-zh]'
      )
      .forEach((el) => {
        const text = el.dataset[lang];
        if (text) el.textContent = text;
      });
    renderProjectCopy();
    modalCtl.syncLanguage(lang);
  }

  function updateProjectsVfxVisibility(): void {
    if (!onStage() || isBlocked()) {
      stop3DRaf();
    } else {
      requestDraw();
    }
  }

  onChapterApproach('sec-projects', () => {
    warmGalleryResources();
  });

  subscribeLang((nextLang) => setProjectsLang(nextLang));

  window.initProjectsVfx = initGalleryChapter;
  window.selectShopProject = () => {};
  window.selectProject = () => {};
  window.openShopProjectDetail = (idx?: number) => modalCtl.openShopProjectDetail(idx);
  window.closeShopProjectDetail = () => modalCtl.closeShopProjectDetail();
  window.triggerShopModalAction = (actionId: string) => modalCtl.triggerShopModalAction(actionId);
  window.triggerProjectAction = (actionId: string) => modalCtl.triggerShopModalAction(actionId);
  window.setProjectsLang = setProjectsLang;
  window.setProjectsShowcaseMode = () => {};
  window.getProjectsShowcaseMode = () => 'atelier';
  window.updateProjectsVfxVisibility = updateProjectsVfxVisibility;

  window.__PROJECTS_3D__ = {
    setChapterActive(active: boolean) {
      isChapterActive = Boolean(active);
      pausedByDirector = !isChapterActive;
      if (!isChapterActive) {
        cancelPush();
        stop3DRaf();
        return;
      }
      warmGalleryResources();
      requestDraw();
    },
    stats: () => ({
      isVisible,
      isChapterActive,
      rafRunning: Boolean(frame),
      threeLoaded,
      webglFailed,
      ...(view ? view.stats() : { index: 0, split }),
    }),
  };

  setProjectsLang(lang);
}
