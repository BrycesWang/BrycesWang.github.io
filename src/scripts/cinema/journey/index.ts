/**
 * ACT 05: Mountain Long-Take Scroll & 2.35:1 Film Credits — Chapter Entrypoint
 *
 * Exports `initJourneyChapter(): void`:
 * - Initializes `KimetsuCinemaEngineV2` without eagerly downloading 4K panorama/sprites
 * - Triggers asset warmup strictly via `onChapterApproach('sec-journey')`
 * - Exposes `window.__KIMETSU_V2_API__` (`setChapterActive`, `getState`, `closeCredits`,
 *   `setLanguage`, `setLang`, etc.) and `window.setJourneyLang`
 */

import type { SiteLang } from '../../../data/site';
import { onChapterApproach, subscribeLang } from '../store';
import { KimetsuCinemaEngineV2 } from './engine';

let journeyInitialized = false;

export function initJourneyChapter(): void {
  if (journeyInitialized || typeof window === 'undefined' || typeof document === 'undefined') return;
  if (!document.getElementById('sec-journey') || !document.getElementById('app-root')) return;

  journeyInitialized = true;

  const engine = new KimetsuCinemaEngineV2();

  // Lazily load panorama/runner/sense WebP assets on chapter approach
  onChapterApproach('sec-journey', () => {
    engine.ensureAssetsLoaded();
  });

  // Keep language synced with global cinema store
  subscribeLang((lang) => {
    engine.setLanguage(lang);
  });

  const api = {
    getState: () => engine.getState(),
    getLandmarks: () => engine.getLandmarks(),
    runToProgress: (u: number, opts?: { forceRush?: boolean; landmarkIndex?: number }) =>
      engine.rushToProgress(u, opts),
    rushToLandmark: (idxOrId: number | string) => engine.rushToLandmark(idxOrId),
    triggerBoarRush: () => engine.triggerBoarRushNext(),
    triggerSpatialAwareness: () => engine.triggerSpatialAwareness(false),
    triggerEasterEgg: () => engine.triggerInosukeEasterEgg(),
    toggleRackFocus: (flag?: boolean) => engine.toggleRackFocus(flag),
    setLanguage: (lang: SiteLang) => engine.setLanguage(lang),
    setLang: (lang: SiteLang) => engine.setLanguage(lang),
    openCredits: () => engine.openCredits(),
    closeCredits: () => engine.credits.close(),
    resetJourney: () => engine.resetJourney(),
    setChapterActive: (flag: boolean) => engine.setChapterActive(flag),
    isLoopRunning: () => engine.rafId !== null,
    triggerReturnToFootprints: () => {
      window.__OSCAR_DIRECTOR__?.exitJourneyToFootprints?.();
    },
    resetFrameStats: () => {
      engine.frameDeltasMs = [];
    },
    getFrameStats: () => engine.getFrameStats(),
  };

  window.__KIMETSU_V2_API__ = api;
  window.setJourneyLang = (l: SiteLang) => engine.setLanguage(l);
  window.initAnimeJourney = () => engine.handleResize(false);
}
