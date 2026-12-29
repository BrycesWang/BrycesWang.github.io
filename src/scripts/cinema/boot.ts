/**
 * Phase 2 Deterministic Cinema Homepage Boot Orchestrator
 *
 * Boot sequence:
 * 1. Core runtime, shared state store, routing & director
 * 2. Act 00 replaceable light-curtain particle opening (immediately interactive, zero 01–05 media blocking)
 * 3. Acts 01–05 chapter controllers (all heavy textures/JSON/Three.js strictly lazy-loaded via onChapterApproach)
 * 4. Post-registration hash alignment & director sync so deep links activate their target chapter immediately
 */

import { initFinRuntime } from './runtime';
import { initCinemaStore } from './store';
import { initCinemaRoutes, realignInitialHash } from './routes';
import { initCinemaDirector } from './director';
import { initHeroParticleOpening } from './opening';
import { initAtelierChapter } from './atelier';
import { initJournalChapter } from './journal';
import { initGalleryChapter } from './gallery';
import { initGlobeChapter } from './globe';
import { initJourneyChapter } from './journey';

let cinemaBooted = false;

export function bootCinemaSite(): void {
  if (cinemaBooted || typeof window === 'undefined' || typeof document === 'undefined') return;
  cinemaBooted = true;

  // 1. Shared cinema foundation
  initFinRuntime();
  initCinemaStore();
  initCinemaRoutes();
  const director = initCinemaDirector();

  // 2. Act 00 default replaceable light-curtain particle opening
  initHeroParticleOpening();

  // 3. Acts 01–05 chapter modules (lazy-warmed on chapter approach or direct hash)
  initAtelierChapter();
  initJournalChapter();
  initGalleryChapter();
  initGlobeChapter();
  initJourneyChapter();

  // 4. Synchronize active chapter lifecycle & initial hash after all chapter hooks register
  realignInitialHash();
  window.OscarTransitions?.sync?.();
  director?.syncLanguage?.();
  director?.syncNavPolarity?.();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => bootCinemaSite(), { once: true });
  } else {
    bootCinemaSite();
  }
}
