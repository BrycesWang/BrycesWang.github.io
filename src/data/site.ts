/**
 * Shared site metadata, chapter routing maps, host shell i18n dictionary,
 * and canonical static asset path registry for MyBlog.
 */

export type SiteLang = 'zh' | 'en';
export type ChapterId = 'top' | 'sec-home' | 'sec-blog' | 'sec-projects' | 'sec-life' | 'sec-journey';
export type SectionId = Exclude<ChapterId, 'top'>;
export type SurfacePolarity = 'dark' | 'light';
export type AtmosphereMood = 'day' | 'dusk' | 'sunset' | 'night';

export interface BilingualText {
  zh: string;
  en: string;
}

export interface ChapterMeta {
  index: number;
  id: ChapterId;
  code: string;
  name: string;
  hash: string;
  defaultSurface: SurfacePolarity;
  label: BilingualText;
  compactEn: string;
  slate: BilingualText;
}

export const SITE_META = {
  brand: 'CHENYU WANG',
  brandCn: '代码游牧人',
  title: {
    zh: 'Chenyu Wang · 个人主页与双语博客',
    en: 'Chenyu Wang · Studio, Writing & Atlas',
  },
  description: {
    zh: '阁楼书房、纸间双语博客、3D 造物展厅、真三维世界足迹与大正山野长卷。',
    en: 'Interactive studio, bilingual technical journal, 3D instrument gallery, WebGL2 globe atlas, and scenic career scroll.',
  },
  socials: {
    github: '',
    x: '',
    email: 'chenyuw514@gmail.com',
  },
} as const;

export const CHAPTERS: readonly ChapterMeta[] = [
  {
    index: 0,
    id: 'top',
    code: '000',
    name: 'BOOT',
    hash: 'boot',
    defaultSurface: 'dark',
    label: { zh: '序幕', en: 'Prologue' },
    compactEn: 'Intro',
    slate: { zh: '000 · 序幕光尘', en: '000 · BOOT' },
  },
  {
    index: 1,
    id: 'sec-home',
    code: '001',
    name: 'OVERVIEW',
    hash: 'home',
    defaultSurface: 'dark',
    label: { zh: '概览', en: 'Overview' },
    compactEn: 'Room',
    slate: { zh: '第一幕 · 沉浸书房', en: 'ACT I · ATELIER' },
  },
  {
    index: 2,
    id: 'sec-blog',
    code: '002',
    name: 'BLOG',
    hash: 'blog',
    defaultSurface: 'light',
    label: { zh: '博客', en: 'Blog' },
    compactEn: 'Blog',
    slate: { zh: '第二幕 · 思想档案', en: 'ACT II · ARCHIVE' },
  },
  {
    index: 3,
    id: 'sec-projects',
    code: '003',
    name: 'PROJECTS',
    hash: 'projects',
    defaultSurface: 'light',
    label: { zh: '项目', en: 'Projects' },
    compactEn: 'Work',
    slate: { zh: '第三幕 · 造物博物', en: 'ACT III · CABINET' },
  },
  {
    index: 4,
    id: 'sec-life',
    code: '004',
    name: 'FOOTPRINTS',
    hash: 'footprints',
    defaultSurface: 'light',
    label: { zh: '足迹', en: 'Footprints' },
    compactEn: 'Map',
    slate: { zh: '第四幕 · 世界舆图', en: 'ACT IV · ATLAS' },
  },
  {
    index: 5,
    id: 'sec-journey',
    code: '005',
    name: 'JOURNEY',
    hash: 'journey',
    defaultSurface: 'dark',
    label: { zh: '经历', en: 'Journey' },
    compactEn: 'Path',
    slate: { zh: '终章 · 鬼灭山野长卷', en: 'ACT V · KIMETSU' },
  },
] as const;

export const CHAPTER_IDS: readonly ChapterId[] = CHAPTERS.map((c) => c.id);
export const SECTION_IDS: readonly SectionId[] = [
  'sec-home',
  'sec-blog',
  'sec-projects',
  'sec-life',
  'sec-journey',
];

export const SECTION_META: Record<
  SectionId,
  { code: string; name: string; hash: string; defaultSurface: SurfacePolarity }
> = {
  'sec-home': { code: '001', name: 'OVERVIEW', hash: 'home', defaultSurface: 'dark' },
  'sec-blog': { code: '002', name: 'BLOG', hash: 'blog', defaultSurface: 'light' },
  'sec-projects': { code: '003', name: 'PROJECTS', hash: 'projects', defaultSurface: 'light' },
  'sec-life': { code: '004', name: 'FOOTPRINTS', hash: 'footprints', defaultSurface: 'light' },
  'sec-journey': { code: '005', name: 'JOURNEY', hash: 'journey', defaultSurface: 'dark' },
};

export const HASH_TO_SECTION: Record<string, ChapterId> = {
  boot: 'top',
  top: 'top',
  home: 'sec-home',
  blog: 'sec-blog',
  projects: 'sec-projects',
  footprints: 'sec-life',
  life: 'sec-life',
  journey: 'sec-journey',
};

export const SECTION_TO_HASH: Record<ChapterId, string> = {
  top: 'boot',
  'sec-home': 'home',
  'sec-blog': 'blog',
  'sec-projects': 'projects',
  'sec-life': 'footprints',
  'sec-journey': 'journey',
};

export const HOST_I18N: Record<SiteLang, Record<string, string>> = {
  zh: {
    brand_cn: '代码游牧人',
    nav_boot: '序幕',
    nav_home: '概览',
    nav_blog: '博客',
    nav_projects: '项目',
    nav_life: '足迹',
    nav_journey: '经历',
    scroll_cue: '向下滑动，步入书房',
    bilingual_badge: '中 / EN',
    btn_standalone: '独立页视角',
    exit_standalone: '← 返回五篇章长卷',
    prev_page: '← 上一篇章',
    next_page: '下一篇章 →',
    standalone_badge: '独立单页视角',
    standalone_mode: '当前处于独立单页模式',
    standalone_hint: '点击返回完整五篇章长卷，或直接切换上下独立页',
  },
  en: {
    brand_cn: 'CODE NOMAD',
    nav_boot: 'Prologue',
    nav_home: 'Overview',
    nav_blog: 'Blog',
    nav_projects: 'Projects',
    nav_life: 'Footprints',
    nav_journey: 'Journey',
    scroll_cue: 'Scroll to enter the studio',
    bilingual_badge: 'BILINGUAL',
    btn_standalone: 'Standalone',
    exit_standalone: '← Back to Full Scroll',
    prev_page: '← Prev Page',
    next_page: 'Next Page →',
    standalone_badge: 'Standalone View',
    standalone_mode: 'Viewing Isolated Standalone Page',
    standalone_hint: 'Return to the 5-chapter narrative or step between standalone pages',
  },
};

/**
 * Canonical paths under `public/` (pass through `assetUrl()` before use).
 */
export const ASSET_MANIFEST = {
  opening: {
    heroPhoto: 'assets/opening/hero-photo.jpg',
    heroPhotoCandidates: [
      'assets/opening/hero-photo.jpg',
      'assets/opening/hero-photo.jpeg',
      'assets/opening/hero-photo.png',
      'assets/opening/hero-photo.webp',
    ],
  },
  atelier: {
    roomDay: 'assets/atelier/room-day.webp',
    roomNight: 'assets/atelier/room-night.webp',
    alexIdle: 'assets/atelier/alex-idle.webp',
    alexWalkRight: 'assets/atelier/alex-walk-right.webp',
    posters: {
      poster1: 'assets/atelier/poster-1.webp',
      poster2: 'assets/atelier/poster-2.webp',
      poster3: 'assets/atelier/poster-3.webp',
    },
    covers: {
      cover1: 'assets/atelier/cover-1.webp',
      cover2: 'assets/atelier/cover-2.webp',
      cover3: 'assets/atelier/cover-3.webp',
      cover4: 'assets/atelier/cover-4.webp',
    },
  },
  journal: {
    'mountain-systems-essay': 'assets/journal/treeline.webp',
    'minimal-kinetic-essay': 'assets/journal/paper.webp',
    'webgl-motion-1': 'assets/journal/motion.webp',
    'raft-part-1': 'assets/journal/raft.webp',
    'raft-part-2': 'assets/journal/dst.webp',
  },
  gallery: {
    museumDay: 'assets/gallery/museum-day.jpg',
    museumNight: 'assets/gallery/museum-night.jpg',
    pamLaunchPoster: 'assets/gallery/personal-asset-manager-poster.webp',
    pamFallbackAssembled: 'assets/gallery/pam-fallback-assembled.webp',
    pamFallbackExploded: 'assets/gallery/pam-fallback-exploded.webp',
    threeVendor: 'vendor/three-r150.min.js',
  },
  globe: {
    terrain: 'assets/globe/terrain.webp',
    veil: 'assets/globe/veil.webp',
    geoJson: 'data/globe/geo.json',
    subdivisionsJson: 'data/globe/subdivisions.json',
  },
  journey: {
    panorama: 'assets/journey/panorama.webp',
    runner: 'assets/journey/runner.webp',
    sense: 'assets/journey/sense.webp',
  },
} as const;
