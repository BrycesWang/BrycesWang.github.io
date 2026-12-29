/**
 * 03 Gallery Bench Interaction Controller (Single-Exhibit Mode):
 * - Atmosphere mood synchronization (store + #sec-home / html / body data-mood)
 * - Bilingual accessible plaque & grab surface labels
 * - Clean Esc reset for exploded state (zero vertical scroll hijacking)
 */

import { GALLERY_I18N, PERSONAL_ASSET_MANAGER } from '../../../data/projects';
import type { AtmosphereMood, SiteLang } from '../../../data/site';
import { getAtmosphereMood, subscribeAtmosphere } from '../store';
import type { GalleryLightMood } from './types';

export interface GalleryInteractionDeps {
  vault: HTMLElement;
  swipeZone: HTMLElement | null;
  modal: HTMLElement | null;
  getLang(): SiteLang;
  getSplit(): boolean;
  getInDetail(): boolean;
  onStage(): boolean;
  isBlocked(): boolean;
  cancelPush(): void;
  markDirty(): void;
  requestDraw(): void;
  splitNow(): void;
}

export interface GalleryInteractionHandle {
  benchLabels(): void;
  relight(explicitMood?: AtmosphereMood | string): void;
}

function normalizeGalleryMood(raw: string | undefined): GalleryLightMood {
  if (raw === 'night') return 'night';
  if (raw === 'dusk' || raw === 'sunset') return 'dusk';
  return 'day';
}

export function createGalleryInteraction(deps: GalleryInteractionDeps): GalleryInteractionHandle {
  const { vault, swipeZone, modal } = deps;
  const home = document.getElementById('sec-home');

  function benchLabels(): void {
    const lang = deps.getLang();
    const copy = GALLERY_I18N[lang];
    const split = deps.getSplit();
    const still = vault.classList.contains('g-static');
    const project = PERSONAL_ASSET_MANAGER;

    vault.dataset.galleryPiece = project.code;
    vault.classList.toggle('g-exploded', split);

    const label = project.plaqueHint[lang];
    const hint = still ? copy.staticHint : copy.liveHint;
    if (swipeZone) {
      swipeZone.setAttribute('aria-label', `${label} · ${hint}`);
    }
    const cueSpan = vault.querySelector<HTMLElement>('#gallery-cue span');
    if (cueSpan) {
      cueSpan.textContent = `${label}　/　${hint}`;
    }
  }

  function relight(explicitMood?: AtmosphereMood | string): void {
    const rawMood =
      explicitMood ||
      home?.dataset.mood ||
      document.documentElement.dataset.mood ||
      document.body?.dataset.mood ||
      getAtmosphereMood() ||
      'day';
    const mood = normalizeGalleryMood(rawMood);
    vault.dataset.galleryLight = mood;
    if (mood === 'dusk' || mood === 'night') {
      vault.dataset.galleryNightBg = 'ready';
    }
    if (modal) {
      modal.dataset.galleryLight = mood;
    }
    deps.requestDraw();
  }

  subscribeAtmosphere((mood) => relight(mood));

  if (typeof MutationObserver === 'function') {
    const moodObs = new MutationObserver(() => relight());
    if (home) moodObs.observe(home, { attributes: true, attributeFilter: ['data-mood'] });
    moodObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-mood'] });
    if (document.body) moodObs.observe(document.body, { attributes: true, attributeFilter: ['data-mood'] });
  }
  relight();

  if (swipeZone && typeof ResizeObserver === 'function') {
    new ResizeObserver(() => {
      deps.markDirty();
      benchLabels();
      deps.requestDraw();
    }).observe(swipeZone);
  }

  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || deps.isBlocked() || !deps.onStage()) return;
    if (e.key === 'Escape' && (deps.getInDetail() || deps.getSplit())) {
      e.preventDefault();
      deps.cancelPush();
      if (deps.getSplit()) deps.splitNow();
    }
  });

  if (modal) {
    modal.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });
    modal.addEventListener('touchmove', (e) => e.stopPropagation(), { passive: true });
  }

  return { benchLabels, relight };
}
