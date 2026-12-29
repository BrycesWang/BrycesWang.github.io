/**
 * 01 Atelier (阁楼书房) — Calibrated Scene Config, Bilingual Editorial Collections,
 * Curated SVG Fallbacks, and BASE_URL-safe On-Demand Asset Resolvers.
 *
 * Zero inline base64 media: all raster artwork resolves through `assetUrl()` from `public/assets/atelier/`.
 */

import { ASSET_MANIFEST, type BilingualText, type ChapterId, type SiteLang } from './site';
import { assetUrl } from '../lib/assets';

export type AtelierMood = 'day' | 'dusk' | 'night';
export type HotspotKind = 'book' | 'vinyl' | 'projector' | 'poster';
export type VinylPreset = 'rhodes' | 'kyoto' | 'lofi' | 'waltz';

export interface Vec2 {
  x: number;
  y: number;
}

export interface RectNorm {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DofFocusRect {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export interface ShadowMoodOffset {
  x: number;
  y: number;
  alpha: number;
}

export interface LightAnchorConfig {
  id: string;
  label: string;
  x: number;
  y: number;
  radius: number;
  color: [number, number, number];
  intensity: Record<AtelierMood, number>;
}

export interface ReelConfig {
  id: string;
  center: Vec2;
  radii: Vec2;
  tiltDeg: number;
}

export interface ArtOpeningConfig {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface HotspotConfig {
  id: string;
  type: HotspotKind;
  posterIndex?: number;
  pin: Vec2;
  bbox: RectNorm;
  cameraTarget: Vec2;
  cameraZoom: number;
  dofFocus: DofFocusRect;
  walkTarget: Vec2;
  label: BilingualText;
  hint: BilingualText;
}

export interface AtelierConfig {
  version: string;
  mode: string;
  title: BilingualText;
  scene: {
    aspectRatio: number;
    naturalWidth: number;
    naturalHeight: number;
    defaultMood: AtelierMood;
    defaultDofEnabled: boolean;
    parallaxStrength: Vec2;
  };
  rugQuad: Vec2[];
  floorQuad: Vec2[];
  character: {
    startPos: Vec2;
    footAnchorIdle: Vec2;
    footAnchorWalkRight: Vec2;
    torsoCenterIdleX: number;
    torsoCenterWalkRightX: number;
    footAnchorY: number;
    baseHeightRatio: number;
    scaleFar: number;
    scaleNear: number;
    walkSpeed: number;
    gaitAmplitudePx: number;
    leanDegrees: number;
    shadowRadiusX: number;
    shadowRadiusY: number;
    shadowOffsetByMood: Record<AtelierMood, ShadowMoodOffset>;
  };
  lighting: {
    windowOrigin: Vec2;
    windowShaftStart: [Vec2, Vec2];
    windowShaftEnd: [Vec2, Vec2];
    sunPool: Vec2[];
    godRayDir: Vec2;
    godRayIntensity: Record<AtelierMood, number>;
    anchors: LightAnchorConfig[];
    projectorBeam: {
      origin: Vec2;
      target: Vec2;
      beamEnd: [Vec2, Vec2];
      spread: number;
    };
  };
  propFx: {
    vinyl: {
      center: Vec2;
      radii: Vec2;
      armPivot: Vec2;
    };
    projector: {
      lens: Vec2;
      lensRadii: Vec2;
      reels: ReelConfig[];
    };
    artOpenings: ArtOpeningConfig[];
  };
  hotspots: Record<string, HotspotConfig>;
}

export interface AtelierResolvedAssets {
  roomDay: string;
  roomNight: string;
  alexIdle: string;
  alexWalkRight: string;
  posters: {
    poster1: string;
    poster2: string;
    poster3: string;
  };
  covers: {
    cover1: string;
    cover2: string;
    cover3: string;
    cover4: string;
  };
}

export interface PosterSocialLink {
  label: string;
  handle: string;
  url: string;
}

export interface PosterStatItem {
  k: BilingualText;
  v: BilingualText;
}

export interface PosterAphorism {
  num: string;
  zh: string;
  en: string;
}

export interface PosterChapterEntry {
  code: string;
  name: BilingualText;
  desc: BilingualText;
  current: boolean;
}

export interface PosterProfileData {
  id: 'poster1';
  index: 0;
  badge: BilingualText;
  title: BilingualText;
  subtitle: BilingualText;
  bio: BilingualText;
  stats: PosterStatItem[];
  email: string;
  socials: PosterSocialLink[];
  accent: string;
}

export interface PosterNotesData {
  id: 'poster2';
  index: 1;
  badge: BilingualText;
  title: BilingualText;
  subtitle: BilingualText;
  aphorisms: PosterAphorism[];
  accent: string;
}

export interface PosterAtlasData {
  id: 'poster3';
  index: 2;
  badge: BilingualText;
  title: BilingualText;
  subtitle: BilingualText;
  chapters: PosterChapterEntry[];
  accent: string;
}

export type AtelierPosterData = PosterProfileData | PosterNotesData | PosterAtlasData;

export interface AtelierBookItem {
  id: string;
  year: string;
  title: BilingualText;
  author: BilingualText;
  tag: BilingualText;
  note: BilingualText;
  quote: BilingualText;
  palette: [string, string, string];
  plateKind: 'arch' | 'shoji' | 'compass' | 'colonnade' | 'cinema' | 'grid';
}

export interface AtelierVinylTrack {
  id: string;
  title: BilingualText;
  artist: BilingualText;
  album: BilingualText;
  year?: string;
  bpm?: number;
  durationSec: number;
  preset: VinylPreset;
  sleevePalette: [string, string, string];
  labelColor: string;
  pattern: 'sun' | 'rain' | 'rings' | 'arc';
  sourceFormat?: string;
  isImported?: boolean;
  isLocalAudio?: boolean;
  audioUrl?: string | null;
}

export interface AtelierFilmItem {
  id: string;
  title: BilingualText;
  director: BilingualText;
  year: string;
  runtime: string;
  stock: string;
  note: BilingualText;
  palette: [string, string, string];
  motif: 'corridor' | 'horizon' | 'twilight' | 'facade' | 'monolith' | 'tram';
}

export interface AtelierUiCopy {
  brandCode: string;
  brandSub: string;
  bootEyebrow: string;
  bootTitle: string;
  bootLead: string;
  bootAction: string;
  bootHint: string;
  moodDay: string;
  moodDusk: string;
  moodNight: string;
  soundOn: string;
  soundOff: string;
  dofOn: string;
  dofOff: string;
  langSwitch: string;
  navBook: string;
  navVinyl: string;
  navProjector: string;
  navPosters: string;
  navReset: string;
  close: string;
  scrollTip: string;
  floorHint: string;
  mobilePanHint: string;
  copiedEmail: string;
  copyEmail: string;
  openExternal: string;
  railBoot: string;
  railRoom: string;
  railBook: string;
  railVinyl: string;
  railProjector: string;
  railPosters: string;
  bookCoverSub: string;
  bookCoverPrompt: string;
  bookPrev: string;
  bookNext: string;
  bookPageLabel: string;
  bookSoundTag: string;
  vinylHeading: string;
  vinylSub: string;
  vinylDrop: string;
  vinylPause: string;
  vinylResume: string;
  vinylEject: string;
  vinylNext: string;
  vinylCrackle: string;
  vinylImportBtn: string;
  vinylImportClose: string;
  vinylImportHelp: string;
  vinylImportPlaceholder: string;
  vinylChooseFile: string;
  vinylParseBtn: string;
  vinylSampleApple: string;
  vinylSampleNetease: string;
  vinylSampleCsv: string;
  vinylSampleM3u: string;
  vinylImportedCount: string;
  vinylImportError: string;
  vinylCrateTitle: string;
  vinylPlaylistTitle: string;
  vinylLocalBadge: string;
  vinylSynthBadge: string;
  vinylStatusIdle: string;
  vinylStatusDropping: string;
  vinylStatusPlaying: string;
  vinylStatusPaused: string;
  projHeading: string;
  projSub: string;
  projLoading: string;
  projPlaying: string;
  projPaused: string;
  projReload: string;
  projTogglePlay: string;
  projPrev: string;
  projNext: string;
  projClatter: string;
  projIndexLabel: string;
  posterHeading: string;
  posterPrev: string;
  posterNext: string;
  posterCurrentBadge: string;
  posterExploreChapter: string;
  posterCopied: string;
  posterScrollNote: string;
  rendererFallbackNote: string;
  rendererWebglNote: string;
}

export const ATELIER_CONFIG: AtelierConfig = {
  version: '2.0.0',
  mode: 'oscar-final',
  title: { zh: '01 沉浸书房 · Chenyu Wang', en: '01 Atelier · Chenyu Wang' },
  scene: {
    aspectRatio: 1.7768331562,
    naturalWidth: 1672,
    naturalHeight: 941,
    defaultMood: 'day',
    defaultDofEnabled: true,
    parallaxStrength: { x: 0.015, y: 0.01 },
  },
  rugQuad: [
    { x: 0.257775, y: 0.663124 },
    { x: 0.764354, y: 0.663124 },
    { x: 0.941388, y: 0.954304 },
    { x: 0.077751, y: 0.955367 },
  ],
  floorQuad: [
    { x: 0.276316, y: 0.682253 },
    { x: 0.735646, y: 0.682253 },
    { x: 0.83134, y: 0.928799 },
    { x: 0.226077, y: 0.928799 },
  ],
  character: {
    startPos: { x: 0.485, y: 0.815 },
    footAnchorIdle: { x: 0.4865723, y: 0.9749349 },
    footAnchorWalkRight: { x: 0.7729492, y: 0.9746094 },
    torsoCenterIdleX: 0.4865723,
    torsoCenterWalkRightX: 0.5266113,
    footAnchorY: 0.9748,
    baseHeightRatio: 0.325,
    scaleFar: 0.637,
    scaleNear: 1,
    walkSpeed: 0.2,
    gaitAmplitudePx: 5,
    leanDegrees: 1.6,
    shadowRadiusX: 0.032,
    shadowRadiusY: 0.0115,
    shadowOffsetByMood: {
      day: { x: 0.01, y: 0.0025, alpha: 0.4 },
      dusk: { x: 0.013, y: 0.003, alpha: 0.46 },
      night: { x: 0.001, y: 0.0025, alpha: 0.56 },
    },
  },
  lighting: {
    windowOrigin: { x: 0.1465, y: 0.16 },
    windowShaftStart: [
      { x: 0.074761, y: 0.208289 },
      { x: 0.218301, y: 0.111583 },
    ],
    windowShaftEnd: [
      { x: 0.188397, y: 0.747078 },
      { x: 0.475478, y: 0.839532 },
    ],
    sunPool: [
      { x: 0.20933, y: 0.607864 },
      { x: 0.450957, y: 0.655685 },
      { x: 0.499402, y: 0.718385 },
      { x: 0.433014, y: 0.85441 },
      { x: 0.198565, y: 0.755579 },
    ],
    godRayDir: { x: 0.281, y: 0.96 },
    godRayIntensity: { day: 0.58, dusk: 0.78, night: 0.04 },
    anchors: [
      {
        id: 'deskLampLeft',
        label: 'Left Desk Lamp',
        x: 0.041268,
        y: 0.459086,
        radius: 0.15,
        color: [1, 0.74, 0.4],
        intensity: { day: 0.18, dusk: 0.62, night: 0.98 },
      },
      {
        id: 'credLampRight',
        label: 'Right Credenza Lamp',
        x: 0.642943,
        y: 0.378321,
        radius: 0.12,
        color: [1, 0.76, 0.44],
        intensity: { day: 0.12, dusk: 0.56, night: 0.94 },
      },
      {
        id: 'projectorLens',
        label: '16mm Projector Lens',
        x: 0.847787,
        y: 0.414984,
        radius: 0.09,
        color: [1, 0.84, 0.54],
        intensity: { day: 0.08, dusk: 0.34, night: 0.54 },
      },
      {
        id: 'bookshelfWarm',
        label: 'Library Shelf Grazing',
        x: 0.888,
        y: 0.175,
        radius: 0.16,
        color: [1, 0.7, 0.36],
        intensity: { day: 0.06, dusk: 0.24, night: 0.42 },
      },
    ],
    projectorBeam: {
      origin: { x: 0.847787, y: 0.414984 },
      target: { x: 0.266148, y: 0.421892 },
      beamEnd: [
        { x: 0.266148, y: 0.276302 },
        { x: 0.266148, y: 0.567481 },
      ],
      spread: 0.25,
    },
  },
  propFx: {
    vinyl: {
      center: { x: 0.453648, y: 0.42933 },
      radii: { x: 0.0311, y: 0.00797 },
      armPivot: { x: 0.491627, y: 0.417641 },
    },
    projector: {
      lens: { x: 0.847787, y: 0.414984 },
      lensRadii: { x: 0.007177, y: 0.023379 },
      reels: [
        {
          id: 'left',
          center: { x: 0.883971, y: 0.283741 },
          radii: { x: 0.026615, y: 0.064825 },
          tiltDeg: 8,
        },
        {
          id: 'right',
          center: { x: 0.943481, y: 0.286397 },
          radii: { x: 0.026615, y: 0.063762 },
          tiltDeg: 8,
        },
      ],
    },
    artOpenings: [
      { id: 'poster1', x: 0.365431, y: 0.139214, w: 0.062201, h: 0.164718 },
      { id: 'poster2', x: 0.489234, y: 0.139214, w: 0.062799, h: 0.165781 },
      { id: 'poster3', x: 0.614833, y: 0.139214, w: 0.062799, h: 0.166844 },
    ],
  },
  hotspots: {
    deskBook: {
      id: 'deskBook',
      type: 'book',
      pin: { x: 0.112, y: 0.633369 },
      bbox: { x: 0.03, y: 0.592, w: 0.128, h: 0.092 },
      cameraTarget: { x: 0.135, y: 0.615 },
      cameraZoom: 1.66,
      dofFocus: { x: 0.095, y: 0.633, rx: 0.14, ry: 0.16 },
      walkTarget: { x: 0.268, y: 0.785 },
      label: { zh: '书桌精装书', en: 'Desk Book' },
      hint: { zh: '翻阅藏书志', en: 'Open Reading Log' },
    },
    vinylPlayer: {
      id: 'vinylPlayer',
      type: 'vinyl',
      pin: { x: 0.506, y: 0.432 },
      bbox: { x: 0.405, y: 0.39, w: 0.208, h: 0.092 },
      cameraTarget: { x: 0.506, y: 0.44 },
      cameraZoom: 1.82,
      dofFocus: { x: 0.506, y: 0.434, rx: 0.165, ry: 0.135 },
      walkTarget: { x: 0.506, y: 0.7 },
      label: { zh: '黑胶唱片机', en: 'Vinyl Console' },
      hint: { zh: '选碟与歌单', en: 'Turntable & Crate' },
    },
    filmProjector: {
      id: 'filmProjector',
      type: 'projector',
      pin: { x: 0.875, y: 0.435 },
      bbox: { x: 0.839713, y: 0.217853, w: 0.149522, h: 0.315622 },
      cameraTarget: { x: 0.835, y: 0.395 },
      cameraZoom: 1.68,
      dofFocus: { x: 0.895, y: 0.375, rx: 0.155, ry: 0.235 },
      walkTarget: { x: 0.745, y: 0.745 },
      label: { zh: '16mm 放映机', en: '16mm Projector' },
      hint: { zh: '装片与观影', en: 'Load Film Reel' },
    },
    poster1: {
      id: 'poster1',
      type: 'poster',
      posterIndex: 0,
      pin: { x: 0.396232, y: 0.225824 },
      bbox: { x: 0.34689, y: 0.105207, w: 0.098684, h: 0.241233 },
      cameraTarget: { x: 0.396232, y: 0.23 },
      cameraZoom: 1.92,
      dofFocus: { x: 0.396232, y: 0.226, rx: 0.105, ry: 0.195 },
      walkTarget: { x: 0.396, y: 0.695 },
      label: { zh: '海报 · 关于我', en: 'Poster · About' },
      hint: { zh: '身份与社媒', en: 'Identity & Links' },
    },
    poster2: {
      id: 'poster2',
      type: 'poster',
      posterIndex: 1,
      pin: { x: 0.520634, y: 0.225824 },
      bbox: { x: 0.470694, y: 0.105207, w: 0.09988, h: 0.241233 },
      cameraTarget: { x: 0.520634, y: 0.23 },
      cameraZoom: 1.92,
      dofFocus: { x: 0.520634, y: 0.226, rx: 0.105, ry: 0.195 },
      walkTarget: { x: 0.52, y: 0.695 },
      label: { zh: '海报 · 简语', en: 'Poster · Notes' },
      hint: { zh: '工程与审美', en: 'Craft & Notes' },
    },
    poster3: {
      id: 'poster3',
      type: 'poster',
      posterIndex: 2,
      pin: { x: 0.646232, y: 0.225824 },
      bbox: { x: 0.596292, y: 0.105207, w: 0.09988, h: 0.241233 },
      cameraTarget: { x: 0.646232, y: 0.23 },
      cameraZoom: 1.92,
      dofFocus: { x: 0.646232, y: 0.226, rx: 0.105, ry: 0.195 },
      walkTarget: { x: 0.646, y: 0.695 },
      label: { zh: '海报 · 导览', en: 'Poster · Atlas' },
      hint: { zh: '全站索引', en: 'Site Index' },
    },
  },
};

let cachedAssets: AtelierResolvedAssets | null = null;

/**
 * Resolve all 01 Atelier raster assets via `assetUrl()` (no base64, BASE_URL-safe).
 */
export function getAtelierAssets(): AtelierResolvedAssets {
  if (cachedAssets) return cachedAssets;
  const m = ASSET_MANIFEST.atelier;
  cachedAssets = {
    roomDay: assetUrl(m.roomDay),
    roomNight: assetUrl(m.roomNight),
    alexIdle: assetUrl(m.alexIdle),
    alexWalkRight: assetUrl(m.alexWalkRight),
    posters: {
      poster1: assetUrl(m.posters.poster1),
      poster2: assetUrl(m.posters.poster2),
      poster3: assetUrl(m.posters.poster3),
    },
    covers: {
      cover1: assetUrl(m.covers.cover1),
      cover2: assetUrl(m.covers.cover2),
      cover3: assetUrl(m.covers.cover3),
      cover4: assetUrl(m.covers.cover4),
    },
  };
  return cachedAssets;
}

export const ATELIER_CHAPTER_DIRECTORY: ReadonlyArray<{
  code: string;
  secId: ChapterId;
  name: BilingualText;
  desc: BilingualText;
}> = [
  {
    code: '00',
    secId: 'top',
    name: { zh: '开场', en: 'Boot' },
    desc: {
      zh: '从开场光影推轨进入立体书房',
      en: 'Step through the opening sequence into the study',
    },
  },
  {
    code: '01',
    secId: 'sec-home',
    name: { zh: '概览', en: 'Overview' },
    desc: {
      zh: '漫游书房，翻阅藏书、听黑胶或放映 16mm 电影',
      en: 'Walk the study, read bound books, spin records or screen 16mm film',
    },
  },
  {
    code: '02',
    secId: 'sec-blog',
    name: { zh: '博客', en: 'Blog' },
    desc: {
      zh: '阅读分布式系统、交互设计与工程随笔',
      en: 'Longform essays on distributed systems, motion and craft',
    },
  },
  {
    code: '03',
    secId: 'sec-projects',
    name: { zh: '项目', en: 'Projects' },
    desc: {
      zh: '精选实时图形作品、开发工具与交互实验',
      en: 'Selected real-time graphics, creative tools and prototypes',
    },
  },
  {
    code: '04',
    secId: 'sec-life',
    name: { zh: '足迹', en: 'Footprints' },
    desc: {
      zh: '转动 3D 地球与 2D 舆图，沿航线浏览城市记忆',
      en: 'Rotate the 3D globe and trace journeys across cities',
    },
  },
  {
    code: '05',
    secId: 'sec-journey',
    name: { zh: '经历', en: 'Journey' },
    desc: {
      zh: '沿山野长卷关卡回顾职业里程碑与成长轨迹',
      en: 'Follow the mountain scroll through career milestones',
    },
  },
];

export const ATELIER_POSTER_LABELS: readonly [BilingualText, BilingualText, BilingualText] = [
  { zh: '关于我', en: 'Profile' },
  { zh: '简语', en: 'Notes' },
  { zh: '导览', en: 'Index' },
];

export const ATELIER_I18N: {
  ui: Record<SiteLang, AtelierUiCopy>;
  posters: [PosterProfileData, PosterNotesData, PosterAtlasData];
  books: AtelierBookItem[];
  vinyls: AtelierVinylTrack[];
  films: AtelierFilmItem[];
} = {
  ui: {
    zh: {
      brandCode: '01 ATELIER',
      brandSub: '沉浸书房',
      bootEyebrow: '000 BOOT · 序幕门厅',
      bootTitle: '暖木书房 · 01 概览',
      bootLead: '向下轻滑滚轮，沿落地窗斜光推轨步入立体书房',
      bootAction: '步入书房',
      bootHint: '下滑推轨进入 · 随时上滑返回门厅',
      moodDay: '日光',
      moodDusk: '黄昏',
      moodNight: '星夜',
      soundOn: '音效开',
      soundOff: '已静音',
      dofOn: '景深开',
      dofOff: '景深关',
      langSwitch: 'EN',
      navBook: '藏书',
      navVinyl: '黑胶',
      navProjector: '放映机',
      navPosters: '海报',
      navReset: '全景',
      close: '返回书房',
      scrollTip: '滚轮、方向键或滑动翻页',
      floorHint: '点击地毯走动，点画框或物件探索',
      mobilePanHint: '左右滑动环顾书房，轻点地毯走动',
      copiedEmail: '邮箱已复制到剪贴板',
      copyEmail: '复制邮箱',
      openExternal: '访问主页',
      railBoot: '门厅',
      railRoom: '全景',
      railBook: '藏书',
      railVinyl: '黑胶',
      railProjector: '放映',
      railPosters: '海报',
      bookCoverSub: '布面精装藏书志 · 六册批注',
      bookCoverPrompt: '点击或向下滚动翻开书页',
      bookPrev: '上一页',
      bookNext: '下一页',
      bookPageLabel: '第 {n} / {total} 册',
      bookSoundTag: '拟真翻书声',
      vinylHeading: '胡桃木黑胶唱盘',
      vinylSub: '33⅓ RPM 直驱唱盘 · 示范曲与本地音频',
      vinylDrop: '放碟落针',
      vinylPause: '暂停唱盘',
      vinylResume: '继续播放',
      vinylEject: '抬臂收碟',
      vinylNext: '下一首',
      vinylCrackle: '底噪',
      vinylImportBtn: '导入歌单或音频',
      vinylImportClose: '收起导入',
      vinylImportHelp:
        '导入 Apple Music、网易云、CSV 或 M3U 歌单。歌单仅保留曲目清单，播放请选取有权使用的本地音频。',
      vinylImportPlaceholder:
        '在此粘贴歌单文本（XML / JSON / CSV / M3U / TSV），或点击下方按钮载入文件与示例……',
      vinylChooseFile: '选择歌单或音频文件',
      vinylParseBtn: '解析并加入唱箱',
      vinylSampleApple: '载入 Apple Music 示例',
      vinylSampleNetease: '载入网易云 JSON 示例',
      vinylSampleCsv: '载入 CSV 示例',
      vinylSampleM3u: '载入 M3U8 示例',
      vinylImportedCount: '已导入 {count} 首曲目（{format}）',
      vinylImportError: '未能识别该歌单内容，请检查格式或尝试上方示例。',
      vinylCrateTitle: '唱片封套架',
      vinylPlaylistTitle: '当前播放列表',
      vinylLocalBadge: '本地音频',
      vinylSynthBadge: '合成示范',
      vinylStatusIdle: '待机 · 选择唱片放碟落针',
      vinylStatusDropping: '正在放碟并落下黄铜唱臂……',
      vinylStatusPlaying: '33⅓ RPM 正在播放',
      vinylStatusPaused: '唱臂已悬停暂停',
      projHeading: '复古 16mm 机械放映机',
      projSub: '16mm 光学传送 · 滚轮或滑动换片',
      projLoading: '穿片装卷中…',
      projPlaying: '24 FPS · 放映中',
      projPaused: '片门已暂停',
      projReload: '重新装片',
      projTogglePlay: '暂停 / 继续',
      projPrev: '上一部',
      projNext: '下一部',
      projClatter: '放映声',
      projIndexLabel: '卷号 {n} / {total}',
      posterHeading: '墙面策展画框',
      posterPrev: '上一幅',
      posterNext: '下一幅',
      posterCurrentBadge: '当前展厅',
      posterExploreChapter: '焦点预览',
      posterCopied: '已复制',
      posterScrollNote: '鼠标滚轮或方向键可在三幅画框间平滑切换',
      rendererFallbackNote: 'Canvas2D 兼容渲染',
      rendererWebglNote: 'WebGL GLSL 电影光影',
    },
    en: {
      brandCode: '01 ATELIER',
      brandSub: 'Virtual Study',
      bootEyebrow: '000 BOOT · ATELIER THRESHOLD',
      bootTitle: 'Warm Atelier · 01 Overview',
      bootLead: 'Scroll gently downward to dolly along sunlit shafts into the study',
      bootAction: 'Enter Atelier',
      bootHint: 'Scroll down to enter · Scroll up at top to return',
      moodDay: 'Daylight',
      moodDusk: 'Dusk',
      moodNight: 'Starlight',
      soundOn: 'Audio On',
      soundOff: 'Muted',
      dofOn: 'DoF On',
      dofOff: 'DoF Off',
      langSwitch: '中',
      navBook: 'Books',
      navVinyl: 'Vinyl',
      navProjector: 'Cinema',
      navPosters: 'Prints',
      navReset: 'Room',
      close: 'Back to Room',
      scrollTip: 'Scroll, arrows or swipe to turn',
      floorHint: 'Click the rug to walk · Choose a print or an object',
      mobilePanHint: 'Swipe to look around · Tap the rug to walk',
      copiedEmail: 'Email copied to clipboard',
      copyEmail: 'Copy Email',
      openExternal: 'Visit Profile',
      railBoot: 'Boot',
      railRoom: 'Room',
      railBook: 'Book',
      railVinyl: 'Vinyl',
      railProjector: 'Cinema',
      railPosters: 'Posters',
      bookCoverSub: 'Linen Hardcover Reading Log · Six Annotated Volumes',
      bookCoverPrompt: 'Click or scroll down to unfold the pages',
      bookPrev: 'Previous',
      bookNext: 'Next Page',
      bookPageLabel: 'Volume {n} of {total}',
      bookSoundTag: 'Paper foley',
      vinylHeading: 'Walnut Vinyl Console',
      vinylSub: '33⅓ RPM direct-drive · Studio demos & local audio',
      vinylDrop: 'Drop needle',
      vinylPause: 'Pause Platter',
      vinylResume: 'Resume Spin',
      vinylEject: 'Eject',
      vinylNext: 'Next',
      vinylCrackle: 'Crackle',
      vinylImportBtn: 'Import playlist or audio',
      vinylImportClose: 'Close import',
      vinylImportHelp:
        'Import Apple Music, NetEase, CSV or M3U track lists. Choose permitted local audio files for playback.',
      vinylImportPlaceholder:
        'Paste playlist text here (XML / JSON / CSV / M3U / TSV), or load a file or sample below...',
      vinylChooseFile: 'Choose Playlist or Audio',
      vinylParseBtn: 'Parse & Add to Crate',
      vinylSampleApple: 'Load Apple Music Sample',
      vinylSampleNetease: 'Load NetEase JSON Sample',
      vinylSampleCsv: 'Load CSV Sample',
      vinylSampleM3u: 'Load M3U8 Sample',
      vinylImportedCount: 'Imported {count} tracks ({format})',
      vinylImportError: 'Could not recognize playlist data. Check formatting or try a sample above.',
      vinylCrateTitle: 'Record sleeves',
      vinylPlaylistTitle: 'Active Queue',
      vinylLocalBadge: 'Local File',
      vinylSynthBadge: 'Synth demo',
      vinylStatusIdle: 'Idle · Choose a sleeve to place on platter',
      vinylStatusDropping: 'Sliding disc & lowering brass tonearm...',
      vinylStatusPlaying: '33⅓ RPM Now Spinning',
      vinylStatusPaused: 'Tonearm cued and paused',
      projHeading: 'Vintage 16mm Film Projector',
      projSub: '16mm optical transport · Scroll or swipe to change film',
      projLoading: 'Threading reel…',
      projPlaying: '24 FPS · Projecting',
      projPaused: 'Gate paused',
      projReload: 'Reload',
      projTogglePlay: 'Play / Pause',
      projPrev: 'Previous Film',
      projNext: 'Next Film',
      projClatter: 'Clatter',
      projIndexLabel: 'Reel {n} of {total}',
      posterHeading: 'Curated Wall Frames',
      posterPrev: 'Previous',
      posterNext: 'Next Frame',
      posterCurrentBadge: 'Active Chapter',
      posterExploreChapter: 'Preview Focus',
      posterCopied: 'Copied',
      posterScrollNote: 'Use mouse wheel or arrow keys to glide across all three frames',
      rendererFallbackNote: 'Canvas2D Compatibility',
      rendererWebglNote: 'WebGL GLSL Cinema Pipeline',
    },
  },

  posters: [
    {
      id: 'poster1',
      index: 0,
      badge: { zh: '画框 I · 身份与联络', en: 'Frame I · Identity & Links' },
      title: { zh: 'Chenyu Wang · 创意技术架构师', en: 'Chenyu Wang · Creative Technologist' },
      subtitle: {
        zh: '专注电影级 Web 图形、空间交互体验与克制优雅的系统设计。',
        en: 'Crafting cinema-grade web graphics, tactile spatial tools, and calm systems.',
      },
      bio: {
        zh: '游走于渲染管线与编辑排版的交界处。我相信好的数字空间应该像一间光线克制、触感温润的实体书房——每一次推轨、翻页与落针都有可感知的重量与回响。',
        en: 'Working at the seam of real-time graphics and editorial craft. Software should feel like a sunlit physical studio where every camera dolly, page turn, and stylus drop carries quiet weight.',
      },
      stats: [
        { k: { zh: '坐标', en: 'Based' }, v: { zh: '上海 · 远程协作', en: 'Shanghai · Remote' } },
        {
          k: { zh: '聚焦', en: 'Focus' },
          v: { zh: 'WebGL / 交互引擎 / 设计工程', en: 'WebGL / Motion / Design Eng' },
        },
        { k: { zh: '状态', en: 'Status' }, v: { zh: '开放精选合作', en: 'Open to Select Craft' } },
      ],
      email: 'chenyuw514@gmail.com',
      socials: [],
      accent: '#C9A46A',
    },
    {
      id: 'poster2',
      index: 1,
      badge: { zh: '画框 II · 工程与审美手记', en: 'Frame II · Engineering & Aesthetics' },
      title: { zh: '简语 · 光线、材质与克制', en: 'Notes · Light, Material & Restraint' },
      subtitle: {
        zh: '关于空间纵深、物理动效与宁静界面的四条工作室信条。',
        en: 'Four studio axioms on architectural depth, physical motion, and quiet interfaces.',
      },
      aphorisms: [
        {
          num: 'I',
          zh: '把复杂藏在着色器与弹簧阻尼背后，让用户只感受到丝滑与必然。',
          en: 'Hide complexity inside shaders and spring dampers so the surface feels inevitable.',
        },
        {
          num: 'II',
          zh: '拒绝无意义的装饰微光；每一束体积光都必须有真实的光源落点。',
          en: 'Refuse gratuitous glow; every volumetric ray must trace back to a real fixture.',
        },
        {
          num: 'III',
          zh: '滚动即运镜——让向下轻滑自然推进叙事，而非用按钮打断沉浸。',
          en: 'Scroll is cinematography—let downward momentum guide discovery without modal friction.',
        },
        {
          num: 'IV',
          zh: '声音是看不见的材质：纸页沙沙、唱针微噪与 16mm 哒哒声决定空间温度。',
          en: 'Sound is invisible texture: paper rustle, vinyl warmth, and 16mm shutter cadence shape presence.',
        },
      ],
      accent: '#567067',
    },
    {
      id: 'poster3',
      index: 2,
      badge: { zh: '画框 III · 全站内容导览', en: 'Frame III · Full Site Atlas' },
      title: { zh: '全站五章空间索引', en: 'Five-Chapter Site Atlas' },
      subtitle: {
        zh: '从这间立体书房出发，点击任意篇章直达 02 博客、03 项目、04 足迹与 05 鬼灭山野长卷。',
        en: 'From this sunlit study, click any chapter to glide directly to Essays, Works, Footprints, or the 4K Kimetsu Scroll.',
      },
      chapters: [
        {
          code: '01',
          name: { zh: '沉浸书房 · 概览', en: 'Virtual Atelier · Overview' },
          desc: {
            zh: '3D 光影漫游、藏书翻页、黑胶唱盘与 16mm 私人放映室',
            en: 'Sunlit study walk, hardcover reading log, vinyl console & 16mm cinema',
          },
          current: true,
        },
        {
          code: '02',
          name: { zh: '技术手札 · 博客', en: 'Field Notes · Essays' },
          desc: {
            zh: '着色器架构、字体排印与交互弹簧物理长文笔记',
            en: 'Longform writing on GLSL lighting, typography, and tactile physics',
          },
          current: false,
        },
        {
          code: '03',
          name: { zh: '精选项目 · 作品集', en: 'Selected Works · Projects' },
          desc: {
            zh: '实时图形引擎、创意开发工具与交互实验装置',
            en: 'Real-time engines, creative instruments, and interactive prototypes',
          },
          current: false,
        },
        {
          code: '04',
          name: { zh: '世界足迹 · 2D 舆图与 3D 地球仪', en: 'World Footprints · 2D Atlas & 3D Globe' },
          desc: {
            zh: '7 国 11 省交互舆图、可旋转 3D 地球仪、动画航线回放与旅行记忆归档',
            en: 'Interactive world atlas, rotatable 3D globe, animated route trajectories & travel journal',
          },
          current: false,
        },
        {
          code: '05',
          name: { zh: '鬼灭旅途 · 4K 山野长卷', en: 'Kimetsu Journey · 4K Mountain Scroll' },
          desc: {
            zh: '4K 大正青石山道电影长镜头、实时景深对焦、伊之助双交互与 2.35:1 电影谢幕',
            en: '4K Taisho mountain long take, live optical rack-focus, Inosuke dual VFX & 2.35:1 film credits',
          },
          current: false,
        },
      ],
      accent: '#8B6248',
    },
  ],

  books: [
    {
      id: 'alexander',
      year: '1979',
      title: { zh: '《建筑的永恒之道》', en: 'The Timeless Way of Building' },
      author: { zh: '克里斯托弗·亚历山大', en: 'Christopher Alexander' },
      tag: { zh: '建筑与空间模式', en: 'Architecture & Patterns' },
      note: {
        zh: '真正动人的空间从不是冰冷几何的堆砌，而是让人卸下防备的光线比例、木纹边界与尺度呼吸。构思这间书房时，我反复重读关于窗边斜光与角落庇护感的章节。',
        en: 'Spaces endure not through sterile symmetry, but through human proportions, daylight thresholds, and quiet alcoves. I revisited its chapters on sunlit corners while staging this study.',
      },
      quote: {
        zh: '“有一种无名特质，是每一处富有生命力的建筑与城镇共同的根基。”',
        en: '“There is one timeless way of building. It is thousands of years old, and the same today as it has always been.”',
      },
      palette: ['#C9A46A', '#4D5E55', '#EFE7D8'],
      plateKind: 'arch',
    },
    {
      id: 'tanizaki',
      year: '1933',
      title: { zh: '《阴翳礼赞》', en: 'In Praise of Shadows' },
      author: { zh: '谷崎润一郎', en: 'Junichiro Tanizaki' },
      tag: { zh: '光影美学', en: 'Aesthetics of Light' },
      note: {
        zh: '现代屏幕常常过曝得刺眼，而真正的电影质感恰恰诞生在被约束的暗部里——让台灯暖光只照亮桌角一小片木纹，其余留给克制的余韵与阴影层次。',
        en: 'Modern screens often over-illuminate everything. Cinema lives in restrained shadow—letting a tungsten lamp kiss only the corner of walnut timber while the room breathes in depth.',
      },
      quote: {
        zh: '“美，不存在于物体之中，而存在于物与物产生的阴翳波纹和明暗之间。”',
        en: '“Beauty lies not in the thing itself, but in the patterns of shadows and subtle light between one thing and another.”',
      },
      palette: ['#322823', '#D6A156', '#ECE3D3'],
      plateKind: 'shoji',
    },
    {
      id: 'norman',
      year: '1988',
      title: { zh: '《设计心理学》', en: 'The Design of Everyday Things' },
      author: { zh: '唐·诺曼', en: 'Don Norman' },
      tag: { zh: '交互与示能', en: 'Interaction & Affordance' },
      note: {
        zh: '合上的布面精装书、等待落针的黑胶唱盘、装上胶卷才能转动的放映机——物理世界自带清晰的示能与反馈，把这种直觉带回网页，用户便不需要说明书。',
        en: 'A closed linen book, a resting brass tonearm, a film reel waiting to thread—physical affordances communicate effortlessly, removing the need for heavy UI instructions.',
      },
      quote: {
        zh: '“好的设计其实比差的设计更难察觉，因为它恰好贴合了人的心智模型。”',
        en: '“Good design is actually a lot harder to notice than poor design, in part because good designs fit our needs so well.”',
      },
      palette: ['#6E513B', '#C9A46A', '#F2E9DB'],
      plateKind: 'compass',
    },
    {
      id: 'calvino',
      year: '1972',
      title: { zh: '《看不见的城市》', en: 'Invisible Cities' },
      author: { zh: '伊塔洛·卡尔维诺', en: 'Italo Calvino' },
      tag: { zh: '文学与空间想象', en: 'Spatial Literature' },
      note: {
        zh: '每一座被讲述的城市，其实都是记忆与视角的微缩剧场。个人主页亦如此：它不是履历表单，而是一座允许来访者用脚步丈量光影与兴趣的微型建筑。',
        en: 'Every imagined city is a miniature theater of memory and perspective. A personal homepage can be the same—an inhabitable room rather than a flat resume sheet.',
      },
      quote: {
        zh: '“城市就像梦境，凡是可以想象的，都可以被建造出来。”',
        en: '“Cities, like dreams, are made of desires and fears, even if the thread of their discourse is secret.”',
      },
      palette: ['#3B4C59', '#D1A061', '#EFE6D7'],
      plateKind: 'colonnade',
    },
    {
      id: 'tarkovsky',
      year: '1986',
      title: { zh: '《雕刻时光》', en: 'Sculpting in Time' },
      author: { zh: '安德烈·塔可夫斯基', en: 'Andrei Tarkovsky' },
      tag: { zh: '电影节奏', en: 'Cinema & Rhythm' },
      note: {
        zh: '电影的本质不是画面切换速度，而是时间在镜头里的流动密度。推轨缓入、浅景深呼吸与细微空气尘埃，共同赋予静态画面可触摸的时间感。',
        en: 'Cinema is not rapid cutting; it is the density of time flowing inside the frame. Slow dolly movement, rack-focus breath, and drifting dust give stillness tactile duration.',
      },
      quote: {
        zh: '“节奏不是剪辑出来的，而是源自镜头内部时间本身的压力。”',
        en: '“Rhythm is not the metrical sequence of pieces; what makes it is the time-thrust within the frames.”',
      },
      palette: ['#4E443B', '#B88D56', '#ECE3D5'],
      plateKind: 'cinema',
    },
    {
      id: 'bringhurst',
      year: '1992',
      title: { zh: '《字体排印的要素》', en: 'The Elements of Typographic Style' },
      author: { zh: '罗伯特·布林赫斯特', en: 'Robert Bringhurst' },
      tag: { zh: '排版与比例', en: 'Typography & Proportion' },
      note: {
        zh: '字距、行宽与页边留白决定了文字的呼吸节奏。当字体比例足够诚实、克制且清晰，页面不需要喧哗的特效就能传递经得起久看的典雅。',
        en: 'Measure, leading, and page margins govern the breathing rhythm of reading. Honest proportions let a page hold timeless authority without shouting.',
      },
      quote: {
        zh: '“排印的使命，在于表彰内容、赋予语言清晰的视觉秩序。”',
        en: '“Typography exists to honor content.”',
      },
      palette: ['#7B4B3A', '#C9A46A', '#F3ECE0'],
      plateKind: 'grid',
    },
  ],

  vinyls: [
    {
      id: 'rhodes-sunday',
      title: { zh: '周日晨光 · 电钢琴小品', en: 'Sunday Morning Rhodes' },
      artist: { zh: 'Atelier Trio', en: 'Atelier Trio' },
      album: { zh: 'Sunlit Walnut Sessions', en: 'Sunlit Walnut Sessions' },
      year: '2024',
      bpm: 78,
      durationSec: 168,
      preset: 'rhodes',
      sleevePalette: ['#E7D6BE', '#B87643', '#2A201A'],
      labelColor: '#C98A4B',
      pattern: 'sun',
    },
    {
      id: 'kyoto-cedar',
      title: { zh: '京都雪松与雨檐', en: 'Kyoto Rain & Cedar' },
      artist: { zh: 'Haruki Endo', en: 'Haruki Endo' },
      album: { zh: 'Timber & Mist EP', en: 'Timber & Mist EP' },
      year: '2023',
      bpm: 72,
      durationSec: 184,
      preset: 'kyoto',
      sleevePalette: ['#D4DDD6', '#466159', '#202A27'],
      labelColor: '#56786D',
      pattern: 'rain',
    },
    {
      id: 'midnight-tape',
      title: { zh: '午夜磁带回环', en: 'Midnight Tape Loop' },
      artist: { zh: 'Nocturne Press', en: 'Nocturne Press' },
      album: { zh: 'Late Desk 33⅓', en: 'Late Desk 33⅓' },
      year: '2025',
      bpm: 84,
      durationSec: 156,
      preset: 'lofi',
      sleevePalette: ['#232A3A', '#D69F58', '#EAE0CE'],
      labelColor: '#C8924C',
      pattern: 'rings',
    },
    {
      id: 'velvet-waltz',
      title: { zh: '绒幕放映室圆舞曲', en: 'Velvet Projector Suite' },
      artist: { zh: 'Claire & Ensemble', en: 'Claire & Ensemble' },
      album: { zh: '16mm Chamber Works', en: '16mm Chamber Works' },
      year: '2022',
      bpm: 68,
      durationSec: 192,
      preset: 'waltz',
      sleevePalette: ['#3A2724', '#C48A5A', '#F1E6D6'],
      labelColor: '#9E5644',
      pattern: 'arc',
    },
  ],

  films: [
    {
      id: 'mood-for-love',
      title: { zh: '《花样年华》', en: 'In the Mood for Love' },
      director: { zh: '王家卫', en: 'Wong Kar-wai' },
      year: '2000',
      runtime: '98 min',
      stock: '35mm / 1.66:1',
      note: {
        zh: '杜可风的暖琥珀光影与克制构图，把狭窄楼道拍成了流动的油画。每一次慢镜头与擦肩，都是色彩与留白的极致示范。',
        en: 'Christopher Doyle’s amber tungsten palette turns tight corridors into living oil paintings—an enduring study in color restraint and framed longing.',
      },
      palette: ['#5C1D1B', '#D49247', '#191210'],
      motif: 'corridor',
    },
    {
      id: 'paris-texas',
      title: { zh: '《德州巴黎》', en: 'Paris, Texas' },
      director: { zh: '维姆·文德斯', en: 'Wim Wenders' },
      year: '1984',
      runtime: '145 min',
      stock: '35mm / 1.66:1',
      note: {
        zh: '罗比·穆勒用公路霓虹、炙热红绿互补色与滑棒吉他，雕刻出孤独却温热的美国西部诗篇。',
        en: 'Robby Muller’s emerald-and-crimson motel light and Ry Cooder’s slide guitar carve a warm, solitary highway elegy.',
      },
      palette: ['#1D473C', '#C94E3A', '#1A1E1D'],
      motif: 'horizon',
    },
    {
      id: 'la-la-land',
      title: { zh: '《爱乐之城》', en: 'La La Land' },
      director: { zh: '达米恩·查泽雷', en: 'Damien Chazelle' },
      year: '2016',
      runtime: '128 min',
      stock: 'CinemaScope 2.55:1',
      note: {
        zh: '暮蓝山丘、舞台追光与老胶片颗粒交织出献给创作者的浪漫情书——证明技术调度也能饱含温度。',
        en: 'Twilight cobalt hills, theatrical spotlights, and celluloid grain weave a kinetic love letter to dreamers and craftspeople.',
      },
      palette: ['#222D54', '#DFAC54', '#141729'],
      motif: 'twilight',
    },
    {
      id: 'grand-budapest',
      title: { zh: '《布达佩斯大饭店》', en: 'The Grand Budapest Hotel' },
      director: { zh: '韦斯·安德森', en: 'Wes Anderson' },
      year: '2014',
      runtime: '99 min',
      stock: '1.37:1 / 1.85:1',
      note: {
        zh: '精密如微缩模型般的轴线调度与糖果粉暖木色调，把叙事嵌在层层画幅变换的精巧盒景之中。',
        en: 'Clockwork axial staging, warm plaster pastels, and shifting aspect ratios transform storytelling into a handcrafted diorama.',
      },
      palette: ['#9D5D66', '#E4BE88', '#2C1F22'],
      motif: 'facade',
    },
    {
      id: 'blade-runner-2049',
      title: { zh: '《银翼杀手 2049》', en: 'Blade Runner 2049' },
      director: { zh: '丹尼斯·维伦纽瓦', en: 'Denis Villeneuve' },
      year: '2017',
      runtime: '164 min',
      stock: '2.39:1 Digital / Anamorphic',
      note: {
        zh: '罗杰·迪金斯的体积光与水波倒影证明：当单一主光源拥有清晰几何轨迹时，整个空间都会产生雕塑般的呼吸感。',
        en: 'Roger Deakins’s sculptural volumetric shafts and caustic ripples prove that disciplined single-source light makes architecture feel alive.',
      },
      palette: ['#A65E2E', '#2B3A42', '#171311'],
      motif: 'monolith',
    },
    {
      id: 'before-sunrise',
      title: { zh: '《爱在黎明破晓前》', en: 'Before Sunrise' },
      director: { zh: '理查德·林克莱特', en: 'Richard Linklater' },
      year: '1995',
      runtime: '101 min',
      stock: '35mm / 1.85:1',
      note: {
        zh: '维也纳唱片店试听室、有轨电车与清晨石板街——用最克制的双人漫步对话，留下最绵长的电影余韵。',
        en: 'A Vienna listening booth, evening trams, and cobbles at dawn—proving unhurried conversation and soft European streetlamps are timeless cinema.',
      },
      palette: ['#4D3B32', '#D7A86A', '#1E1815'],
      motif: 'tram',
    },
  ],
};

function resolveCuratedArtSlot(slot: string): string | null {
  const assets = getAtelierAssets();
  if (slot === 'cover1') return assets.covers.cover1;
  if (slot === 'cover2') return assets.covers.cover2;
  if (slot === 'cover3') return assets.covers.cover3;
  if (slot === 'cover4') return assets.covers.cover4;
  if (slot === 'poster1') return assets.posters.poster1;
  if (slot === 'poster2') return assets.posters.poster2;
  if (slot === 'poster3') return assets.posters.poster3;
  return null;
}

export const ATELIER_ART = {
  bookPlateSVG(book: AtelierBookItem): string {
    const [c1, c2, c3] = book.palette;
    let body = '';
    if (book.plateKind === 'arch') {
      body = `
        <rect x="44" y="54" width="172" height="212" rx="86" fill="${c2}" opacity="0.16"/>
        <path d="M72 266 V142 A58 58 0 0 1 188 142 V266 Z" fill="${c2}" opacity="0.88"/>
        <circle cx="130" cy="126" r="24" fill="${c1}"/>
        <path d="M72 222 H188 M104 142 V266 M156 142 V266" stroke="${c3}" stroke-width="1.6" opacity="0.65"/>`;
    } else if (book.plateKind === 'shoji') {
      body = `
        <rect x="44" y="48" width="172" height="224" fill="${c1}"/>
        <rect x="58" y="62" width="144" height="196" fill="${c3}" opacity="0.12"/>
        <polygon points="58,62 174,62 128,258 58,258" fill="${c2}" opacity="0.72"/>
        <g stroke="${c1}" stroke-width="4">
          <line x1="58" y1="112" x2="202" y2="112"/><line x1="58" y1="162" x2="202" y2="162"/><line x1="58" y1="212" x2="202" y2="212"/>
          <line x1="106" y1="62" x2="106" y2="258"/><line x1="154" y1="62" x2="154" y2="258"/>
        </g>`;
    } else if (book.plateKind === 'compass') {
      body = `
        <circle cx="130" cy="160" r="82" fill="none" stroke="${c1}" stroke-width="2" stroke-dasharray="4 5"/>
        <circle cx="130" cy="160" r="56" fill="${c2}" opacity="0.22" stroke="${c2}" stroke-width="2"/>
        <line x1="130" y1="74" x2="86" y2="236" stroke="${c1}" stroke-width="4" stroke-linecap="round"/>
        <line x1="130" y1="74" x2="174" y2="236" stroke="${c1}" stroke-width="4" stroke-linecap="round"/>
        <circle cx="130" cy="74" r="9" fill="${c2}" stroke="${c1}" stroke-width="2.5"/>
        <path d="M98 188 Q130 202 162 188" fill="none" stroke="${c2}" stroke-width="2.5"/>`;
    } else if (book.plateKind === 'colonnade') {
      body = `
        <rect x="38" y="54" width="184" height="212" fill="${c1}"/>
        <circle cx="176" cy="102" r="22" fill="${c2}" opacity="0.92"/>
        <path d="M38 198 H222 V266 H38 Z" fill="#222C34" opacity="0.72"/>
        <g fill="${c3}" opacity="0.88">
          <rect x="58" y="138" width="12" height="60"/><rect x="92" y="138" width="12" height="60"/>
          <rect x="126" y="138" width="12" height="60"/><rect x="160" y="138" width="12" height="60"/>
          <rect x="194" y="138" width="12" height="60"/>
          <rect x="52" y="128" width="160" height="10"/>
        </g>
        <g stroke="${c2}" stroke-width="1.5" opacity="0.45">
          <line x1="60" y1="214" x2="200" y2="214"/><line x1="78" y1="228" x2="188" y2="228"/><line x1="94" y1="242" x2="172" y2="242"/>
        </g>`;
    } else if (book.plateKind === 'cinema') {
      body = `
        <rect x="44" y="56" width="172" height="208" fill="${c1}"/>
        <rect x="66" y="78" width="128" height="84" fill="${c2}" opacity="0.82"/>
        <rect x="66" y="176" width="128" height="66" fill="${c3}" opacity="0.18"/>
        <circle cx="130" cy="120" r="24" fill="none" stroke="${c3}" stroke-width="2"/>
        <circle cx="130" cy="120" r="10" fill="${c3}" opacity="0.8"/>
        <g fill="${c3}" opacity="0.72">
          <rect x="50" y="72" width="8" height="12" rx="1.5"/><rect x="50" y="102" width="8" height="12" rx="1.5"/>
          <rect x="50" y="132" width="8" height="12" rx="1.5"/><rect x="50" y="162" width="8" height="12" rx="1.5"/>
          <rect x="50" y="192" width="8" height="12" rx="1.5"/><rect x="50" y="222" width="8" height="12" rx="1.5"/>
          <rect x="202" y="72" width="8" height="12" rx="1.5"/><rect x="202" y="102" width="8" height="12" rx="1.5"/>
          <rect x="202" y="132" width="8" height="12" rx="1.5"/><rect x="202" y="162" width="8" height="12" rx="1.5"/>
          <rect x="202" y="192" width="8" height="12" rx="1.5"/><rect x="202" y="222" width="8" height="12" rx="1.5"/>
        </g>`;
    } else {
      body = `
        <rect x="44" y="52" width="172" height="216" fill="none" stroke="${c1}" stroke-width="1.5"/>
        <line x1="44" y1="52" x2="216" y2="268" stroke="${c2}" stroke-width="1.2" opacity="0.65"/>
        <line x1="216" y1="52" x2="44" y2="268" stroke="${c2}" stroke-width="1.2" opacity="0.65"/>
        <rect x="68" y="84" width="124" height="152" fill="${c1}" opacity="0.13" stroke="${c1}" stroke-width="1.5"/>
        <text x="130" y="176" text-anchor="middle" font-family="Georgia, serif" font-size="68" fill="${c1}" font-style="italic">Aa</text>`;
    }
    return `<svg viewBox="0 0 260 320" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="260" height="320" fill="${c3}"/>
      <rect x="14" y="14" width="232" height="292" fill="none" stroke="${c2}" stroke-opacity="0.35" stroke-width="1"/>
      ${body}
      <text x="130" y="294" text-anchor="middle" font-family="Georgia, serif" font-size="11" letter-spacing="2.5" fill="#6E5D4F">${book.year} · EX LIBRIS</text>
    </svg>`;
  },

  vinylSleeveSVG(album: AtelierVinylTrack): string {
    const [bg, acc, dark] = album.sleevePalette;
    let motif = '';
    if (album.pattern === 'sun') {
      motif = `<circle cx="90" cy="86" r="40" fill="${acc}"/><rect x="24" y="92" width="132" height="58" fill="${bg}" opacity="0.82"/><line x1="24" y1="92" x2="156" y2="92" stroke="${dark}" stroke-width="2"/>`;
    } else if (album.pattern === 'rain') {
      motif = `<rect x="28" y="28" width="124" height="124" fill="${acc}" opacity="0.22"/><g stroke="${acc}" stroke-width="2.2" stroke-linecap="round"><line x1="48" y1="34" x2="48" y2="144"/><line x1="70" y1="48" x2="70" y2="132"/><line x1="92" y1="30" x2="92" y2="148"/><line x1="114" y1="54" x2="114" y2="128"/><line x1="136" y1="38" x2="136" y2="140"/></g>`;
    } else if (album.pattern === 'rings') {
      motif = `<circle cx="90" cy="90" r="54" fill="none" stroke="${acc}" stroke-width="2"/><circle cx="90" cy="90" r="38" fill="none" stroke="${acc}" stroke-width="1.5" opacity="0.72"/><circle cx="90" cy="90" r="22" fill="${acc}" opacity="0.88"/>`;
    } else {
      motif = `<path d="M36 144 A54 54 0 0 1 144 144 Z" fill="${acc}" opacity="0.85"/><circle cx="90" cy="64" r="16" fill="${dark}" stroke="${acc}" stroke-width="2"/>`;
    }
    return `<svg viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="180" height="180" fill="${bg}"/>
      ${motif}
      <rect x="8" y="8" width="164" height="164" fill="none" stroke="${dark}" stroke-opacity="0.22" stroke-width="1"/>
    </svg>`;
  },

  filmPosterSVG(film: AtelierFilmItem): string {
    const [c1, c2, c3] = film.palette;
    let scene = '';
    if (film.motif === 'corridor') {
      scene = `
        <rect x="0" y="0" width="420" height="240" fill="${c3}"/>
        <polygon points="0,0 132,44 132,196 0,240" fill="${c1}"/>
        <polygon points="420,0 288,44 288,196 420,240" fill="${c1}" opacity="0.85"/>
        <rect x="132" y="44" width="156" height="152" fill="${c2}" opacity="0.24"/>
        <rect x="176" y="64" width="68" height="132" fill="${c2}" opacity="0.62"/>
        <ellipse cx="210" cy="48" rx="36" ry="12" fill="${c2}" opacity="0.9"/>`;
    } else if (film.motif === 'horizon') {
      scene = `
        <rect x="0" y="0" width="420" height="132" fill="${c1}"/>
        <rect x="0" y="132" width="420" height="108" fill="${c3}"/>
        <circle cx="298" cy="112" r="34" fill="${c2}"/>
        <polygon points="184,240 206,132 214,132 236,240" fill="${c2}" opacity="0.45"/>
        <line x1="0" y1="132" x2="420" y2="132" stroke="#F0DEC0" stroke-opacity="0.5" stroke-width="1.5"/>`;
    } else if (film.motif === 'twilight') {
      scene = `
        <rect x="0" y="0" width="420" height="240" fill="${c1}"/>
        <circle cx="96" cy="54" r="2.2" fill="#FFF3D4"/><circle cx="152" cy="36" r="1.8" fill="#FFF3D4"/>
        <circle cx="284" cy="48" r="2.4" fill="#FFF3D4"/><circle cx="344" cy="70" r="1.6" fill="#FFF3D4"/>
        <path d="M0 176 Q110 144 218 164 T420 156 V240 H0 Z" fill="${c3}"/>
        <rect x="206" y="72" width="5" height="118" fill="${c2}"/>
        <circle cx="208" cy="70" r="26" fill="${c2}" opacity="0.32"/><circle cx="208" cy="70" r="8" fill="#FFF3D2"/>`;
    } else if (film.motif === 'facade') {
      scene = `
        <rect x="0" y="0" width="420" height="240" fill="${c3}"/>
        <rect x="64" y="64" width="292" height="136" fill="${c1}"/>
        <polygon points="54,64 210,22 366,64" fill="${c2}" opacity="0.88"/>
        <g fill="#F4E8D6" opacity="0.82">
          <rect x="88" y="88" width="26" height="38" rx="13"/><rect x="136" y="88" width="26" height="38" rx="13"/>
          <rect x="197" y="84" width="26" height="44" rx="13"/><rect x="258" y="88" width="26" height="38" rx="13"/>
          <rect x="306" y="88" width="26" height="38" rx="13"/>
          <rect x="188" y="148" width="44" height="52" rx="22" fill="${c2}"/>
        </g>`;
    } else if (film.motif === 'monolith') {
      scene = `
        <rect x="0" y="0" width="420" height="240" fill="${c1}"/>
        <polygon points="0,0 264,0 132,240 0,240" fill="#E6A15C" opacity="0.28"/>
        <rect x="234" y="34" width="114" height="184" fill="${c2}"/>
        <rect x="66" y="164" width="354" height="76" fill="${c3}" opacity="0.68"/>
        <ellipse cx="168" cy="182" rx="11" ry="26" fill="${c3}"/>`;
    } else {
      scene = `
        <rect x="0" y="0" width="420" height="240" fill="${c3}"/>
        <rect x="0" y="0" width="420" height="148" fill="${c1}" opacity="0.88"/>
        <circle cx="116" cy="96" r="44" fill="${c2}" opacity="0.24"/><circle cx="116" cy="96" r="14" fill="${c2}"/>
        <rect x="164" y="92" width="166" height="62" rx="8" fill="${c2}" opacity="0.72"/>
        <rect x="182" y="106" width="34" height="26" fill="${c3}" opacity="0.65"/>
        <rect x="228" y="106" width="34" height="26" fill="${c3}" opacity="0.65"/>
        <rect x="274" y="106" width="34" height="26" fill="${c3}" opacity="0.65"/>
        <line x1="0" y1="168" x2="420" y2="168" stroke="${c2}" stroke-opacity="0.45" stroke-width="2"/>`;
    }
    return `<svg viewBox="0 0 420 240" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      ${scene}
      <rect x="10" y="10" width="400" height="220" fill="none" stroke="#F6E8D0" stroke-opacity="0.22" stroke-width="1"/>
    </svg>`;
  },

  bookPlateMarkup(book: AtelierBookItem): string {
    const map: Record<string, string> = {
      alexander: 'poster2',
      tanizaki: 'cover3',
      norman: 'poster1',
      calvino: 'cover1',
      tarkovsky: 'cover4',
      bringhurst: 'poster3',
    };
    const src = resolveCuratedArtSlot(map[book.id] || '');
    if (src) {
      return `<div class="book-plate-photo"><img class="curated-art-img" src="${src}" alt="" draggable="false" decoding="async" /><span class="plate-folio-mark">${book.year} · EX LIBRIS</span></div>`;
    }
    return this.bookPlateSVG(book);
  },

  vinylSleeveSrc(album: AtelierVinylTrack): string | null {
    const map: Record<string, string> = {
      'rhodes-sunday': 'cover1',
      'kyoto-cedar': 'cover4',
      'midnight-tape': 'cover2',
      'velvet-waltz': 'cover3',
    };
    return resolveCuratedArtSlot(map[album.id] || '');
  },

  vinylSleeveMarkup(album: AtelierVinylTrack): string {
    const src = this.vinylSleeveSrc(album);
    if (src) {
      return `<img class="curated-art-img sleeve-photo" src="${src}" alt="" draggable="false" decoding="async" />`;
    }
    return this.vinylSleeveSVG(album);
  },

  filmPosterMarkup(film: AtelierFilmItem): string {
    const map: Record<string, string> = {
      'mood-for-love': 'cover3',
      'paris-texas': 'cover4',
      'la-la-land': 'cover2',
      'grand-budapest': 'poster3',
      'blade-runner-2049': 'poster2',
      'before-sunrise': 'cover1',
    };
    const src = resolveCuratedArtSlot(map[film.id] || '');
    if (src) {
      return `<img class="curated-art-img film-still-photo" src="${src}" alt="" draggable="false" decoding="async" />`;
    }
    return this.filmPosterSVG(film);
  },
};
