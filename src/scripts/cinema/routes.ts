/**
 * Hash Routing, History State Restoration, Document View Transitions Chapter Cuts,
 * Independent Standalone Page Mode, and 60fps 3D Depth-Stacking Choreography.
 */

import {
  CHAPTER_IDS,
  HASH_TO_SECTION,
  SECTION_IDS,
  SECTION_META,
  SECTION_TO_HASH,
  type ChapterId,
  type SectionId,
  type SurfacePolarity,
  type SiteLang,
} from '../../data/site';
import { prefersReducedMotion, type JumpOptions } from './runtime';
import { triggerChapterWarmup } from './store';

interface HistoryFinRecord {
  id: ChapterId;
  solo: boolean;
  offset: number;
  height: number;
}

interface SectionRecord {
  id: SectionId;
  el: HTMLElement | null;
  shell: HTMLElement | null;
  seam: HTMLElement | null;
  jFrame: HTMLElement | null;
  surface: SurfacePolarity;
  code: string;
  name: string;
  lastSeamOpacity: string;
  lastShellTransform: string;
  lastShellOrigin: string;
  lastShellOpacity: string;
  lastShellWillChange: string;
  lastJFrameTransform: string;
  lastJFrameWillChange: string;
}

interface ViewTransitionLike {
  ready: Promise<void>;
  finished: Promise<void>;
  skipTransition(): void;
}

type DocumentWithVT = Document & {
  startViewTransition?(callback: () => void): ViewTransitionLike;
};

const BACKDROP_BOOT = '#0e101c';
const BACKDROP_SUNLIT = '#ede6d8';
const BACKDROP_JOURNEY = '#141628';

const STANDALONE_BLOCKING_MODAL_SELECTOR =
  '.modal-backdrop.open, .modal-backdrop.is-open, ' +
  '#room-book-modal.is-open, #room-vinyl-modal.is-open, #room-cinema-modal.is-open, #room-poster-modal.is-open, ' +
  '#shop-detail-modal.is-open, #life-detail-modal.is-open, #life-trip-modal.is-open, #life-lightbox.is-open, ' +
  '#atelier-modals-portal .at-modal-backdrop.is-open, #cinema-overlay.is-open';

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoothstep = (t: number): number => t * t * (3 - 2 * t);

let booted = false;
let standaloneSecId: SectionId | null = null;
let currentActiveSecId: SectionId | null = null;
let scrollRafPending = false;
let suppressHashSyncUntil = 0;
let lastBodyBg = '';
let isMutatingHeaderControl = false;
let initialHashTargetId: ChapterId | null = null;
let userInteractedScroll = false;

let finRestoring = false;
let finTransition: ViewTransitionLike | null = null;
let finRevision = 0;
let finPriorHash = '';

const domCache = {
  ready: false,
  nav: null as HTMLElement | null,
  exitBar: null as HTMLElement | null,
  codeEl: null as HTMLElement | null,
  nameEl: null as HTMLElement | null,
  modeEl: null as HTMLElement | null,
  spacer: null as HTMLElement | null,
  overlay: null as HTMLElement | null,
  veil: null as HTMLElement | null,
  storyMain: null as HTMLElement | null,
  botHud: null as HTMLElement | null,
  pctEl: null as HTMLElement | null,
  navBtns: {} as Record<string, HTMLElement | null>,
  sections: [] as SectionRecord[],
  sectionMap: {} as Record<string, SectionRecord>,
};

let lastNavSurface = '';
let lastNavCode = '';
let lastNavName = '';
let lastNavMode = '';
let lastNavActiveId: string | null = '__init__';
let lastVeilOpacity = '';
let lastStoryTransform = '';
let lastStoryOrigin = '';
let lastStoryOpacity = '';
let lastStoryTy = 0;
let lastStoryScale = 1;
let lastOverlayPassed: boolean | null = null;
let lastOverlayPointer = '';
let lastBotHudOpacity = '';
let lastPctText = '';
let decksDirty = true;

function getSectionSurface(secEl: HTMLElement | null): SurfacePolarity {
  if (!secEl) return 'dark';
  const explicit = secEl.getAttribute('data-surface');
  if (explicit === 'light' || explicit === 'dark') return explicit;
  const meta = SECTION_META[secEl.id as SectionId];
  return meta ? meta.defaultSurface : 'light';
}

function ensureDomCache(): void {
  if (domCache.ready && domCache.storyMain && domCache.sections.length === SECTION_IDS.length) {
    return;
  }
  domCache.nav = document.getElementById('floating-nav');
  domCache.exitBar = document.getElementById('standalone-exit-bar');
  domCache.codeEl = document.getElementById('top-sec-code');
  domCache.nameEl = document.getElementById('top-sec-name');
  domCache.modeEl = document.getElementById('top-mode-badge');
  domCache.spacer = document.getElementById('hero-scroll-spacer');
  domCache.overlay = document.getElementById('hero-portal-overlay');
  domCache.veil = document.getElementById('hero-backdrop-veil');
  domCache.storyMain = document.getElementById('story-main');
  domCache.botHud = document.getElementById('hero-bottom-hud');
  domCache.pctEl = document.getElementById('hero-scroll-pct');

  const sections: SectionRecord[] = [];
  const sectionMap: Record<string, SectionRecord> = {};
  const navBtns: Record<string, HTMLElement | null> = {};

  for (const id of SECTION_IDS) {
    const el = document.getElementById(id);
    const meta = SECTION_META[id];
    navBtns[id] = document.getElementById(`nav-${id}`);
    const rec: SectionRecord = {
      id,
      el,
      shell: el ? el.querySelector<HTMLElement>('.story-shell') : null,
      seam: el ? el.querySelector<HTMLElement>('.seam-glow') : null,
      jFrame: el ? el.querySelector<HTMLElement>('.journey-3d-frame') : null,
      surface: getSectionSurface(el),
      code: (el && el.dataset.code) || meta.code,
      name: (el && el.dataset.name) || meta.name,
      lastSeamOpacity: '',
      lastShellTransform: '',
      lastShellOrigin: '',
      lastShellOpacity: '',
      lastShellWillChange: 'auto',
      lastJFrameTransform: '',
      lastJFrameWillChange: 'auto',
    };
    sections.push(rec);
    sectionMap[id] = rec;
  }

  domCache.navBtns = navBtns;
  domCache.sections = sections;
  domCache.sectionMap = sectionMap;
  domCache.ready = Boolean(
    domCache.storyMain && sections.length === SECTION_IDS.length && sections[0]?.el
  );
}

function setFloatingNavSurface(surface: SurfacePolarity): void {
  if (surface === lastNavSurface) return;
  lastNavSurface = surface;
  ensureDomCache();
  if (domCache.nav && domCache.nav.getAttribute('data-surface') !== surface) {
    domCache.nav.setAttribute('data-surface', surface);
  }
  if (domCache.exitBar && domCache.exitBar.getAttribute('data-surface') !== surface) {
    domCache.exitBar.setAttribute('data-surface', surface);
  }
}

function setStageBackdrop(color: string): void {
  if (!color || color === lastBodyBg) return;
  lastBodyBg = color;
  if (document.body) {
    document.body.style.backgroundColor = color;
  }
}

function notifyDownstreamVisualizers(): void {
  window.syncHomeRoomVisibility?.();
  window.syncLifeAnimeVisibility?.();
  window.updateAnimeJourneyScroll?.();
  window.updateProjectsVfxVisibility?.();
}

export function getDocTop(el: HTMLElement | null): number {
  if (!el) return 0;
  let top = 0;
  let cur: HTMLElement | null = el;
  while (cur) {
    top += cur.offsetTop || 0;
    cur = cur.offsetParent as HTMLElement | null;
  }
  return top;
}

export function getSectionScrollTarget(
  targetId: ChapterId,
  el?: HTMLElement | null
): number {
  if (targetId === 'top') return 0;
  const targetEl = el ?? document.getElementById(targetId);
  if (!targetEl) return 0;
  if (targetId === 'sec-home') {
    const spacer = document.getElementById('hero-scroll-spacer');
    return spacer ? spacer.offsetHeight : getDocTop(targetEl);
  }
  if (targetId === 'sec-journey') {
    const docTop = getDocTop(targetEl);
    const maxBottom = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    return Math.max(docTop, maxBottom);
  }
  return getDocTop(targetEl);
}

function finSnapshot(targetId?: ChapterId): HistoryFinRecord {
  const id: ChapterId = targetId || standaloneSecId || currentActiveSecId || 'top';
  const y = Math.max(0, window.scrollY);
  return {
    id,
    solo: Boolean(standaloneSecId),
    offset: y - (standaloneSecId || id === 'top' ? 0 : getSectionScrollTarget(id)),
    height: window.innerHeight,
  };
}

function finSaveHistory(push: boolean, rec: HistoryFinRecord): void {
  const slug = SECTION_TO_HASH[rec.id];
  if (!slug) return;
  const hash = `#${slug}`;
  const state = { ...(history.state || {}), fin: rec };
  try {
    history[push ? 'pushState' : 'replaceState'](state, '', hash);
  } catch {
    // Restricted document context
  }
}

function syncUrlHash(targetId: ChapterId): void {
  if (finRestoring || window.studioProgress != null) return;
  if (initialHashTargetId && !userInteractedScroll && !standaloneSecId && targetId !== initialHashTargetId) {
    return;
  }
  const slug = SECTION_TO_HASH[targetId];
  if (!slug) return;
  const hash = `#${slug}`;
  if (hash !== location.hash || !history.state?.fin) {
    finSaveHistory(false, finSnapshot(targetId));
  }
}

function finCancelTransition(): void {
  if (finTransition) {
    try {
      finTransition.skipTransition();
    } catch {
      // Ignore already settled transition
    }
    finTransition = null;
  }
  ++finRevision;
}

function finUncover(nextId: ChapterId): void {
  if (window.__ATELIER__?.getState?.().activeModal) {
    window.__ATELIER__.closeModal(true);
  }
  if (window.__KIMETSU_V2_API__?.getState?.().creditsOpen) {
    window.__KIMETSU_V2_API__.closeCredits();
  }
  const modalClosers: Array<[string, keyof Window]> = [
    ['reader-modal', 'closeReaderModal'],
    ['info-modal', 'closeInfoModal'],
    ['shop-detail-modal', 'closeShopProjectDetail'],
    ['life-lightbox', 'closeLifeLightbox'],
    ['life-trip-modal', 'closeLifeTripShowcase'],
    ['life-detail-modal', 'closeLifeDetailModal'],
  ];
  for (const [id, fnName] of modalClosers) {
    if (document.getElementById(id)?.classList.contains('is-open')) {
      const fn = window[fnName];
      if (typeof fn === 'function') (fn as () => void)();
    }
  }
  if (nextId !== 'sec-life') {
    window.closeLifeDetailModal?.();
  }
}

function normalizeChapterId(raw: ChapterId | string): ChapterId | null {
  if ((CHAPTER_IDS as readonly string[]).includes(raw)) {
    return raw as ChapterId;
  }
  const slug = String(raw || '').replace(/^#/, '').trim().toLowerCase();
  return HASH_TO_SECTION[slug] ?? null;
}

export function jumpToSection(rawTarget: ChapterId | string, opts: JumpOptions = {}): void {
  const targetId = normalizeChapterId(rawTarget);
  if (!targetId) return;

  triggerChapterWarmup(targetId);

  const from: ChapterId = standaloneSecId || currentActiveSecId || 'top';
  const to = CHAPTER_IDS.indexOf(targetId);
  initialHashTargetId = null;
  finCancelTransition();
  const rev = finRevision;
  finUncover(targetId);

  const ctl = window.__OSCAR_DIRECTOR__;
  const spacerH = document.getElementById('hero-scroll-spacer')?.offsetHeight || 0;
  if (
    !opts.instant &&
    !standaloneSecId &&
    (targetId === 'top' || targetId === 'sec-home') &&
    (window.scrollY <= spacerH + 1 || ctl?.getState().dollyActive)
  ) {
    if (from !== targetId && !ctl?.getState().dollyActive && !finRestoring) {
      finSaveHistory(false, finSnapshot(from));
      finSaveHistory(true, { id: targetId, solo: false, offset: 0, height: window.innerHeight });
    }
    if (window.enterAtelier?.(targetId)) return;
  }

  ctl?.cancelDolly?.();
  if (!finRestoring && from !== targetId && history.state?.fin?.id !== targetId) {
    finSaveHistory(false, finSnapshot(from));
    finSaveHistory(true, {
      id: targetId,
      offset: 0,
      solo: Boolean(standaloneSecId) && to > 0,
      height: window.innerHeight,
    });
  }

  const commit = () => {
    if (rev !== finRevision) return;
    if (standaloneSecId) {
      if (to === 0) exitStandalonePage('top');
      else toggleStandalonePage(targetId as SectionId, true);
    } else {
      const y = to > 0 ? getSectionScrollTarget(targetId) : 0;
      suppressHashSyncUntil = 0;
      window.scrollTo({
        top: Math.max(0, Math.round(y + (opts.offset || 0))),
        behavior: 'instant',
      });
      if (to === 0) window.ensureHeroLoop?.();
      updateScrollChoreography();
    }
    window.OscarTransitions?.sync();
    if (!finRestoring) finSaveHistory(false, finSnapshot(targetId));
    if (
      !document.activeElement?.closest?.('#floating-nav') &&
      document.activeElement !== document.body
    ) {
      document.getElementById(`nav-${targetId}`)?.focus({ preventScroll: true });
    }
  };

  const docVT = document as DocumentWithVT;
  if (
    !opts.instant &&
    !opts.silent &&
    !finRestoring &&
    typeof docVT.startViewTransition === 'function' &&
    !prefersReducedMotion() &&
    from !== targetId &&
    !standaloneSecId &&
    window.FinEdition?.quality !== 'low'
  ) {
    const root = document.documentElement;
    root.dataset.finCut = String(to);
    root.dataset.finDir = CHAPTER_IDS.indexOf(from) < to ? 'next' : 'prev';
    try {
      const vt = docVT.startViewTransition(commit);
      finTransition = vt;
      vt.ready.catch(() => {});
      vt.finished
        .finally(() => {
          if (finTransition === vt) {
            finTransition = null;
            delete root.dataset.finCut;
            delete root.dataset.finDir;
          }
        })
        .catch(() => {});
      return;
    } catch {
      delete root.dataset.finCut;
      delete root.dataset.finDir;
    }
  }
  commit();
}

function finRestore(rec: HistoryFinRecord): void {
  initialHashTargetId = null;
  finCancelTransition();
  window.__OSCAR_DIRECTOR__?.cancelDolly?.();
  finUncover(rec.id);
  finRestoring = true;
  suppressHashSyncUntil = 0;

  const id = rec.id;
  const restore = () => {
    if (rec.solo && id !== 'top') {
      toggleStandalonePage(id as SectionId, true);
      window.scrollTo({ top: Math.max(0, rec.offset || 0), behavior: 'instant' });
    } else {
      jumpToSection(id, { instant: true, silent: true, offset: rec.offset || 0 });
    }
    finRestoring = false;
    window.OscarTransitions?.sync();
  };

  if (standaloneSecId && !rec.solo) {
    exitStandalonePage(id);
    requestAnimationFrame(restore);
  } else {
    restore();
  }
}

export function syncNavLangIndicator(explicitLang?: SiteLang): void {
  const btn = document.getElementById('btn-global-lang');
  if (!btn) return;
  const htmlLang = document.documentElement.getAttribute('data-lang') || document.documentElement.lang || '';
  const lang: SiteLang =
    explicitLang === 'en' || explicitLang === 'zh'
      ? explicitLang
      : window.siteLang === 'en' || /^en/i.test(htmlLang)
        ? 'en'
        : 'zh';

  isMutatingHeaderControl = true;
  try {
    if (!btn.querySelector('.lang-zh') || !btn.querySelector('.lang-en')) {
      btn.innerHTML =
        '<span class="lang-opt lang-zh">中</span>' +
        '<span class="lang-sep" aria-hidden="true">/</span>' +
        '<span class="lang-opt lang-en">EN</span>';
    }
    if (btn.getAttribute('data-lang-mode') !== lang) {
      btn.setAttribute('data-lang-mode', lang);
    }
  } finally {
    isMutatingHeaderControl = false;
  }
}

export function syncNavPaletteTooltip(_labelText?: string): void {
  // Particle tint toolbar control removed
}

function attachEditorialControlGuards(): void {
  if (typeof MutationObserver !== 'function') return;

  const htmlObs = new MutationObserver(() => syncNavLangIndicator());
  htmlObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-lang', 'lang'] });

  const langBtn = document.getElementById('btn-global-lang');
  if (langBtn) {
    const langBtnObs = new MutationObserver(() => {
      if (isMutatingHeaderControl) return;
      if (!langBtn.querySelector('.lang-zh')) syncNavLangIndicator();
    });
    langBtnObs.observe(langBtn, { childList: true });
  }
}

function updateNavTelemetry(code: string, name: string, activeSecId: SectionId | null): void {
  ensureDomCache();
  const modeText = standaloneSecId ? 'SOLO' : '3D';

  if (code !== lastNavCode) {
    lastNavCode = code;
    if (domCache.codeEl && domCache.codeEl.textContent !== code) domCache.codeEl.textContent = code;
  }
  if (name !== lastNavName) {
    lastNavName = name;
    if (domCache.nameEl && domCache.nameEl.textContent !== name) domCache.nameEl.textContent = name;
  }
  if (modeText !== lastNavMode) {
    lastNavMode = modeText;
    if (domCache.modeEl && domCache.modeEl.textContent !== modeText) domCache.modeEl.textContent = modeText;
  }

  currentActiveSecId = activeSecId;
  if (activeSecId !== lastNavActiveId) {
    lastNavActiveId = activeSecId;
    for (const id of SECTION_IDS) {
      const btn = domCache.navBtns[id] || document.getElementById(`nav-${id}`);
      if (!btn) continue;
      const isActive = id === activeSecId;
      btn.classList.toggle('active', isActive);
      if (isActive) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    }
  }
}

function clearSectionDeckStyles(rec: SectionRecord): void {
  const { shell, seam, jFrame } = rec;
  if (shell) {
    if (rec.lastShellTransform !== '') {
      shell.style.transform = '';
      rec.lastShellTransform = '';
    }
    if (rec.lastShellOrigin !== '') {
      shell.style.transformOrigin = '';
      rec.lastShellOrigin = '';
    }
    if (rec.lastShellOpacity !== '') {
      shell.style.opacity = '';
      rec.lastShellOpacity = '';
    }
    if (rec.lastShellWillChange !== 'auto') {
      shell.style.willChange = 'auto';
      rec.lastShellWillChange = 'auto';
    }
  }
  if (seam && rec.lastSeamOpacity !== '0') {
    seam.style.opacity = '0';
    rec.lastSeamOpacity = '0';
  }
  if (jFrame) {
    if (rec.lastJFrameTransform !== '') {
      jFrame.style.transform = '';
      rec.lastJFrameTransform = '';
    }
    if (rec.lastJFrameWillChange !== 'auto') {
      jFrame.style.willChange = 'auto';
      rec.lastJFrameWillChange = 'auto';
    }
  }
}

function resetAllDeckStyles(): void {
  ensureDomCache();
  if (!decksDirty) return;
  for (const rec of domCache.sections) {
    clearSectionDeckStyles(rec);
  }
  decksDirty = false;
}

function playStandaloneEntrance(secEl: HTMLElement): void {
  const target =
    secEl.id === 'sec-journey'
      ? secEl.querySelector<HTMLElement>('.journey-3d-frame')
      : secEl.querySelector<HTMLElement>('.story-shell');
  if (!target) return;

  target.classList.remove('standalone-entering');
  void target.offsetWidth;
  target.classList.add('standalone-entering');

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    target.classList.remove('standalone-entering');
    target.removeEventListener('animationend', cleanup);
  };
  target.addEventListener('animationend', cleanup, { once: true });
  setTimeout(cleanup, 380);
}

function updateStandaloneExitBar(secId: SectionId): void {
  const idx = SECTION_IDS.indexOf(secId);
  const secEl = document.getElementById(secId);
  const meta = SECTION_META[secId];
  const labelName = (secEl && secEl.dataset.name) || meta.name;
  const ind = document.getElementById('standalone-page-indicator');
  if (ind) {
    const num = String(idx + 1).padStart(2, '0');
    const tot = String(SECTION_IDS.length).padStart(2, '0');
    ind.textContent = `${num} / ${tot} · ${labelName}`;
  }
}

export function toggleStandalonePage(secId: SectionId, forceKeepOpen?: boolean): void {
  if (!SECTION_IDS.includes(secId)) return;

  if (standaloneSecId === secId && !forceKeepOpen) {
    exitStandalonePage();
    return;
  }

  const secEl = document.getElementById(secId);
  if (!secEl) return;

  triggerChapterWarmup(secId);
  window.__OSCAR_DIRECTOR__?.cancelDolly?.();
  const alreadySame = standaloneSecId === secId;
  standaloneSecId = secId;

  document.body.classList.add('standalone-mode');
  document.body.classList.toggle('solo-journey', secId === 'sec-journey');

  window.scrollWarpTarget = 1.12;
  ensureDomCache();
  const storyMain = domCache.storyMain || document.getElementById('story-main');
  if (storyMain) {
    storyMain.style.transform = '';
    storyMain.style.opacity = '1';
    storyMain.style.transformOrigin = '';
    lastStoryTransform = '';
    lastStoryOrigin = '';
    lastStoryOpacity = '1';
    lastStoryTy = 0;
    lastStoryScale = 1;
  }

  decksDirty = true;
  resetAllDeckStyles();

  for (const id of SECTION_IDS) {
    document.getElementById(id)?.classList.toggle('standalone-active', id === secId);
  }

  const meta = SECTION_META[secId];
  const code = secEl.dataset.code || meta.code;
  const name = secEl.dataset.name || meta.name;
  const surface = getSectionSurface(secEl);

  setFloatingNavSurface(surface);
  setStageBackdrop(surface === 'dark' ? BACKDROP_JOURNEY : BACKDROP_SUNLIT);
  updateNavTelemetry(code, name, secId);
  updateStandaloneExitBar(secId);
  syncUrlHash(secId);
  window.OscarTransitions?.sync();
  window.scrollTo({ top: 0, behavior: 'instant' });

  if (!alreadySame) playStandaloneEntrance(secEl);

  notifyDownstreamVisualizers();
  requestAnimationFrame(() => notifyDownstreamVisualizers());
}

export function exitStandalonePage(returnTargetId?: ChapterId): void {
  const targetId: ChapterId = returnTargetId || standaloneSecId || 'sec-home';
  standaloneSecId = null;

  document.body.classList.remove('standalone-mode', 'solo-journey');
  for (const id of SECTION_IDS) {
    document.getElementById(id)?.classList.remove('standalone-active');
  }
  resetAllDeckStyles();

  requestAnimationFrame(() => {
    if (targetId === 'top') {
      syncUrlHash('top');
      window.scrollWarpTarget = 0;
      window.scrollTo({ top: 0, behavior: 'instant' });
      updateScrollChoreography();
      window.ensureHeroLoop?.();
    } else {
      const el = document.getElementById(targetId);
      const destY = getSectionScrollTarget(targetId, el);
      syncUrlHash(targetId);
      window.scrollTo({ top: Math.max(0, Math.round(destY)), behavior: 'instant' });
      updateScrollChoreography();
    }
    notifyDownstreamVisualizers();
  });
}

export function stepStandalonePage(delta: number): void {
  const baseId: SectionId = standaloneSecId || currentActiveSecId || SECTION_IDS[0];
  const curIdx = Math.max(0, SECTION_IDS.indexOf(baseId));
  const nextIdx = (curIdx + delta + SECTION_IDS.length) % SECTION_IDS.length;
  toggleStandalonePage(SECTION_IDS[nextIdx], true);
}

export function toggleCurrentStandalone(): void {
  if (standaloneSecId) {
    exitStandalonePage();
    return;
  }
  const target: SectionId =
    currentActiveSecId && SECTION_IDS.includes(currentActiveSecId)
      ? currentActiveSecId
      : 'sec-home';
  toggleStandalonePage(target, true);
}

export function stepNextSection(): void {
  if (standaloneSecId) {
    stepStandalonePage(1);
    return;
  }
  const spacer = document.getElementById('hero-scroll-spacer');
  const y = window.scrollY;
  if (spacer && y < spacer.offsetHeight - 40) {
    jumpToSection('sec-home');
    return;
  }
  for (let i = 1; i < SECTION_IDS.length; i++) {
    const id = SECTION_IDS[i];
    const el = document.getElementById(id);
    if (el && getDocTop(el) > y + 36) {
      jumpToSection(id);
      return;
    }
  }
  jumpToSection('top');
}

export function updateScrollChoreography(): void {
  ensureDomCache();

  if (standaloneSecId) {
    const activeRec = domCache.sectionMap[standaloneSecId];
    const activeEl = activeRec ? activeRec.el : document.getElementById(standaloneSecId);
    if (activeEl) {
      const surface = activeRec ? activeRec.surface : getSectionSurface(activeEl);
      setFloatingNavSurface(surface);
      setStageBackdrop(surface === 'dark' ? BACKDROP_JOURNEY : BACKDROP_SUNLIT);
    }
    notifyDownstreamVisualizers();
    return;
  }

  // PHASE 1: Pure Read
  const y = window.scrollY;
  const vh = Math.max(1, window.innerHeight);
  const reduced = prefersReducedMotion();
  const spacer = domCache.spacer;
  const storyMain = domCache.storyMain;
  const S = Math.max(1, spacer ? spacer.offsetHeight : vh * 0.74);
  const pHero = window.studioProgress ?? clamp01(y / S);

  let nextStoryTy = 0;
  let nextStoryScale = 1;
  let nextStoryTransform = '';
  let nextStoryOrigin = '';
  let nextStoryOpacity = '1';

  if (y < S || window.studioProgress != null) {
    const ease = clamp01((pHero - 0.04) / 0.48);
    const sm = smoothstep(ease);
    if (reduced) {
      nextStoryOpacity = Math.min(1, 0.12 + sm * 0.88).toFixed(3);
    } else {
      nextStoryTy = -(S - y);
      nextStoryScale = 1;
      nextStoryTransform = `translate3d(0, ${nextStoryTy.toFixed(1)}px, 0) scale(${nextStoryScale.toFixed(4)})`;
      nextStoryOrigin = 'center top';
      nextStoryOpacity = Math.sqrt(sm).toFixed(3);
    }
  }

  const sections = domCache.sections;
  const secCount = sections.length;
  const prevStoryTy = lastStoryTy;
  const prevStoryScale = lastStoryScale;
  const needTransformAdjust =
    Boolean(storyMain) &&
    (prevStoryTy !== 0 || prevStoryScale !== 1 || nextStoryTy !== 0 || nextStoryScale !== 1);
  const storyMainTop = needTransformAdjust && storyMain ? storyMain.getBoundingClientRect().top : 0;
  const originM = needTransformAdjust ? storyMainTop - prevStoryTy : 0;

  const rectTops = new Array<number>(secCount);
  const rectBottoms = new Array<number>(secCount);
  for (let i = 0; i < secCount; i++) {
    const el = sections[i].el;
    if (!el) {
      rectTops[i] = 99999;
      rectBottoms[i] = 99999;
      continue;
    }
    const r = el.getBoundingClientRect();
    if (needTransformAdjust) {
      rectTops[i] = originM + nextStoryTy + ((r.top - storyMainTop) / prevStoryScale) * nextStoryScale;
      rectBottoms[i] = originM + nextStoryTy + ((r.bottom - storyMainTop) / prevStoryScale) * nextStoryScale;
    } else {
      rectTops[i] = r.top;
      rectBottoms[i] = r.bottom;
    }
  }

  // PHASE 2: Pure Write
  window.scrollWarpTarget = window.studioProgress ?? Math.max(0, Math.min(1.12, y / S));

  const veil = domCache.veil;
  if (veil) {
    const nextVeilOp = (1 - clamp01((pHero - 0.02) / 0.36)).toFixed(3);
    if (nextVeilOp !== lastVeilOpacity) {
      lastVeilOpacity = nextVeilOp;
      veil.style.opacity = nextVeilOp;
    }
  }

  if (storyMain) {
    if (nextStoryTransform !== lastStoryTransform) {
      lastStoryTransform = nextStoryTransform;
      storyMain.style.transform = nextStoryTransform;
    }
    if (nextStoryOrigin !== lastStoryOrigin) {
      lastStoryOrigin = nextStoryOrigin;
      storyMain.style.transformOrigin = nextStoryOrigin;
    }
    if (nextStoryOpacity !== lastStoryOpacity) {
      lastStoryOpacity = nextStoryOpacity;
      storyMain.style.opacity = nextStoryOpacity;
    }
    lastStoryTy = nextStoryTy;
    lastStoryScale = nextStoryScale;
  }

  const overlay = domCache.overlay;
  if (overlay) {
    const nextPassed = pHero >= 0.96;
    if (nextPassed !== lastOverlayPassed) {
      lastOverlayPassed = nextPassed;
      overlay.classList.toggle('passed', nextPassed);
    }
    const nextPtr = pHero > 0.9 ? 'none' : 'auto';
    if (nextPtr !== lastOverlayPointer) {
      lastOverlayPointer = nextPtr;
      overlay.style.pointerEvents = nextPtr;
    }
  }

  const botHud = domCache.botHud;
  if (botHud) {
    const nextHudOp = Math.max(0, 1 - pHero * 3.5).toFixed(2);
    if (nextHudOp !== lastBotHudOpacity) {
      lastBotHudOpacity = nextHudOp;
      botHud.style.opacity = nextHudOp;
    }
  }

  const pctEl = domCache.pctEl;
  if (pctEl) {
    const nextPct = `${String(Math.round(pHero * 100)).padStart(2, '0')}%`;
    if (nextPct !== lastPctText) {
      lastPctText = nextPct;
      pctEl.textContent = nextPct;
    }
  }

  if (pHero < 0.99) {
    window.ensureHeroLoop?.();
  }

  let activeCode = '000';
  let activeName = 'BOOT';
  let activeSecId: SectionId | null = null;
  let navSurface: SurfacePolarity = 'dark';
  let journeyEnterP = 0;

  const journeyIdx = secCount - 1;
  if (journeyIdx >= 0 && sections[journeyIdx]?.el) {
    journeyEnterP = clamp01((vh - rectTops[journeyIdx]) / (vh * 0.82));
  }

  if (pHero >= 0.55 && secCount > 0) {
    const homeRec = sections[0];
    activeCode = homeRec.code;
    activeName = homeRec.name;
    activeSecId = homeRec.id;
    navSurface = homeRec.surface;

    for (let i = 0; i < secCount; i++) {
      const rec = sections[i];
      if (!rec.el) continue;
      const rTop = rectTops[i];
      const rBot = rectBottoms[i];
      if (rTop <= vh * 0.42) {
        activeCode = rec.code;
        activeName = rec.name;
        activeSecId = rec.id;
      }
      if (rTop <= 46 && rBot > 46) {
        navSurface = rec.surface;
      }
    }
  }

  setFloatingNavSurface(navSurface);
  updateNavTelemetry(activeCode, activeName, activeSecId);

  if (pHero < 0.3) {
    setStageBackdrop(BACKDROP_BOOT);
  } else if (activeSecId === 'sec-journey' || journeyEnterP >= 0.3) {
    setStageBackdrop(BACKDROP_JOURNEY);
  } else {
    setStageBackdrop(BACKDROP_SUNLIT);
  }

  if (performance.now() > suppressHashSyncUntil) {
    syncUrlHash(activeSecId || 'top');
  }

  if (y < S * 0.85) {
    resetAllDeckStyles();
    const homeRec = sections[0];
    if (homeRec?.shell && homeRec.lastShellOpacity !== '1') {
      homeRec.shell.style.opacity = '1';
      homeRec.lastShellOpacity = '1';
    }
    notifyDownstreamVisualizers();
    return;
  }

  for (let idx = 0; idx < secCount; idx++) {
    const rec = sections[idx];
    if (!rec.el) continue;
    const rTop = rectTops[idx];
    const rBot = rectBottoms[idx];
    if (rBot <= 0 || rTop >= vh) {
      clearSectionDeckStyles(rec);
      continue;
    }

    const enterP = idx === 0 ? 1 : clamp01((vh - rTop) / (vh * 0.82));

    if (rec.seam) {
      const seamPeak = enterP > 0.02 && enterP < 0.96 ? Math.sin((enterP / 0.96) * Math.PI) : 0;
      const nextSeamOp = seamPeak.toFixed(3);
      if (nextSeamOp !== rec.lastSeamOpacity) {
        rec.lastSeamOpacity = nextSeamOp;
        rec.seam.style.opacity = nextSeamOp;
        if (seamPeak > 0) decksDirty = true;
      }
    }

    if (rec.id === 'sec-journey') {
      const jFrame = rec.jFrame;
      if (jFrame) {
        if (!reduced && enterP < 0.96 && rTop > 24) {
          const frameP = clamp01(enterP / 0.96);
          const frameEase = 1 - Math.pow(1 - frameP, 3);
          const inv = 1 - frameEase;
          const sc = 0.968 + frameEase * 0.032;
          const ty = inv * 24;
          const nextTf = `translate3d(0, ${ty.toFixed(1)}px, 0) scale(${sc.toFixed(4)})`;
          if (rec.lastJFrameWillChange !== 'transform') {
            rec.lastJFrameWillChange = 'transform';
            jFrame.style.willChange = 'transform';
          }
          if (nextTf !== rec.lastJFrameTransform) {
            rec.lastJFrameTransform = nextTf;
            jFrame.style.transform = nextTf;
          }
          decksDirty = true;
        } else {
          if (rec.lastJFrameTransform !== '') {
            rec.lastJFrameTransform = '';
            jFrame.style.transform = '';
          }
          if (rec.lastJFrameWillChange !== 'auto') {
            rec.lastJFrameWillChange = 'auto';
            jFrame.style.willChange = 'auto';
          }
        }
      }
      continue;
    }

    const shell = rec.shell;
    if (!shell) continue;

    if (reduced) {
      clearSectionDeckStyles(rec);
      continue;
    }

    const rawLeave = idx < secCount - 1 ? clamp01((vh * 0.96 - rBot) / (vh * 0.86)) : 0;
    const lp = smoothstep(rawLeave);

    if (lp > 0.004) {
      const scaleVal = 1 - lp * 0.012;
      const rotX = lp * 0.68;
      const ty = lp * 16;
      const nextTf = `perspective(1400px) translate3d(0, ${ty.toFixed(1)}px, 0) scale(${scaleVal.toFixed(4)}) rotateX(${rotX.toFixed(2)}deg)`;
      const nextOp = (1 - lp * 0.14).toFixed(3);

      if (rec.lastShellWillChange !== 'transform') {
        rec.lastShellWillChange = 'transform';
        shell.style.willChange = 'transform';
      }
      if (rec.lastShellOrigin !== 'center bottom') {
        rec.lastShellOrigin = 'center bottom';
        shell.style.transformOrigin = 'center bottom';
      }
      if (nextTf !== rec.lastShellTransform) {
        rec.lastShellTransform = nextTf;
        shell.style.transform = nextTf;
      }
      if (nextOp !== rec.lastShellOpacity) {
        rec.lastShellOpacity = nextOp;
        shell.style.opacity = nextOp;
      }
      decksDirty = true;
    } else if (enterP < 0.96) {
      const inP = clamp01(enterP / 0.96);
      const inEase = 1 - Math.pow(1 - inP, 3);
      const ty = (1 - inEase) * 20;
      const nextTf = `translate3d(0, ${ty.toFixed(1)}px, 0)`;

      if (rec.lastShellWillChange !== 'transform') {
        rec.lastShellWillChange = 'transform';
        shell.style.willChange = 'transform';
      }
      if (rec.lastShellOrigin !== 'center top') {
        rec.lastShellOrigin = 'center top';
        shell.style.transformOrigin = 'center top';
      }
      if (nextTf !== rec.lastShellTransform) {
        rec.lastShellTransform = nextTf;
        shell.style.transform = nextTf;
      }
      if (rec.lastShellOpacity !== '1') {
        rec.lastShellOpacity = '1';
        shell.style.opacity = '1';
      }
      decksDirty = true;
    } else {
      if (rec.lastShellTransform !== '') {
        rec.lastShellTransform = '';
        shell.style.transform = '';
      }
      if (rec.lastShellOrigin !== '') {
        rec.lastShellOrigin = '';
        shell.style.transformOrigin = '';
      }
      if (rec.lastShellWillChange !== 'auto') {
        rec.lastShellWillChange = 'auto';
        shell.style.willChange = 'auto';
      }
      if (rec.lastShellOpacity !== '1') {
        rec.lastShellOpacity = '1';
        shell.style.opacity = '1';
      }
    }
  }

  notifyDownstreamVisualizers();
}

function scheduleScrollUpdate(): void {
  if (scrollRafPending) return;
  scrollRafPending = true;
  requestAnimationFrame(() => {
    scrollRafPending = false;
    updateScrollChoreography();
  });
}

export function realignInitialHash(): void {
  if (!initialHashTargetId || userInteractedScroll || standaloneSecId) return;
  const el = document.getElementById(initialHashTargetId);
  if (!el) return;
  const destY = Math.max(0, Math.round(getSectionScrollTarget(initialHashTargetId, el)));
  if (Math.abs(window.scrollY - destY) > 2) {
    suppressHashSyncUntil = performance.now() + 1200;
    window.scrollWarpTarget = 1.12;
    window.scrollTo({ top: destY, behavior: 'instant' });
    updateScrollChoreography();
    window.OscarTransitions?.sync();
    notifyDownstreamVisualizers();
  }
}

export function applyHashRoute(isInitialBoot = false): void {
  const raw = (window.location.hash || '').replace(/^#/, '').trim().toLowerCase();
  const targetId = raw ? HASH_TO_SECTION[raw] : undefined;
  if (!targetId) {
    if (isInitialBoot) updateScrollChoreography();
    return;
  }

  triggerChapterWarmup(targetId);

  if (isInitialBoot) {
    suppressHashSyncUntil = performance.now() + 1400;
    initialHashTargetId = targetId !== 'top' ? targetId : null;
  }

  const params = new URLSearchParams(window.location.search);
  const wantsStandalone = params.get('standalone') === '1' || params.get('mode') === 'solo';
  if (wantsStandalone && targetId !== 'top') {
    toggleStandalonePage(targetId as SectionId, true);
    return;
  }

  if (targetId === 'top' && isInitialBoot) {
    window.scrollTo({ top: 0, behavior: 'instant' });
    updateScrollChoreography();
    return;
  }
  if (targetId === 'top') {
    if (standaloneSecId) exitStandalonePage('top');
    else jumpToSection('top', { instant: isInitialBoot });
    return;
  }

  if (standaloneSecId) {
    toggleStandalonePage(targetId as SectionId, true);
    return;
  }

  const performJump = () => {
    if (isInitialBoot && initialHashTargetId !== targetId) return;
    const el = document.getElementById(targetId);
    if (!el) return;
    suppressHashSyncUntil = performance.now() + 900;
    const destY = getSectionScrollTarget(targetId, el);
    window.scrollWarpTarget = 1.12;
    window.scrollTo({
      top: Math.max(0, Math.round(destY)),
      behavior: isInitialBoot ? 'instant' : 'smooth',
    });
    updateScrollChoreography();
    notifyDownstreamVisualizers();
  };

  if (isInitialBoot) {
    performJump();
    requestAnimationFrame(() => realignInitialHash());
    requestAnimationFrame(() => requestAnimationFrame(performJump));
    setTimeout(() => realignInitialHash(), 180);
    setTimeout(() => realignInitialHash(), 420);
    setTimeout(() => realignInitialHash(), 900);
    document.fonts?.ready?.then(() => realignInitialHash());
  } else {
    performJump();
  }
}

export function isStandaloneMode(): boolean {
  return standaloneSecId !== null;
}

export function getStandaloneSection(): SectionId | null {
  return standaloneSecId;
}

export function initCinemaRoutes(): void {
  if (booted || typeof window === 'undefined') return;
  booted = true;

  if (typeof window.scrollWarpTarget !== 'number') {
    window.scrollWarpTarget = 0;
  }

  const initSlug = (location.hash || '').replace(/^#/, '').trim().toLowerCase();
  const initTarget = HASH_TO_SECTION[initSlug] ?? null;
  if (initTarget && initTarget !== 'top') {
    initialHashTargetId = initTarget;
    suppressHashSyncUntil = performance.now() + 2600;
    triggerChapterWarmup(initTarget);
  }

  window.__finPendingInitialHash = () =>
    initialHashTargetId && !userInteractedScroll && !standaloneSecId ? initialHashTargetId : null;

  try {
    history.scrollRestoration = 'manual';
  } catch {
    // Ignore restricted history API
  }

  // Export compatibility globals
  window.SECTION_IDS = SECTION_IDS;
  window.getDocTop = getDocTop;
  window.getSectionScrollTarget = getSectionScrollTarget;
  window.jumpToSection = jumpToSection;
  window.stepNextSection = stepNextSection;
  window.updateScrollChoreography = updateScrollChoreography;
  window.syncStudioScroll = updateScrollChoreography;
  window.toggleStandalonePage = toggleStandalonePage;
  window.exitStandalonePage = exitStandalonePage;
  window.stepStandalonePage = stepStandalonePage;
  window.toggleCurrentStandalone = toggleCurrentStandalone;
  window.applyHashRoute = applyHashRoute;
  window.realignInitialHash = realignInitialHash;
  window.isStandaloneMode = isStandaloneMode;
  window.getStandaloneSection = getStandaloneSection;
  window.syncNavLangIndicator = syncNavLangIndicator;
  window.syncNavPaletteTooltip = syncNavPaletteTooltip;

  // Bind delegated navigation & standalone bar controls
  document.addEventListener('click', (ev) => {
    const target = ev.target as HTMLElement | null;
    if (!target) return;
    const jumpEl = target.closest<HTMLElement>('[data-jump-target]');
    if (jumpEl?.dataset.jumpTarget) {
      jumpToSection(jumpEl.dataset.jumpTarget);
      return;
    }
    if (target.closest('#btn-exit-standalone')) {
      exitStandalonePage();
      return;
    }
    if (target.closest('#btn-standalone-prev')) {
      stepStandalonePage(-1);
      return;
    }
    if (target.closest('#btn-standalone-next')) {
      stepStandalonePage(1);
    }
  });

  window.addEventListener('popstate', (e) => {
    const slug = location.hash.slice(1).toLowerCase();
    const id: ChapterId | null = HASH_TO_SECTION[slug] || (!slug ? 'top' : null);
    if (!id) return;
    finPriorHash = location.href;
    const saved = (e.state as { fin?: HistoryFinRecord } | null)?.fin;
    finRestore(saved?.id === id ? saved : { id, solo: false, offset: 0, height: window.innerHeight });
  });

  window.addEventListener('hashchange', () => {
    const skip = finPriorHash === location.href;
    finPriorHash = '';
    if (skip) return;
    const id = HASH_TO_SECTION[location.hash.slice(1).toLowerCase()];
    if (id) {
      finRestore({ id, solo: Boolean(standaloneSecId), offset: 0, height: window.innerHeight });
    }
  });

  for (const evName of ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const) {
    window.addEventListener(
      evName,
      () => {
        if (finTransition) {
          finCancelTransition();
          delete document.documentElement.dataset.finCut;
          delete document.documentElement.dataset.finDir;
        }
        userInteractedScroll = true;
        initialHashTargetId = null;
        suppressHashSyncUntil = 0;
      },
      { passive: true, capture: true }
    );
  }

  window.addEventListener('pagehide', () => {
    if (!finRestoring) finSaveHistory(false, finSnapshot());
  });

  const hasBlockingModalOpen = () =>
    document.body.classList.contains('reader-open') ||
    document.body.classList.contains('room-modal-open') ||
    Boolean(document.querySelector(STANDALONE_BLOCKING_MODAL_SELECTOR));

  let modalOpenAtEscapeCapture = false;
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') modalOpenAtEscapeCapture = hasBlockingModalOpen();
    },
    true
  );

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && standaloneSecId) {
      const blocked = modalOpenAtEscapeCapture || e.defaultPrevented || hasBlockingModalOpen();
      modalOpenAtEscapeCapture = false;
      if (!blocked) exitStandalonePage();
    }
  });

  window.addEventListener('scroll', scheduleScrollUpdate, { passive: true });
  window.addEventListener('resize', scheduleScrollUpdate, { passive: true });

  window.addEventListener(
    'load',
    () => {
      realignInitialHash();
      requestAnimationFrame(() => realignInitialHash());
      setTimeout(() => {
        realignInitialHash();
        if (initialHashTargetId && !userInteractedScroll) {
          const el = document.getElementById(initialHashTargetId);
          const destY = el ? Math.max(0, Math.round(getSectionScrollTarget(initialHashTargetId, el))) : 0;
          if (Math.abs(window.scrollY - destY) <= 4) initialHashTargetId = null;
        }
      }, 900);
    },
    { once: true }
  );

  ensureDomCache();
  attachEditorialControlGuards();
  syncNavLangIndicator();

  const saved = (history.state as { fin?: HistoryFinRecord } | null)?.fin;
  const hashSlug = (location.hash || '').replace(/^#/, '').trim().toLowerCase();
  const navEntry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  if (saved && saved.id === HASH_TO_SECTION[hashSlug] && navEntry?.type !== 'navigate') {
    finRestore(saved);
  } else {
    applyHashRoute(true);
  }
}
