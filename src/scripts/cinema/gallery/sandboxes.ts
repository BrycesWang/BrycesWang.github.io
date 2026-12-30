/**
 * 03 Gallery Personal Asset Manager Dossier & Click-to-Load External Video Facade Controller
 * - Zero third-party scripts or iframes preloaded on page load or modal open.
 * - Hydrates static 16:9 WebP cover poster strictly on modal open.
 * - When `videoEmbedUrl` is configured: mounts a responsive 16:9 `<iframe>` on demand
 *   (`loading="lazy"`, `allowfullscreen`, `referrerpolicy="strict-origin-when-cross-origin"`),
 *   and unmounts it cleanly on modal close to stop playback immediately.
 * - When `videoEmbedUrl` is empty: displays a restrained, bilingual Apple frosted-glass status notice
 *   explaining how to configure `videoEmbedUrl` in `src/data/projects.ts` (zero errors / zero broken icons).
 * - Full keyboard accessibility: focus trap, Esc dismissal, and focus restoration.
 */

import { GALLERY_I18N, MODAL_THUMB_SVG, PERSONAL_ASSET_MANAGER } from '../../../data/projects';
import type { SiteLang } from '../../../data/site';

export interface ModalControllerOptions {
  getLang(): SiteLang;
  getActiveIndex(): number;
  selectProject(idx: number, source?: string): void;
  onModalOpen(): void;
  onModalClose(): void;
}

export interface GalleryModalController {
  openShopProjectDetail(idx?: number, options?: { autoplayVideo?: boolean }): void;
  closeShopProjectDetail(): void;
  triggerShopModalAction(actionId: string): void;
  syncLanguage(lang: SiteLang): void;
  syncActiveProject(idx: number, source?: string): void;
  isModalOpen(): boolean;
}

function isDouyinPlayerUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw, window.location.href);
    return /(?:^|\.)open\.douyin\.com$/i.test(parsed.hostname) && parsed.pathname.includes('/player/');
  } catch {
    return false;
  }
}

const DOUYIN_PC_MIN_WIDTH = 768;
const DOUYIN_PC_CONTROL_BAR_PX = 36;
const DOUYIN_PC_BASE_HEIGHT = Math.ceil((DOUYIN_PC_MIN_WIDTH * 9) / 16) + DOUYIN_PC_CONTROL_BAR_PX; // 468px

function isSafeEmbedUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed, window.location.href);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function createGalleryModalController(opts: ModalControllerOptions): GalleryModalController {
  const modal = document.getElementById('shop-detail-modal');
  const modalBackdrop = modal?.querySelector<HTMLElement>('.shop-modal-backdrop') ?? null;
  const modalBody = modal?.querySelector<HTMLElement>('.shop-modal-body') ?? null;
  const modalThumb = document.getElementById('shop-modal-thumb');
  const modalSeal = document.getElementById('shop-modal-seal');
  const modalStars = document.getElementById('shop-modal-stars');
  const modalCat = document.getElementById('shop-modal-cat');
  const modalTitle = document.getElementById('shop-modal-title');
  const modalClose = document.getElementById('shop-modal-close') as HTMLButtonElement | null;

  const videoStage = document.getElementById('shop-modal-video-stage');
  const posterImg = document.getElementById('pam-video-poster') as HTMLImageElement | null;
  const embedSlot = document.getElementById('pam-video-embed-slot');
  const videoPlayOverlay = document.getElementById(
    'pam-video-play-overlay'
  ) as HTMLButtonElement | null;
  const videoPlatformChip = document.getElementById('pam-video-platform-chip');
  const videoPlayLabel = document.getElementById('pam-video-play-label');
  const videoMeta = document.getElementById('pam-video-meta');
  const videoKicker = document.getElementById('pam-video-kicker');
  const pendingNotice = document.getElementById('pam-video-pending-notice');
  const pendingPlatformLabel = document.getElementById('pam-pending-platform-label');
  const pendingTitle = document.getElementById('pam-pending-title');
  const pendingBody = document.getElementById('pam-pending-body');
  const pendingExternalLink = document.getElementById(
    'pam-pending-external-link'
  ) as HTMLAnchorElement | null;
  const pendingCloseBtn = document.getElementById(
    'pam-pending-close-btn'
  ) as HTMLButtonElement | null;
  const externalCornerLink = document.getElementById(
    'pam-video-external-corner'
  ) as HTMLAnchorElement | null;

  const modalBlueprint = document.getElementById('shop-modal-blueprint');
  const modalValuesLabel = document.getElementById('shop-modal-values-label');
  const modalValuePillars = document.getElementById('pam-value-pillars');
  const modalDesc = document.getElementById('shop-modal-desc');
  const modalHighlightsLabel = document.getElementById('shop-modal-highlights-label');
  const modalHighlights = document.getElementById('shop-modal-highlights');
  const modalMetrics = document.getElementById('shop-modal-metrics');
  const modalStackLabel = document.getElementById('shop-modal-stack-label');
  const modalStack = document.getElementById('shop-modal-stack');
  const modalSecondaryCta = document.getElementById(
    'shop-modal-secondary-cta'
  ) as HTMLButtonElement | null;

  let modalOpen = false;
  let posterHydrated = false;
  let embedMounted = false;
  let activeEmbedIsDouyin = false;
  let stageResizeObserver: ResizeObserver | null = null;
  let lastFocusedBeforeModal: Element | null = null;

  function syncDouyinStageLayout(): void {
    if (!videoStage || !embedSlot) return;
    const iframe = embedSlot.querySelector<HTMLIFrameElement>('.pam-embed-iframe');
    if (!embedMounted || !activeEmbedIsDouyin || !iframe) {
      videoStage.classList.remove('is-douyin-active', 'is-douyin-scaled');
      videoStage.style.removeProperty('height');
      iframe?.style.removeProperty('width');
      iframe?.style.removeProperty('height');
      iframe?.style.removeProperty('transform');
      return;
    }

    const stageWidth = Math.floor(videoStage.clientWidth);
    if (stageWidth <= 0) return;

    videoStage.classList.add('is-douyin-active');
    if (stageWidth >= DOUYIN_PC_MIN_WIDTH) {
      // Desktop / wide viewport: Douyin PC player needs 16:9 video + 35px control bar (36px safe)
      const exactHeight = Math.ceil((stageWidth * 9) / 16) + DOUYIN_PC_CONTROL_BAR_PX;
      videoStage.classList.remove('is-douyin-scaled');
      videoStage.style.height = `${exactHeight}px`;
      iframe.style.width = `${stageWidth}px`;
      iframe.style.height = `${exactHeight}px`;
      iframe.style.transform = '';
    } else {
      // Narrow / mobile viewport (<768px): Douyin's mobile mode forces a 324x720 portrait box with scrollbars.
      // Mount at Douyin's exact 768x468 PC viewport and scale proportionally to fit width cleanly with 0 scrollbars.
      const scale = stageWidth / DOUYIN_PC_MIN_WIDTH;
      const scaledHeight = Math.ceil(DOUYIN_PC_BASE_HEIGHT * scale);
      videoStage.classList.add('is-douyin-scaled');
      videoStage.style.height = `${scaledHeight}px`;
      iframe.style.width = `${DOUYIN_PC_MIN_WIDTH}px`;
      iframe.style.height = `${DOUYIN_PC_BASE_HEIGHT}px`;
      iframe.style.transform = `scale(${scale.toFixed(6)})`;
    }
  }

  function getConfiguredEmbedUrl(): string {
    return (videoStage?.dataset.embedUrl ?? PERSONAL_ASSET_MANAGER.videoEmbedUrl ?? '').trim();
  }

  function getConfiguredPlatformUrl(): string {
    return (videoStage?.dataset.platformUrl ?? PERSONAL_ASSET_MANAGER.videoPlatformUrl ?? '').trim();
  }

  function hydratePosterImage(): void {
    if (!posterImg || posterHydrated) return;
    posterHydrated = true;
    const posterUrl = videoStage?.dataset.poster;
    if (posterUrl && !posterImg.getAttribute('src')) {
      posterImg.src = posterUrl;
    }
  }

  function syncExternalPlatformLinks(): void {
    const lang = opts.getLang();
    const t = GALLERY_I18N[lang];
    const platformUrl = getConfiguredPlatformUrl();
    const valid = isSafeEmbedUrl(platformUrl);

    if (externalCornerLink) {
      externalCornerLink.textContent = t.videoWatchExternal;
      if (valid) {
        externalCornerLink.href = platformUrl;
        externalCornerLink.hidden = false;
      } else {
        externalCornerLink.removeAttribute('href');
        externalCornerLink.hidden = true;
      }
    }

    if (pendingExternalLink) {
      pendingExternalLink.textContent = t.videoWatchExternal;
      if (valid) {
        pendingExternalLink.href = platformUrl;
        pendingExternalLink.hidden = false;
      } else {
        pendingExternalLink.removeAttribute('href');
        pendingExternalLink.hidden = true;
      }
    }
  }

  function hidePendingNotice(): void {
    if (pendingNotice) pendingNotice.hidden = true;
    videoStage?.classList.remove('is-pending');
    if (videoPlayOverlay && !embedMounted) {
      videoPlayOverlay.hidden = false;
    }
  }

  function unmountVideoEmbed(): void {
    embedMounted = false;
    activeEmbedIsDouyin = false;
    if (stageResizeObserver) {
      stageResizeObserver.disconnect();
      stageResizeObserver = null;
    }
    if (embedSlot) {
      embedSlot.replaceChildren();
    }
    if (videoStage) {
      videoStage.classList.remove('is-playing', 'is-pending', 'is-douyin-active', 'is-douyin-scaled');
      videoStage.style.removeProperty('height');
    }
    if (pendingNotice) pendingNotice.hidden = true;
    if (videoPlayOverlay) videoPlayOverlay.hidden = false;
  }

  function activateVideoFacade(reload = false): void {
    hydratePosterImage();
    syncExternalPlatformLinks();
    videoStage?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    const embedUrl = getConfiguredEmbedUrl();
    if (!isSafeEmbedUrl(embedUrl)) {
      // No external video embed configured yet: present clean frosted-glass status notice
      unmountVideoEmbed();
      if (videoPlayOverlay) videoPlayOverlay.hidden = true;
      if (pendingNotice) pendingNotice.hidden = false;
      videoStage?.classList.add('is-pending');
      return;
    }

    if (embedMounted && !reload) return;
    if (!embedSlot) return;

    embedSlot.replaceChildren();
    if (pendingNotice) pendingNotice.hidden = true;
    videoStage?.classList.remove('is-pending');

    const lang = opts.getLang();
    const isDouyin = isDouyinPlayerUrl(embedUrl);
    const iframe = document.createElement('iframe');
    iframe.className = 'pam-embed-iframe';
    iframe.src = embedUrl;
    iframe.title = PERSONAL_ASSET_MANAGER.title[lang];
    iframe.loading = 'lazy';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.setAttribute(
      'allow',
      'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen'
    );
    iframe.setAttribute('frameborder', '0');
    iframe.setAttribute('scrolling', 'no');

    embedSlot.appendChild(iframe);
    embedMounted = true;
    activeEmbedIsDouyin = isDouyin;
    videoStage?.classList.add('is-playing');
    if (videoPlayOverlay) videoPlayOverlay.hidden = true;

    if (isDouyin && videoStage) {
      syncDouyinStageLayout();
      if (typeof ResizeObserver !== 'undefined') {
        stageResizeObserver?.disconnect();
        stageResizeObserver = new ResizeObserver(() => {
          syncDouyinStageLayout();
        });
        stageResizeObserver.observe(videoStage);
      }
    }
  }

  function renderModalContent(): void {
    if (!modal) return;
    const lang = opts.getLang();
    const p = PERSONAL_ASSET_MANAGER;
    const t = GALLERY_I18N[lang];

    if (modalThumb) modalThumb.innerHTML = MODAL_THUMB_SVG[0];
    if (modalSeal) modalSeal.textContent = `NO.${p.code}`;
    if (modalStars) modalStars.textContent = p.badgeChip[lang];
    if (modalCat) modalCat.textContent = p.cat[lang];
    if (modalTitle) modalTitle.textContent = p.title[lang];

    modal.dataset.case = p.id;
    modalClose?.setAttribute('aria-label', t.closeModalLabel);
    if (modalClose) modalClose.title = t.closeModalTitle;

    if (posterImg) posterImg.alt = p.title[lang];
    if (videoPlatformChip) videoPlatformChip.textContent = p.videoPlatformLabel[lang];
    if (videoPlayLabel) videoPlayLabel.textContent = t.videoPlayCta;
    if (videoMeta) videoMeta.textContent = t.videoMeta;
    if (videoKicker) videoKicker.textContent = t.videoKicker;
    videoPlayOverlay?.setAttribute('aria-label', t.videoPlayCta);

    if (pendingPlatformLabel) pendingPlatformLabel.textContent = p.videoPlatformLabel[lang];
    if (pendingTitle) pendingTitle.textContent = t.videoPendingTitle;
    if (pendingBody) pendingBody.textContent = t.videoPendingBody;
    if (pendingCloseBtn) pendingCloseBtn.textContent = t.videoPendingClose;
    syncExternalPlatformLinks();

    if (modalBlueprint) {
      modalBlueprint.replaceChildren();
      const tag = document.createElement('span');
      tag.className = 'shop-blueprint-tag';
      tag.textContent = t.blueprintTag;
      const spec = document.createElement('span');
      spec.className = 'shop-blueprint-spec';
      spec.textContent = p.blueprint[lang];
      modalBlueprint.append(tag, spec);
    }

    if (modalValuesLabel) modalValuesLabel.textContent = t.valuesLabel;
    if (modalValuePillars) {
      modalValuePillars.replaceChildren(
        ...p.valuePillars.map((pillar) => {
          const card = document.createElement('article');
          card.className = 'pam-value-card';
          const code = document.createElement('span');
          code.className = 'pam-value-code';
          code.textContent = pillar.code;
          const title = document.createElement('h5');
          title.className = 'pam-value-title';
          title.textContent = pillar.title[lang];
          const desc = document.createElement('p');
          desc.className = 'pam-value-desc';
          desc.textContent = pillar.desc[lang];
          card.append(code, title, desc);
          return card;
        })
      );
    }

    if (modalDesc) modalDesc.textContent = p.fullDesc[lang];
    if (modalHighlightsLabel) modalHighlightsLabel.textContent = t.painPointsLabel;
    if (modalStackLabel) modalStackLabel.textContent = t.stackLabel;

    if (modalHighlights) {
      modalHighlights.replaceChildren(
        ...p.painPoints[lang].map((line) => {
          const li = document.createElement('li');
          li.textContent = line;
          return li;
        })
      );
    }

    if (modalMetrics) {
      modalMetrics.replaceChildren(
        ...p.metrics.map((m) => {
          const card = document.createElement('div');
          card.className = 'shop-metric-card';
          const val = document.createElement('div');
          val.className = 'shop-metric-val';
          val.textContent = m.val;
          const lbl = document.createElement('div');
          lbl.className = 'shop-metric-lbl';
          lbl.textContent = m.label[lang];
          card.append(val, lbl);
          return card;
        })
      );
    }

    if (modalStack) {
      modalStack.replaceChildren(
        ...p.stack.map((s) => {
          const pill = document.createElement('span');
          pill.className = 'shop-stack-pill';
          pill.textContent = s;
          return pill;
        })
      );
    }

    if (modalSecondaryCta) {
      modalSecondaryCta.textContent = t.replayFilmBtn;
    }
  }

  function openShopProjectDetail(
    _idx?: number,
    options: { autoplayVideo?: boolean } = {}
  ): void {
    if (!modal) return;
    if (!modalOpen) lastFocusedBeforeModal = document.activeElement;
    modalOpen = true;
    opts.onModalOpen();
    renderModalContent();
    hydratePosterImage();
    unmountVideoEmbed();
    if (modalBody) modalBody.scrollTop = 0;

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('shop-modal-open');
    window.__OSCAR_DIRECTOR__?.syncModalState?.();

    requestAnimationFrame(() => {
      if (!modalOpen) return;
      if (options.autoplayVideo) {
        activateVideoFacade(false);
      }
      modalClose?.focus({ preventScroll: true });
    });
  }

  function closeShopProjectDetail(): void {
    if (!modal || !modalOpen) return;
    modalOpen = false;
    unmountVideoEmbed();
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('shop-modal-open');
    window.__OSCAR_DIRECTOR__?.syncModalState?.();
    opts.onModalClose();

    const prevEl = lastFocusedBeforeModal as HTMLElement | null;
    if (prevEl && prevEl.isConnected && typeof prevEl.focus === 'function') {
      try {
        prevEl.focus({ preventScroll: true });
      } catch {
        // Ignore unfocusable target
      }
    }
  }

  function triggerShopModalAction(actionId: string): void {
    if (actionId === 'play-film' || actionId === 'replay-film') {
      activateVideoFacade(actionId === 'replay-film');
    }
  }

  modalBackdrop?.addEventListener('click', closeShopProjectDetail);
  modalClose?.addEventListener('click', closeShopProjectDetail);
  videoPlayOverlay?.addEventListener('click', () => activateVideoFacade(false));
  pendingCloseBtn?.addEventListener('click', hidePendingNotice);
  modalSecondaryCta?.addEventListener('click', () => activateVideoFacade(true));

  document.addEventListener('keydown', (e) => {
    if (!modalOpen) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeShopProjectDetail();
    } else if (e.key === 'Tab' && modal) {
      const focusables = Array.from(
        modal.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], iframe, [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => !el.hidden && el.offsetWidth > 0);
      if (focusables.length > 0) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
  });

  renderModalContent();

  return {
    openShopProjectDetail,
    closeShopProjectDetail,
    triggerShopModalAction,
    syncLanguage: () => renderModalContent(),
    syncActiveProject: () => {
      if (modalOpen) renderModalContent();
    },
    isModalOpen: () => modalOpen,
  };
}
