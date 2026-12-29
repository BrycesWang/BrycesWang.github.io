/**
 * Unified Cinema State Store:
 * - Bilingual `zh` / `en` sync (`html[lang]`, `html[data-lang]`, localStorage, `?lang=`)
 * - Global Master Sound Mute (`fin.muted.v1`, `fin:sound`)
 * - Atmosphere/Mood bridge (`day` | `dusk` | `sunset` | `night`, `fin:atmosphere`)
 * - Lazy chapter warm-up registry (`onChapterApproach`, `triggerChapterWarmup`)
 */

import {
  HOST_I18N,
  SITE_META,
  type AtmosphereMood,
  type ChapterId,
  type SectionId,
  type SiteLang,
} from '../../data/site';

const LANG_STORAGE_KEY = 'site-lang';
const MUTE_STORAGE_KEY = 'fin.muted.v1';

type LangListener = (lang: SiteLang) => void;
type SoundListener = (muted: boolean) => void;
type AtmosphereListener = (mood: AtmosphereMood) => void;
type I18nProvider = (lang: SiteLang) => Record<string, string>;

let currentLang: SiteLang = 'zh';
let currentMuted = false;
let currentMood: AtmosphereMood = 'day';
let storeInitialized = false;
let localTimeSyncTimer: number | null = null;

/**
 * Determine atmospheric time-of-day automatically from visitor's local clock:
 * - 06:00–16:59 => day (日光)
 * - 17:00–19:59 => dusk (黄昏)
 * - 20:00–05:59 => night (星夜)
 */
export function resolveLocalTimeMood(date: Date = new Date()): 'day' | 'dusk' | 'night' {
  const hour = date.getHours();
  if (hour >= 6 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'dusk';
  return 'night';
}

const langListeners = new Set<LangListener>();
const soundListeners = new Set<SoundListener>();
const atmosphereListeners = new Set<AtmosphereListener>();
const i18nProviders = new Set<I18nProvider>();

const chapterWarmers = new Map<SectionId, Set<() => void | Promise<void>>>();
const warmedChapters = new Set<SectionId>();
let warmupObserver: IntersectionObserver | null = null;

function readInitialLang(): SiteLang {
  if (typeof window === 'undefined') return 'zh';
  try {
    const q = new URLSearchParams(window.location.search).get('lang');
    if (q === 'en' || q === 'zh') return q;
    const htmlAttr = document.documentElement.dataset.lang;
    if (htmlAttr === 'en' || htmlAttr === 'zh') return htmlAttr;
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'zh') return saved;
  } catch {
    // Storage access unavailable
  }
  return 'zh';
}

function readInitialMuted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(MUTE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function getSiteLang(): SiteLang {
  if (!storeInitialized && typeof window !== 'undefined') {
    currentLang = readInitialLang();
  }
  return currentLang;
}

export function registerI18nProvider(provider: I18nProvider): () => void {
  i18nProviders.add(provider);
  return () => i18nProviders.delete(provider);
}

export function subscribeLang(listener: LangListener): () => void {
  langListeners.add(listener);
  return () => langListeners.delete(listener);
}

export function subscribeSound(listener: SoundListener): () => void {
  soundListeners.add(listener);
  return () => soundListeners.delete(listener);
}

export function subscribeAtmosphere(listener: AtmosphereListener): () => void {
  atmosphereListeners.add(listener);
  return () => atmosphereListeners.delete(listener);
}

export function applySiteI18n(explicitLang?: SiteLang): void {
  const lang: SiteLang = explicitLang === 'en' || explicitLang === 'zh' ? explicitLang : currentLang;
  currentLang = lang;
  if (typeof document === 'undefined') return;

  window.siteLang = lang;
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  document.documentElement.setAttribute('data-lang', lang);
  if (document.getElementById('story-main')) {
    document.title = SITE_META.title[lang];
  }

  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage errors
  }

  // Merge host i18n dictionary + any registered chapter dictionaries
  const merged: Record<string, string> = { ...HOST_I18N[lang] };
  i18nProviders.forEach((provider) => {
    Object.assign(merged, provider(lang));
  });

  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (!key) return;
    const val = merged[key];
    if (typeof val === 'string' && el.textContent !== val) {
      el.textContent = val;
    }
  });

  window.syncNavLangIndicator?.(lang);
  window.syncPaletteButtonLabel?.();
  window.setHomeRoomLang?.(lang);
  window.setProjectsLang?.(lang);
  window.setLifeMapLang?.(lang);
  window.setJourneyLang?.(lang);
  window.__ATELIER__?.setLanguage?.(lang);
  window.__KIMETSU_V2_API__?.setLanguage?.(lang);
  window.__OSCAR_DIRECTOR__?.syncLanguage?.();

  langListeners.forEach((fn) => fn(lang));
  window.dispatchEvent(new CustomEvent('fin:lang', { detail: { lang } }));
}

export function setSiteLang(lang: SiteLang): void {
  const normalized: SiteLang = lang === 'en' ? 'en' : 'zh';
  currentLang = normalized;
  applySiteI18n(normalized);
}

export function toggleSiteLang(): void {
  setSiteLang(currentLang === 'zh' ? 'en' : 'zh');
}

export function getMasterMuted(): boolean {
  if (!storeInitialized && typeof window !== 'undefined') {
    currentMuted = readInitialMuted();
  }
  return currentMuted;
}

export function setMasterMuted(muted: boolean): void {
  currentMuted = Boolean(muted);
  try {
    localStorage.setItem(MUTE_STORAGE_KEY, currentMuted ? '1' : '0');
  } catch {
    // Ignore storage errors
  }
  window.__ATELIER__?.setSoundMuted?.(currentMuted);
  soundListeners.forEach((fn) => fn(currentMuted));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('fin:sound', { detail: { muted: currentMuted } }));
  }
}

export function toggleMasterMuted(): boolean {
  setMasterMuted(!currentMuted);
  return currentMuted;
}

export function getAtmosphereMood(): AtmosphereMood {
  return currentMood;
}

export function setAtmosphereMood(mood: AtmosphereMood, force = false): void {
  if (!force && currentMood === mood) return;
  currentMood = mood;
  if (typeof document !== 'undefined') {
    const normalized = mood === 'sunset' ? 'dusk' : mood;
    document.documentElement.dataset.mood = normalized;
    const life = document.getElementById('sec-life');
    if (life) {
      life.dataset.atmosphere = normalized;
    }
    const projects = document.getElementById('sec-projects');
    if (projects) {
      projects.dataset.galleryLight = normalized;
    }
  }
  atmosphereListeners.forEach((fn) => fn(mood));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('fin:atmosphere', { detail: { mood } }));
    window.__OSCAR_DIRECTOR__?.syncNavPolarity?.();
  }
}

/**
 * Register a lazy loader that executes once when a chapter comes within 600px
 * of the viewport OR when the user navigates directly to that chapter.
 */
export function onChapterApproach(
  sectionId: SectionId,
  loader: () => void | Promise<void>
): void {
  if (warmedChapters.has(sectionId)) {
    void loader();
    return;
  }
  let bucket = chapterWarmers.get(sectionId);
  if (!bucket) {
    bucket = new Set();
    chapterWarmers.set(sectionId, bucket);
  }
  bucket.add(loader);

  if (typeof window === 'undefined' || typeof IntersectionObserver !== 'function') {
    return;
  }
  if (!warmupObserver) {
    warmupObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const id = entry.target.id as SectionId;
          warmupObserver?.unobserve(entry.target);
          triggerChapterWarmup(id);
        }
      },
      { rootMargin: '600px 0px', threshold: 0 }
    );
  }
  const el = document.getElementById(sectionId);
  if (el) warmupObserver.observe(el);
}

export function triggerChapterWarmup(targetId: ChapterId | string): void {
  if (targetId === 'top') return;
  const secId = targetId as SectionId;
  if (warmedChapters.has(secId)) return;
  warmedChapters.add(secId);

  const bucket = chapterWarmers.get(secId);
  if (!bucket) return;
  chapterWarmers.delete(secId);
  bucket.forEach((fn) => {
    try {
      void fn();
    } catch (err) {
      console.error(`[cinema] warmup failed for ${secId}:`, err);
    }
  });
}

export function initCinemaStore(): void {
  if (storeInitialized || typeof window === 'undefined') return;
  storeInitialized = true;
  currentLang = readInitialLang();
  currentMuted = readInitialMuted();
  window.siteLang = currentLang;
  window.setSiteLang = setSiteLang;
  window.toggleSiteLang = toggleSiteLang;
  applySiteI18n(currentLang);

  // Sync atmosphere immediately from visitor's local time and re-check every 60s
  setAtmosphereMood(resolveLocalTimeMood(), true);
  if (localTimeSyncTimer === null) {
    localTimeSyncTimer = window.setInterval(() => {
      if (document.hidden) return;
      const nextMood = resolveLocalTimeMood();
      if (nextMood !== currentMood) {
        setAtmosphereMood(nextMood);
      }
    }, 60_000);
  }
}
