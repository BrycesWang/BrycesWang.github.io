import { onChapterApproach, subscribeLang } from '../store';
import { createFolioController } from './folio';
import { createReaderController } from './reader';
import type {
  CloseReaderOptions,
  FolioPayload,
  JournalModalBridge,
  OpenArticleOptions,
} from './types';

let journalInitialized = false;

function readFolioPayload(): FolioPayload | null {
  const dataEl = document.getElementById('j-folio-data');
  if (!dataEl?.textContent) return null;
  try {
    return JSON.parse(dataEl.textContent) as FolioPayload;
  } catch (err) {
    console.error('[journal] failed to parse #j-folio-data:', err);
    return null;
  }
}

export function initJournalChapter(): void {
  if (journalInitialized || typeof document === 'undefined') return;
  const root = document.getElementById('j-folio');
  if (!root) return;

  const payload = readFolioPayload();
  if (!payload) return;

  journalInitialized = true;

  let lastTriggerEl: HTMLElement | null = null;
  let activeColumnId: string | null = null;
  let openArticleRef: (id?: string, triggerEl?: HTMLElement | null, opts?: OpenArticleOptions) => void =
    () => {};

  const bridge: JournalModalBridge = {
    syncBodyScrollLock() {
      const readerEl = document.getElementById('reader-modal');
      const infoEl = document.getElementById('info-modal');
      const open = Boolean(
        readerEl?.classList.contains('is-open') || infoEl?.classList.contains('is-open')
      );
      document.body.classList.toggle('reader-open', open);
      window.__OSCAR_DIRECTOR__?.syncModalState?.();
    },
    getLastTrigger: () => lastTriggerEl,
    setLastTrigger: (el) => {
      lastTriggerEl = el;
    },
    getActiveColumnId: () => activeColumnId,
    setActiveColumn: (id) => {
      activeColumnId = id;
    },
    clearActiveColumn: () => {
      activeColumnId = null;
    },
  };

  const folio = createFolioController(root, payload, bridge, (id, triggerEl, opts) => {
    openArticleRef(id, triggerEl, opts);
  });

  const reader = createReaderController(folio, bridge);
  openArticleRef = (id, triggerEl, opts) => reader.openArticle(id, triggerEl, opts);

  // Export global compatibility APIs required by cinema director, TopNav CTA & external hooks
  window.openArticle = ((
    id?: string,
    triggerEl?: HTMLElement | null,
    opts?: OpenArticleOptions
  ) => reader.openArticle(id, triggerEl, opts)) as Window['openArticle'];
  window.closeReaderModal = ((opts?: CloseReaderOptions) =>
    reader.closeReaderModal(opts)) as Window['closeReaderModal'];
  window.toggleReaderTheme = () => reader.toggleReaderTheme();
  window.setReaderLang = (lang) => reader.setReaderLang(lang);
  window.openColumnModal = (id: string) => folio.openColumn(id);
  window.closeInfoModal = () => folio.closeInfoModal();
  window.filterBlog = (cat: string) => folio.category(cat);
  window.renderBlogList = () => folio.render();

  // Initial synchronous render of catalog & series
  folio.render();

  // Keep Folio, open column modal, and open reader synced with global site language
  subscribeLang((lang) => {
    folio.render();
    folio.rerenderActiveColumn(lang);
    reader.syncSiteLang(lang);
  });

  // Lazily preload journal WebP plates as reader approaches Chapter 002 (or jumps via #blog)
  onChapterApproach('sec-blog', () => {
    folio.warmPlates();
  });
}

export type { FolioPayload, JournalFolioState } from './types';
