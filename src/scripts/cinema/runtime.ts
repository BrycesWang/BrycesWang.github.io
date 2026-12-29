/**
 * Hardware quality tiering (`window.FinEdition`), cached reduced-motion state,
 * and shared global TypeScript interface declarations for Phase 0 & Phase 1.
 */

import type { ChapterId, SectionId, SiteLang } from '../../data/site';

export type QualityTier = 'low' | 'medium' | 'high';

export interface FinEditionAPI {
  readonly quality: QualityTier;
  readonly fps: number;
  pixelRatio(): number;
  readonly muted: boolean;
  readonly section: ChapterId | null;
  navigate(to: ChapterId | string | number, opts?: JumpOptions): void;
}

export interface JumpOptions {
  instant?: boolean;
  silent?: boolean;
  offset?: number;
}

export interface DirectorState {
  activeAct: number;
  activeId: ChapterId;
  masterMuted: boolean;
  covered: boolean;
  reducedMotion: boolean;
  dollyActive: boolean;
  filmAnimations: number;
}

export interface OscarDirectorAPI {
  navigateTo(targetId: ChapterId | string | number, opts?: JumpOptions): void;
  cancelDolly(): void;
  enterBootFromAtelier(): boolean;
  enterAtelierFromBoot(): boolean;
  exitJourneyToFootprints(): void;
  playTransition(from: ChapterId | string | number, to: ChapterId | string | number): void;
  setMasterSoundMuted(muted: boolean): void;
  toggleMasterSound(): void;
  isMasterMuted(): boolean;
  syncNavPolarity(): void;
  syncModalState(): void;
  syncLanguage(): void;
  getState(): DirectorState;
}

export interface AtelierBridgeAPI {
  getState(): { bootProgress: number; activeModal: string | null };
  setBootProgress(p: number): void;
  setChapterActive(active: boolean): void;
  setSoundMuted(muted: boolean): void;
  setLanguage(lang: SiteLang): void;
  pauseAudioOnLeave?(): void;
  restoreAudioOnEnter?(): void;
  closeModal(immediate?: boolean): void;
  openHotspot?(id: string): void;
}

export interface Projects3DBridgeAPI {
  setChapterActive(active: boolean): void;
  stats?(): { rafRunning: boolean; [k: string]: unknown };
}

export interface KimetsuV2BridgeAPI {
  setChapterActive(active: boolean): void;
  getState(): { creditsOpen: boolean; [k: string]: unknown };
  closeCredits(): void;
  setLanguage?(lang: SiteLang): void;
}

declare global {
  interface Window {
    FinEdition?: FinEditionAPI;
    __OSCAR_DIRECTOR__?: OscarDirectorAPI;
    OscarTransitions?: {
      sync(): void;
      play(from: ChapterId | string | number, to: ChapterId | string | number): void;
      state(): DirectorState;
    };
    __ATELIER__?: AtelierBridgeAPI;
    __PROJECTS_3D__?: Projects3DBridgeAPI;
    __KIMETSU_V2_API__?: KimetsuV2BridgeAPI;

    siteLang?: SiteLang;
    setSiteLang?(lang: SiteLang): void;
    toggleSiteLang?(): void;
    scrollWarpTarget?: number;
    studioProgress?: number | null;
    __finPendingInitialHash?(): ChapterId | null;

    SECTION_IDS?: readonly SectionId[];
    getDocTop?(el: HTMLElement | null): number;
    getSectionScrollTarget?(targetId: ChapterId, el?: HTMLElement | null): number;
    jumpToSection?(targetId: ChapterId | string, opts?: JumpOptions): void;
    stepNextSection?(): void;
    updateScrollChoreography?(): void;
    syncStudioScroll?(): void;
    toggleStandalonePage?(secId: SectionId, forceKeepOpen?: boolean): void;
    exitStandalonePage?(returnTargetId?: ChapterId): void;
    stepStandalonePage?(delta: number): void;
    toggleCurrentStandalone?(): void;
    applyHashRoute?(isInitialBoot?: boolean): void;
    realignInitialHash?(): void;
    isStandaloneMode?(): boolean;
    getStandaloneSection?(): SectionId | null;
    syncNavLangIndicator?(explicitLang?: SiteLang): void;
    syncNavPaletteTooltip?(labelText?: string): void;

    enterAtelier?(targetId: ChapterId | string): boolean;
    ensureHeroLoop?(): void;
    initHeroParticleOpening?(): void;
    finOpeningMode?(on: boolean): void;
    cycleTextPalette?(): void;
    syncPaletteButtonLabel?(): void;

    // Downstream chapter hooks registered by Phase 1 tracks
    openArticle?(articleId?: string): void;
    closeReaderModal?(): void;
    closeInfoModal?(): void;
    closeShopProjectDetail?(): void;
    closeLifeLightbox?(): void;
    closeLifeTripShowcase?(): void;
    closeLifeDetailModal?(): void;
    setHomeRoomLang?(lang: SiteLang): void;
    setProjectsLang?(lang: SiteLang): void;
    setLifeMapLang?(lang: SiteLang): void;
    setJourneyLang?(lang: SiteLang): void;
    syncHomeRoomVisibility?(): void;
    syncLifeAnimeVisibility?(): void;
    updateAnimeJourneyScroll?(): void;
    updateProjectsVfxVisibility?(): void;
    HomeRoomAudio?: { playPageFlip?(): void };
    ATELIER_ASSETS?: Record<string, unknown>;
    THREE?: unknown;
  }
}

interface NavigatorWithMemory extends Navigator {
  deviceMemory?: number;
}

let cachedReducedMotion = false;
let rmQuery: MediaQueryList | null = null;
const rmListeners = new Set<(reduced: boolean) => void>();

function ensureReducedMotionQuery(): MediaQueryList | null {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return null;
  }
  if (!rmQuery) {
    rmQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    cachedReducedMotion = rmQuery.matches;
    const onChange = (ev: MediaQueryListEvent) => {
      cachedReducedMotion = Boolean(ev.matches);
      rmListeners.forEach((cb) => cb(cachedReducedMotion));
    };
    if (typeof rmQuery.addEventListener === 'function') {
      rmQuery.addEventListener('change', onChange);
    }
  }
  return rmQuery;
}

export function prefersReducedMotion(): boolean {
  ensureReducedMotionQuery();
  return cachedReducedMotion;
}

export function onReducedMotionChange(cb: (reduced: boolean) => void): () => void {
  ensureReducedMotionQuery();
  rmListeners.add(cb);
  return () => rmListeners.delete(cb);
}

let editionInstance: FinEditionAPI | null = null;

export function detectQualityTier(): QualityTier {
  if (typeof window === 'undefined') return 'high';
  const nav = navigator as NavigatorWithMemory;
  const mem = nav.deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 8;
  if (mem <= 4 || cores <= 4) return 'low';
  if (window.innerWidth < 800 || window.matchMedia('(pointer: coarse)').matches) {
    return 'medium';
  }
  return 'high';
}

export function initFinRuntime(): FinEditionAPI {
  if (editionInstance) return editionInstance;

  const quality = detectQualityTier();
  const fps = quality === 'low' ? 30 : quality === 'medium' ? 45 : 60;
  const maxRatio = quality === 'low' ? 1 : quality === 'medium' ? 1.25 : 1.5;

  const app: FinEditionAPI = Object.freeze({
    quality,
    fps,
    pixelRatio: () => Math.min(window.devicePixelRatio || 1, maxRatio),
    get muted() {
      return window.__OSCAR_DIRECTOR__?.isMasterMuted?.() ?? false;
    },
    get section() {
      return window.__OSCAR_DIRECTOR__?.getState?.().activeId ?? null;
    },
    navigate: (to: ChapterId | string | number, opts?: JumpOptions) => {
      window.__OSCAR_DIRECTOR__?.navigateTo(to, opts);
    },
  });

  editionInstance = app;
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.finQuality = quality;
  }
  if (typeof window !== 'undefined') {
    window.FinEdition = app;
  }
  return app;
}

export function getFinEdition(): FinEditionAPI {
  return editionInstance ?? initFinRuntime();
}
