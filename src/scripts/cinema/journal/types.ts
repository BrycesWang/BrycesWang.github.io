import type { SiteLang } from '../../../data/site';
import type {
  FolioArticleRecord,
  FolioColumnChapter,
  FolioColumnRecord,
  FolioPayload,
} from '../../../lib/content';

export type {
  FolioArticleRecord,
  FolioColumnChapter,
  FolioColumnRecord,
  FolioPayload,
};

export type BlogFilterKind = 'all' | 'column' | 'essay';
export type ReaderTheme = 'paper' | 'night';

export interface OpenArticleOptions {
  inReader?: boolean;
}

export interface CloseReaderOptions {
  instant?: boolean;
}

export interface JournalFolioState {
  filter: BlogFilterKind;
  query: string;
  topic: string;
  archive: boolean;
}

export interface JournalModalBridge {
  syncBodyScrollLock(): void;
  getLastTrigger(): HTMLElement | null;
  setLastTrigger(el: HTMLElement | null): void;
  getActiveColumnId(): string | null;
  setActiveColumn(id: string | null): void;
  clearActiveColumn(): void;
}

declare global {
  interface Window {
    toggleReaderTheme?(): void;
    setReaderLang?(lang: SiteLang): void;
    openColumnModal?(id: string): void;
    filterBlog?(cat: string): void;
    renderBlogList?(): void;
  }
}
