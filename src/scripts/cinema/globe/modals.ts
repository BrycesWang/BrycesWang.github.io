/**
 * ACT 04: Root-mounted Trip Showcase, 60fps Animated 2D Anime Vlog Reel Player,
 * Full-Screen Lightbox (#life-lightbox), and Live Add/Edit Memory Studio (#life-trip-modal).
 */

import {
  GLOBE_HUBS,
  HUB_KEYWORDS,
  HUB_TO_TARGET,
  LIFE_CHINA_FOOTPRINTS,
  LIFE_COUNTRY_FOOTPRINTS,
  LIFE_FAMOUS_CITIES,
  LIFE_TRIPS,
  TRANSPORT_META,
  buildSceneSvg,
  type LifeTrip,
  type LifeTripPhoto,
  type LifeTripVideo,
  type LonLat,
  type TransportMode,
} from '../../../data/footprints';
import type { SiteLang } from '../../../data/site';
import { getSiteLang } from '../store';
import type { LifeMemoryEditorContext } from './types';

interface ModalCopy {
  kickerResNow: string;
  kickerResPast: string;
  kickerTrip: string;
  kickerNew: string;
  replayMapBtn: string;
  closeLabel: string;
  tagTime: string;
  tagPeople: string;
  tagTransport: string;
  tagOrigin: string;
  tagDest: string;
  tabStory: string;
  tabVideo: string;
  tabEdit: string;
  storyHead: string;
  quickEditBtn: string;
  galleryHead: string;
  galleryHint: (n: number) => string;
  uploadedBadge: string;
  illustratedBadge: string;
  vlogHead: string;
  vlogPlay: string;
  vlogPause: string;
  vlogAudioOn: string;
  vlogAudioOff: string;
  userVideosHead: string;
  noUserVideos: string;
  addVideoShortcut: string;
  editModeBanner: (t: string) => string;
  addModeBanner: (dest: string) => string;
  switchToNewBtn: string;
  switchToEditBtn: string;
  reqBadge: string;
  fTime: string;
  fTimePh: string;
  fPeople: string;
  fPeoplePh: string;
  fPeopleCount: string;
  fPeopleCustomPh: string;
  fPeopleMapPreview: (n: number) => string;
  peopleUnit: (n: number) => string;
  fTransport: string;
  fOrigin: string;
  fOriginPh: string;
  fDest: string;
  fDestPh: string;
  fTitle: string;
  fTitlePh: string;
  fDesc: string;
  fDescPh: string;
  fTags: string;
  fTagsPh: string;
  fUploadPhotos: string;
  fUploadPhotosHint: string;
  fUploadVideos: string;
  fUploadVideosHint: string;
  btnPickPhotos: string;
  btnPickVideos: string;
  btnSave: string;
  btnCancel: string;
  validationErr: (fields: string[]) => string;
  savedToast: string;
  footTip: string;
  footCount: (p: number, v: number) => string;
  lbPrev: string;
  lbNext: string;
  lbClose: string;
}

const I18N: Record<SiteLang, ModalCopy> = {
  zh: {
    kickerResNow: '现居档案 · CURRENT RESIDENCE',
    kickerResPast: '曾居档案 · PAST RESIDENCE',
    kickerTrip: '足迹游记 · TRAVEL DOSSIER',
    kickerNew: '新建足迹 · NEW TRAVEL MEMORY',
    replayMapBtn: '▶ 在地图上单独演示本程动画',
    closeLabel: '关闭窗口 (ESC)',
    tagTime: '日 时间',
    tagPeople: '人 人物',
    tagTransport: 'HSR 交通方式',
    tagOrigin: '↗ 起始地址',
    tagDest: '◎ 目的地址',
    tabStory: '游记与图集',
    tabVideo: '旅拍视频',
    tabEdit: '＋ 编辑 / 新增记录',
    storyHead: '行程手记与标签',
    quickEditBtn: '稿 编辑记录 / 上传照片视频',
    galleryHead: '胶片与实拍图集（点击放大全屏预览）',
    galleryHint: (n) => `共 ${n} 张画面 · 点击进入灯箱`,
    uploadedBadge: '实拍上传',
    illustratedBadge: '手绘胶片',
    vlogHead: '60fps 二次元手绘旅拍短片',
    vlogPlay: '▶ 播放',
    vlogPause: '⏸ 暂停',
    vlogAudioOn: '♪ 氛围音开',
    vlogAudioOff: '× 氛围音关',
    userVideosHead: '用户上传的实拍旅拍视频',
    noUserVideos:
      '暂未上传本地视频。可切换至「＋ 编辑 / 新增记录」标签页添加 MP4 / WebM 旅拍视频，支持即时播放。',
    addVideoShortcut: '＋ 去上传本地视频',
    editModeBanner: (t) => `正在编辑行程：${t}`,
    addModeBanner: (dest) => (dest ? `正在为「${dest}」创建全新足迹记录` : '正在创建一条全新世界足迹记录'),
    switchToNewBtn: '＋ 改为新增全新记录',
    switchToEditBtn: '↩ 返回编辑当前行程',
    reqBadge: '* 必填',
    fTime: '时间（旅行或居住日期）',
    fTimePh: '例：2025.04.01 — 2025.04.06',
    fPeople: '人物（同行者描述）',
    fPeoplePh: '例：与挚友林岚、阿哲同行 · 3人',
    fPeopleCount: '同行人数（不设上限，地图上最多同屏显示 6 位二次元小人，超出自动附 +N 徽章）',
    fPeopleCustomPh: '自定义人数（如 8、12…）',
    fPeopleMapPreview: (n) =>
      n > 6
        ? `不设上限 · 地图上同屏跳动 6 位二次元小人，并附「+${n - 6}」徽章（共 ${n} 人）`
        : `地图上将直接跳动 ${n} 位二次元小人`,
    peopleUnit: (n) => `${n}人`,
    fTransport: '交通方式（决定地图轨迹动画载具）',
    fOrigin: '起始地址',
    fOriginPh: '例：上海虹桥 / 北京首都机场',
    fDest: '目的地址',
    fDestPh: '例：日本 · 京都市 / 冰岛 · 雷克雅未克',
    fTitle: '行程标题（选填）',
    fTitlePh: '例：春樱京都 · 哲学之道漫步',
    fDesc: '旅行 / 生活描述（选填）',
    fDescPh: '写下这座城市的风声、气味、街角咖啡馆，或与同行伙伴的珍贵片段…',
    fTags: '自定义标签（选填，空格或逗号分隔）',
    fTagsPh: '例：#春日赏樱 #35mm胶片 #漫游手记',
    fUploadPhotos: '◉ 添加本地图集照片（支持多选）',
    fUploadPhotosHint: '即时预览缩略图并加入灯箱图集',
    fUploadVideos: '映 添加本地视频（MP4 / WebM）',
    fUploadVideosHint: '将在「旅拍视频」页提供原生播放器',
    btnPickPhotos: '选择照片文件',
    btnPickVideos: '选择视频文件',
    btnSave: '✦ 保存并同步到世界地图',
    btnCancel: '取消',
    validationErr: (fields) => `请完整填写以下必填标签：${fields.join('、')}`,
    savedToast: '✦ 已保存并同步至世界足迹舆图与二次元轨迹动画！',
    footTip: '点击右上角「单独演示」可在世界地图上观看载具与小人抵达庆祝动画',
    footCount: (p, v) => `${p} 张图集 · ${v} 段视频`,
    lbPrev: '上一张',
    lbNext: '下一张',
    lbClose: '关闭灯箱 (ESC)',
  },
  en: {
    kickerResNow: 'CURRENT RESIDENCE · ARCHIVE',
    kickerResPast: 'PAST RESIDENCE · ARCHIVE',
    kickerTrip: 'TRAVEL DOSSIER · MEMORY',
    kickerNew: 'NEW ENTRY · FOOTPRINT STUDIO',
    replayMapBtn: '▶ Replay Solo Animation on Map',
    closeLabel: 'Close Modal (ESC)',
    tagTime: '日 Time',
    tagPeople: '人 Companions',
    tagTransport: 'HSR Transport',
    tagOrigin: '↗ Origin',
    tagDest: '◎ Destination',
    tabStory: 'Story & Gallery',
    tabVideo: 'Vlog Reel',
    tabEdit: '＋ Edit / Add Memory',
    storyHead: 'Field Notes & Curated Tags',
    quickEditBtn: '稿 Edit or Upload Media',
    galleryHead: 'Illustrated & Uploaded Photo Gallery (Click to Enlarge)',
    galleryHint: (n) => `${n} Frames · Click to open Lightbox`,
    uploadedBadge: 'UPLOADED',
    illustratedBadge: '35MM ART',
    vlogHead: '60fps 2D Anime Travelogue Short-Film',
    vlogPlay: '▶ Play',
    vlogPause: '⏸ Pause',
    vlogAudioOn: '♪ Ambient On',
    vlogAudioOff: '× Ambient Off',
    userVideosHead: 'Uploaded Local Travel Videos',
    noUserVideos:
      'No local videos attached yet. Open the “＋ Edit / Add Memory” tab to attach MP4 / WebM clips with instant playback.',
    addVideoShortcut: '＋ Upload Local Video',
    editModeBanner: (t) => `Editing Trip: ${t}`,
    addModeBanner: (dest) =>
      dest ? `Creating a new memory for "${dest}"` : 'Creating a brand-new world footprint memory',
    switchToNewBtn: '＋ Switch to Brand-New Trip',
    switchToEditBtn: '↩ Back to Editing Current Trip',
    reqBadge: '* REQUIRED',
    fTime: 'Time (Dates / Period)',
    fTimePh: 'e.g. 2025.04.01 — 2025.04.06',
    fPeople: 'Companions (Who joined)',
    fPeoplePh: 'e.g. With friends Lin Lan & A-Zhe · 3 people',
    fPeopleCount:
      'Group Size (unlimited · shows up to 6 anime chibis on the map, with +N badge for more)',
    fPeopleCustomPh: 'Any number (e.g. 8, 12…)',
    fPeopleMapPreview: (n) =>
      n > 6
        ? `Unlimited · displays 6 hopping anime chibis + "+${n - 6}" badge on the map (${n} total)`
        : `Displays ${n} hopping anime chibi${n > 1 ? 's' : ''} directly on the map`,
    peopleUnit: (n) => (n === 1 ? '1 Solo' : `${n} People`),
    fTransport: 'Transport Mode (sets animated map vehicle)',
    fOrigin: 'Origin Address',
    fOriginPh: 'e.g. Shanghai / Beijing PEK',
    fDest: 'Destination Address',
    fDestPh: 'e.g. Kyoto, Japan / Reykjavik',
    fTitle: 'Story Title (Optional)',
    fTitlePh: 'e.g. Spring Blossoms Along Philosopher’s Path',
    fDesc: 'Travel / Life Narrative (Optional)',
    fDescPh: 'Capture the light, cafes, architecture, and moments shared along the way…',
    fTags: 'Custom Tags (Optional, space or comma separated)',
    fTagsPh: 'e.g. #SpringTravel #35mmFilm #FieldNotes',
    fUploadPhotos: '◉ Add Local Gallery Photos (Multi-select)',
    fUploadPhotosHint: 'Instant thumbnails & full-screen lightbox support',
    fUploadVideos: '映 Add Local Videos (MP4 / WebM)',
    fUploadVideosHint: 'Plays natively inside the Vlog Reel tab',
    btnPickPhotos: 'Choose Photos',
    btnPickVideos: 'Choose Videos',
    btnSave: '✦ Save & Sync to World Map',
    btnCancel: 'Cancel',
    validationErr: (fields) => `Please fill all required fields: ${fields.join(', ')}`,
    savedToast: '✦ Saved and synced to World Footprint Map & Anime Routes!',
    footTip: 'Use “Replay Solo Animation” above to watch the animated vehicle & chibis on the map',
    footCount: (p, v) => `${p} Photos · ${v} Videos`,
    lbPrev: 'Previous',
    lbNext: 'Next',
    lbClose: 'Close Lightbox (ESC)',
  },
};

interface VlogTheme {
  sky: [string, string, string];
  sun: [number, number, number, string];
  hill: string;
  water: string;
  accent: string;
  particle: string;
  hero: string;
}

const VLOG_THEMES: Record<string, VlogTheme> = {
  kyoto_autumn: { sky: ['#fce6d2', '#f3ab86', '#5a3d58'], sun: [590, 96, 36, '#fff1cf'], hill: '#6d3f4d', water: '#3b4968', accent: '#c9402b', particle: 'maple', hero: 'torii_tram' },
  shanghai_bund: { sky: ['#fde5c2', '#ee9762', '#3d4668'], sun: [195, 118, 40, '#fff3cf'], hill: '#2c3552', water: '#2c3c5c', accent: '#f4c052', particle: 'sparkle', hero: 'skyline_boat' },
  xinjiang_lake: { sky: ['#e4f5fb', '#86cfe6', '#217c9c'], sun: [580, 74, 30, '#fffbe6'], hill: '#4d7a94', water: '#1b7a98', accent: '#e36a3c', particle: 'cloud', hero: 'duku_suv' },
  tibet_dawn: { sky: ['#fdf0d6', '#ebb87e', '#4d7ca8'], sun: [160, 82, 34, '#fff8dc'], hill: '#6e7e94', water: '#1e7896', accent: '#c9402b', particle: 'flags', hero: 'tibet_train' },
  yunnan_erhai: { sky: ['#ecf7fb', '#9ad4e6', '#33859e'], sun: [560, 80, 32, '#fff9df'], hill: '#517e96', water: '#2d829c', accent: '#e67448', particle: 'petal', hero: 'erhai_bike' },
  swiss_alps: { sky: ['#ebf6fa', '#99cfe2', '#287e7c'], sun: [185, 76, 30, '#fffce8'], hill: '#5c829c', water: '#25827f', accent: '#c9382b', particle: 'snow', hero: 'swiss_train' },
  venice_canal: { sky: ['#fde4c4', '#e3966b', '#415572'], sun: [540, 108, 36, '#ffefc8'], hill: '#7d4d48', water: '#2e4964', accent: '#f4c668', particle: 'sparkle', hero: 'gondola' },
  paris_seine: { sky: ['#f7eae2', '#d7bcd0', '#586488'], sun: [210, 94, 34, '#fff4dc'], hill: '#4b5574', water: '#465678', accent: '#c89b44', particle: 'petal', hero: 'paris_barge' },
  sf_bridge: { sky: ['#edf3f6', '#bdcfd9', '#52738a'], sun: [585, 92, 32, '#fff2d2'], hill: '#4a697e', water: '#385d74', accent: '#c9432b', particle: 'fog', hero: 'golden_gate' },
  chiangmai_cafe: { sky: ['#fbe5c2', '#ea9d5c', '#544664'], sun: [575, 92, 34, '#fff2cc'], hill: '#4e5948', water: '#3f5a4a', accent: '#e8b33c', particle: 'lantern', hero: 'lantern_hills' },
  xiamen_sea: { sky: ['#fde3c2', '#f09364', '#4d5274'], sun: [380, 140, 44, '#fff2cc'], hill: '#4c5f6e', water: '#32506d', accent: '#c94832', particle: 'gulls', hero: 'ferry' },
  beijing_ginkgo: { sky: ['#fbf1dc', '#ebcb7c', '#8c3c2c'], sun: [590, 82, 30, '#fff7dc'], hill: '#7a3426', water: '#6b3a30', accent: '#eab532', particle: 'ginkgo', hero: 'palace_eaves' },
  chengdu_bamboo: { sky: ['#edf3ea', '#b6ceb8', '#3c6b5a'], sun: [570, 78, 32, '#fff9df'], hill: '#3e6254', water: '#365e52', accent: '#d89b44', particle: 'bamboo', hero: 'bamboo_mist' },
  guangzhou_night: { sky: ['#1f2740', '#484470', '#9c627c'], sun: [595, 76, 26, '#fff0c8'], hill: '#2c2f4c', water: '#1b243c', accent: '#f4a854', particle: 'sparkle', hero: 'pearl_cruise' },
  singapore_garden: { sky: ['#25304c', '#625b86', '#cf8976'], sun: [570, 86, 30, '#ffefc8'], hill: '#2a5a52', water: '#1d3648', accent: '#6fd4c4', particle: 'sparkle', hero: 'marina_bay' },
  jiangnan_mist: { sky: ['#eff6f2', '#bbd4ca', '#4f7a72'], sun: [565, 84, 30, '#fff8df'], hill: '#66887e', water: '#9ec2bc', accent: '#c97644', particle: 'petal', hero: 'westlake_boat' },
  xian_rain: { sky: ['#dce4e8', '#a8b8c2', '#4c5e6c'], sun: [560, 78, 28, '#f8f3e4'], hill: '#504b54', water: '#3d4c58', accent: '#c9402b', particle: 'rain', hero: 'xian_lanterns' },
};

const VLOG_DURATION = 18.0;

let lang: SiteLang = 'zh';
let booted = false;
let modalEl: HTMLElement | null = null;
let lightboxEl: HTMLElement | null = null;
let activeTripId: string | null = null;
let activeTab: 'story' | 'video' | 'edit' = 'story';
let editorMode: 'edit' | 'new' = 'edit';
let editorContext: LifeMemoryEditorContext | null = null;
let draftUploads: { photos: LifeTripPhoto[]; videos: LifeTripVideo[] } = { photos: [], videos: [] };
let toastTimer: number | null = null;
let activeToastText = '';
let lbTripId: string | null = null;
let lbIndex = 0;

const vlogState = {
  playing: true,
  timeSec: 0,
  lastTs: 0,
  rafId: 0,
  ambientOn: true,
  canvas: null as HTMLCanvasElement | null,
  ctx: null as CanvasRenderingContext2D | null,
  fillEl: null as HTMLElement | null,
  tcEl: null as HTMLElement | null,
  playBtn: null as HTMLElement | null,
  audioBtn: null as HTMLElement | null,
  theme: 'kyoto_autumn',
  trip: null as LifeTrip | null,
};

const copy = (): ModalCopy => I18N[lang] || I18N.zh;

function pick(
  val: string | { zh?: string; en?: string } | null | undefined,
  fallback = ''
): string {
  if (val == null) return fallback;
  if (typeof val === 'string') return val;
  return val[lang] || val.zh || val.en || fallback;
}

function escHtml(str: unknown): string {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getTrips(): LifeTrip[] {
  return Array.isArray(window.LIFE_TRIPS) ? window.LIFE_TRIPS : LIFE_TRIPS;
}

function getTripById(id: string | LifeTrip | null | undefined): LifeTrip | null {
  if (!id) return null;
  if (typeof id === 'object' && id.id) return id;
  return getTrips().find((tr) => tr && String(tr.id) === String(id)) || null;
}

function getAllTripPhotos(trip: LifeTrip | null): LifeTripPhoto[] {
  if (!trip) return [];
  const custom = Array.isArray(trip.uploadedPhotos) ? trip.uploadedPhotos : [];
  const art = Array.isArray(trip.gallery) ? trip.gallery : [];
  return custom.concat(art);
}

function getAllTripVideos(trip: LifeTrip | null): LifeTripVideo[] {
  return trip && Array.isArray(trip.uploadedVideos) ? trip.uploadedVideos : [];
}

function formatSec(sec: number): string {
  const clamped = Math.max(0, Math.min(VLOG_DURATION, sec));
  const mm = Math.floor(clamped / 60);
  const ss = Math.floor(clamped % 60);
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

function normalizePeopleCount(val: unknown, fallback = 1): number {
  const n = Number(val);
  if (Number.isFinite(n) && n >= 1) return Math.round(n);
  return fallback;
}

function syncBodyScrollLock(): void {
  const detailOpen = Boolean(document.getElementById('life-detail-modal')?.classList.contains('is-open'));
  const tripOpen = Boolean(modalEl?.classList.contains('is-open'));
  const lbOpen = Boolean(lightboxEl?.classList.contains('is-open'));
  document.body.classList.toggle('life-modal-open', detailOpen || tripOpen || lbOpen);
  window.__OSCAR_DIRECTOR__?.syncModalState?.();
}

function ensureContainers(): void {
  if (booted && modalEl && lightboxEl) return;

  modalEl = document.getElementById('life-trip-modal');
  if (!modalEl) {
    modalEl = document.createElement('div');
    modalEl.id = 'life-trip-modal';
    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');
    modalEl.setAttribute('aria-hidden', 'true');
    document.body.appendChild(modalEl);
  }

  lightboxEl = document.getElementById('life-lightbox');
  if (!lightboxEl) {
    lightboxEl = document.createElement('div');
    lightboxEl.id = 'life-lightbox';
    lightboxEl.setAttribute('role', 'dialog');
    lightboxEl.setAttribute('aria-modal', 'true');
    lightboxEl.setAttribute('aria-hidden', 'true');
    document.body.appendChild(lightboxEl);
  }

  if (!booted) {
    booted = true;
    modalEl.addEventListener('click', (e) => {
      if (e.target === modalEl) closeLifeTripShowcase();
    });
    lightboxEl.addEventListener('click', (e) => {
      if (e.target === lightboxEl) closeLifeLightbox();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        stopVlogLoop();
      } else if (
        modalEl?.classList.contains('is-open') &&
        activeTab === 'video' &&
        vlogState.playing &&
        !vlogState.rafId
      ) {
        vlogState.lastTs = 0;
        vlogState.rafId = requestAnimationFrame(tickVlog);
      }
    });
    document.addEventListener(
      'keydown',
      (e) => {
        if (lightboxEl?.classList.contains('is-open')) {
          if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            closeLifeLightbox();
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            stepLightbox(-1);
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            stepLightbox(1);
          }
          return;
        }
        if (modalEl?.classList.contains('is-open') && e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          closeLifeTripShowcase();
        }
      },
      true
    );
  }
}

function drawVlogFrame(timeSec: number): void {
  const canvas = vlogState.canvas;
  const ctx = vlogState.ctx;
  if (!canvas || !ctx) return;

  const W = 760;
  const H = 340;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const targetW = Math.round(W * dpr);
  const targetH = Math.round(H * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  ctx.save();
  ctx.scale(dpr, dpr);

  const cfg = VLOG_THEMES[vlogState.theme] || VLOG_THEMES.kyoto_autumn;
  const u = (timeSec % VLOG_DURATION) / VLOG_DURATION;

  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.72);
  sky.addColorStop(0, cfg.sky[0]);
  sky.addColorStop(0.56, cfg.sky[1]);
  sky.addColorStop(1, cfg.sky[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  const [sx, sy, sr, scol] = cfg.sun;
  const sunY = sy + Math.sin(u * Math.PI * 2) * 5;
  const halo = ctx.createRadialGradient(sx, sunY, sr * 0.25, sx, sunY, sr * 3.1);
  halo.addColorStop(0, scol);
  halo.addColorStop(0.45, 'rgba(255,244,212,0.28)');
  halo.addColorStop(1, 'rgba(255,244,212,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(sx, sunY, sr * 3.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = scol;
  ctx.beginPath();
  ctx.arc(sx, sunY, sr, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 252, 244, 0.56)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 215 + timeSec * (11 + i * 2.5)) % (W + 160)) - 80;
    const cy = 54 + (i % 3) * 26;
    ctx.beginPath();
    ctx.arc(cx - 24, cy + 4, 15, 0, Math.PI * 2);
    ctx.arc(cx, cy - 2, 22, 0, Math.PI * 2);
    ctx.arc(cx + 26, cy + 4, 14, 0, Math.PI * 2);
    ctx.fill();
  }

  const horizY = 204;
  const pan = (u * 60) % 60;
  ctx.fillStyle = cfg.hill;
  ctx.globalAlpha = 0.52;
  ctx.beginPath();
  ctx.moveTo(0, horizY);
  for (let x = -60; x <= W + 120; x += 95) {
    const peak = 38 + Math.sin((x + 40) * 0.017) * 28 + Math.cos(x * 0.031) * 14;
    ctx.lineTo(x - pan, horizY - peak);
  }
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  const waterGrad = ctx.createLinearGradient(0, horizY, 0, H);
  waterGrad.addColorStop(0, cfg.water);
  waterGrad.addColorStop(1, '#141c2c');
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, horizY, W, H - horizY);

  ctx.fillStyle = 'rgba(255, 244, 214, 0.34)';
  for (let r = 0; r < 14; r++) {
    const ry = horizY + 12 + r * 7.5;
    const rw = 26 + ((r * 19) % 58) + Math.sin(timeSec * 2.4 + r) * 10;
    const rx = sx - rw * 0.5 + Math.sin(timeSec * 1.7 + r * 1.3) * (18 + r * 2.2);
    ctx.fillRect(rx, ry, rw, 2.2);
  }

  const travelX = -110 + ((timeSec * 58) % (W + 220));
  if (cfg.hero === 'torii_tram') {
    ctx.fillStyle = '#241c24';
    ctx.fillRect(0, horizY - 6, W, 10);
    ctx.fillStyle = '#c9402b';
    ctx.fillRect(584, 128, 86, 8);
    ctx.fillRect(592, 144, 70, 6);
    ctx.fillRect(600, 134, 9, 72);
    ctx.fillRect(646, 134, 9, 72);
    ctx.fillStyle = '#5c396e';
    ctx.fillRect(travelX, horizY - 29, 104, 24);
    ctx.fillStyle = '#fce8b2';
    for (let w = 0; w < 4; w++) ctx.fillRect(travelX + 10 + w * 23, horizY - 23, 16, 9);
    ctx.fillStyle = '#e8b95c';
    ctx.fillRect(travelX, horizY - 10, 104, 3);
  } else if (cfg.hero === 'tibet_train' || cfg.hero === 'swiss_train') {
    ctx.fillStyle = '#756e66';
    ctx.fillRect(0, horizY - 6, W, 12);
    for (let a = 30; a < W; a += 92) ctx.fillRect(a, horizY + 4, 16, 48);
    ctx.fillStyle = cfg.hero === 'swiss_train' ? '#c9382b' : '#266b4e';
    ctx.fillRect(travelX, horizY - 27, 156, 21);
    ctx.fillStyle = '#fff3cf';
    for (let w = 0; w < 6; w++) ctx.fillRect(travelX + 12 + w * 23, horizY - 22, 15, 7);
    ctx.fillStyle = '#f2c964';
    ctx.fillRect(travelX, horizY - 11, 156, 2.5);
  } else if (
    cfg.hero === 'gondola' ||
    cfg.hero === 'ferry' ||
    cfg.hero === 'westlake_boat' ||
    cfg.hero === 'paris_barge'
  ) {
    if (cfg.hero === 'paris_barge') {
      ctx.fillStyle = '#252c3e';
      ctx.beginPath();
      ctx.moveTo(380, 62);
      ctx.lineTo(366, horizY);
      ctx.lineTo(394, horizY);
      ctx.closePath();
      ctx.fill();
    } else if (cfg.hero === 'gondola') {
      ctx.fillStyle = '#c8724e';
      ctx.fillRect(0, 124, 118, 80);
      ctx.fillStyle = '#dfa862';
      ctx.fillRect(640, 132, 120, 72);
    }
    const bx = -80 + ((timeSec * 36) % (W + 160));
    const bob = Math.sin(timeSec * 3.1) * 2.5;
    const by = horizY + 42 + bob;
    ctx.fillStyle = cfg.hero === 'ferry' ? '#fdfbf6' : '#1b2234';
    ctx.beginPath();
    ctx.moveTo(bx - 42, by);
    ctx.quadraticCurveTo(bx, by + 16, bx + 44, by - 3);
    ctx.lineTo(bx + 34, by + 10);
    ctx.lineTo(bx - 32, by + 10);
    ctx.closePath();
    ctx.fill();
    if (cfg.hero === 'ferry') {
      ctx.fillStyle = '#c9402b';
      ctx.fillRect(bx - 20, by - 10, 38, 10);
    }
    ctx.strokeStyle = 'rgba(255,253,246,0.52)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(bx - 44, by + 7);
    ctx.lineTo(bx - 96, by + 11);
    ctx.stroke();
  } else if (cfg.hero === 'skyline_boat' || cfg.hero === 'pearl_cruise' || cfg.hero === 'marina_bay') {
    const towers = [
      [110, 126, 28],
      [146, 102, 32],
      [190, 136, 24],
      [488, 112, 30],
      [526, 88, 36],
      [572, 122, 26],
      [610, 98, 32],
    ];
    ctx.fillStyle = '#1b2236';
    for (const [tx, ty, tw] of towers) {
      ctx.fillRect(tx, ty, tw, horizY - ty);
      ctx.fillStyle = 'rgba(255,232,164,0.48)';
      for (let wy = ty + 8; wy < horizY - 10; wy += 12) ctx.fillRect(tx + 5, wy, tw - 10, 3);
      ctx.fillStyle = '#1b2236';
    }
    if (cfg.hero === 'skyline_boat') {
      ctx.strokeStyle = '#1b2236';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(458, 56);
      ctx.lineTo(458, horizY);
      ctx.stroke();
      ctx.fillStyle = '#f4c052';
      ctx.beginPath();
      ctx.arc(458, 102, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(458, 152, 12, 0, Math.PI * 2);
      ctx.fill();
    }
    const bx = W - ((timeSec * 32) % (W + 120)) + 60;
    ctx.fillStyle = '#f8d278';
    ctx.fillRect(bx, horizY + 34, 48, 8);
    ctx.fillStyle = 'rgba(248,210,120,0.34)';
    ctx.fillRect(bx + 12, horizY + 46, 72, 3);
  } else if (cfg.hero === 'golden_gate') {
    ctx.fillStyle = '#c8432b';
    ctx.fillRect(216, 76, 16, 152);
    ctx.fillRect(528, 92, 14, 136);
    ctx.strokeStyle = '#c8432b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, 176);
    ctx.quadraticCurveTo(112, 198, 224, 78);
    ctx.quadraticCurveTo(376, 196, 535, 94);
    ctx.quadraticCurveTo(652, 186, W, 174);
    ctx.stroke();
    ctx.fillRect(0, 184, W, 7);
    ctx.fillStyle = 'rgba(255,253,248,0.68)';
    const fogOff = (timeSec * 18) % 180;
    for (let fx = -180; fx < W + 180; fx += 180) {
      ctx.beginPath();
      ctx.ellipse(fx + fogOff, 228, 115, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (cfg.hero === 'duku_suv' || cfg.hero === 'erhai_bike') {
    ctx.fillStyle = '#3d4c56';
    ctx.fillRect(0, horizY + 44, W, 28);
    ctx.strokeStyle = '#f5d982';
    ctx.lineWidth = 2;
    ctx.setLineDash([16, 14]);
    ctx.lineDashOffset = -(timeSec * 45);
    ctx.beginPath();
    ctx.moveTo(0, horizY + 58);
    ctx.lineTo(W, horizY + 58);
    ctx.stroke();
    ctx.setLineDash([]);
    const vx = travelX;
    if (cfg.hero === 'duku_suv') {
      ctx.fillStyle = '#d8663a';
      ctx.fillRect(vx, horizY + 34, 48, 18);
      ctx.fillStyle = '#e8f6fb';
      ctx.fillRect(vx + 26, horizY + 37, 16, 8);
      ctx.fillStyle = '#192030';
      ctx.beginPath();
      ctx.arc(vx + 11, horizY + 53, 6, 0, Math.PI * 2);
      ctx.arc(vx + 38, horizY + 53, 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#fdfbf6';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(vx, horizY + 49, 10, 0, Math.PI * 2);
      ctx.arc(vx + 30, horizY + 49, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(vx, horizY + 49);
      ctx.lineTo(vx + 14, horizY + 35);
      ctx.lineTo(vx + 30, horizY + 49);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#241e26';
    ctx.fillRect(0, horizY - 12, W, 16);
    for (let lx = 68; lx < W; lx += 126) {
      const sway = Math.sin(timeSec * 2.2 + lx) * 3.5;
      ctx.fillStyle = cfg.accent;
      ctx.beginPath();
      ctx.arc(lx + sway, horizY + 12, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,230,150,0.34)';
      ctx.beginPath();
      ctx.arc(lx + sway, horizY + 12, 19, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (let i = 0; i < 34; i++) {
    const seed = i * 73.13;
    const px = ((seed * 19 + timeSec * (22 + (i % 5) * 9)) % (W + 40)) - 20;
    const py = ((seed * 11 + timeSec * (16 + (i % 4) * 11)) % (H - 54)) + 26;
    if (cfg.particle === 'maple' || cfg.particle === 'ginkgo' || cfg.particle === 'petal') {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(timeSec * 1.4 + seed);
      ctx.fillStyle =
        cfg.particle === 'maple' ? '#d4462c' : cfg.particle === 'ginkgo' ? '#f2c038' : '#fbd4d8';
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (cfg.particle === 'lantern') {
      const ly = H - 30 - ((seed * 17 + timeSec * (14 + (i % 4) * 5)) % (H - 60));
      ctx.fillStyle = 'rgba(255, 224, 134, 0.82)';
      ctx.beginPath();
      ctx.ellipse(px, ly, 4.5, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (cfg.particle === 'rain') {
      ctx.strokeStyle = 'rgba(244, 248, 252, 0.42)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - 6, py + 18);
      ctx.stroke();
    } else if (cfg.particle === 'gulls') {
      if (i < 7) {
        const flap = Math.sin(timeSec * 5 + i) * 4;
        ctx.strokeStyle = '#fffdf6';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(px - 8, py + flap);
        ctx.quadraticCurveTo(px - 3, py - 4, px, py);
        ctx.quadraticCurveTo(px + 3, py - 4, px + 8, py + flap);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = 'rgba(255, 252, 238, 0.72)';
      ctx.beginPath();
      ctx.arc(px, py, 1.8 + (i % 3) * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = 'rgba(14, 19, 30, 0.88)';
  ctx.fillRect(0, 0, W, 24);
  ctx.fillRect(0, H - 32, W, 32);

  ctx.fillStyle = '#c9402b';
  ctx.globalAlpha = 0.55 + 0.45 * Math.sin(timeSec * 4.5);
  ctx.beginPath();
  ctx.arc(18, 12, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.font = '700 10px "JetBrains Mono", monospace';
  ctx.fillStyle = '#f5eee0';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const tripTitle = vlogState.trip
    ? pick(vlogState.trip.videoReel?.title, pick(vlogState.trip.title))
    : '';
  ctx.fillText(`REC  ·  35MM ANIME REEL  ·  ${tripTitle}`, 28, 12.5);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#e5c882';
  ctx.fillText(`${formatSec(timeSec)} / ${formatSec(VLOG_DURATION)}`, W - 16, 12.5);

  ctx.textAlign = 'center';
  ctx.font = '600 12.5px "Noto Serif SC", "PingFang SC", sans-serif';
  ctx.fillStyle = '#fdfbf6';
  const subText =
    (vlogState.trip?.videoReel && pick(vlogState.trip.videoReel.subtitle)) ||
    (vlogState.trip ? pick(vlogState.trip.destination) : '');
  ctx.fillText(subText, W * 0.5, H - 15.5);

  ctx.restore();
}

function syncVlogHud(): void {
  if (vlogState.fillEl) {
    vlogState.fillEl.style.width = `${((vlogState.timeSec / VLOG_DURATION) * 100).toFixed(2)}%`;
  }
  if (vlogState.tcEl) {
    vlogState.tcEl.textContent = `${formatSec(vlogState.timeSec)} / ${formatSec(VLOG_DURATION)}`;
  }
  if (vlogState.playBtn) {
    vlogState.playBtn.textContent = vlogState.playing ? copy().vlogPause : copy().vlogPlay;
  }
  if (vlogState.audioBtn) {
    vlogState.audioBtn.textContent = vlogState.ambientOn ? copy().vlogAudioOn : copy().vlogAudioOff;
  }
}

function stopVlogLoop(): void {
  if (vlogState.rafId) {
    cancelAnimationFrame(vlogState.rafId);
    vlogState.rafId = 0;
  }
  vlogState.lastTs = 0;
}

function tickVlog(ts: number): void {
  if (!modalEl?.classList.contains('is-open') || activeTab !== 'video' || !vlogState.playing) {
    stopVlogLoop();
    return;
  }
  if (!vlogState.lastTs) vlogState.lastTs = ts;
  const dt = Math.min(0.08, Math.max(0, (ts - vlogState.lastTs) / 1000));
  vlogState.lastTs = ts;
  vlogState.timeSec = (vlogState.timeSec + dt) % VLOG_DURATION;

  drawVlogFrame(vlogState.timeSec);
  syncVlogHud();
  vlogState.rafId = requestAnimationFrame(tickVlog);
}

function mountVlogPlayer(trip: LifeTrip): void {
  stopVlogLoop();
  if (!modalEl) return;
  vlogState.trip = trip;
  vlogState.theme = trip.videoReel?.theme || 'kyoto_autumn';
  vlogState.canvas = modalEl.querySelector<HTMLCanvasElement>('#life-vlog-canvas');
  vlogState.ctx = vlogState.canvas ? vlogState.canvas.getContext('2d') : null;
  vlogState.fillEl = modalEl.querySelector<HTMLElement>('#life-vlog-fill');
  vlogState.tcEl = modalEl.querySelector<HTMLElement>('#life-vlog-timecode');
  vlogState.playBtn = modalEl.querySelector<HTMLElement>('#life-vlog-play');
  vlogState.audioBtn = modalEl.querySelector<HTMLElement>('#life-vlog-audio');

  const bar = modalEl.querySelector<HTMLElement>('#life-vlog-progress');
  bar?.addEventListener('click', (e) => {
    const rect = bar.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    vlogState.timeSec = ratio * VLOG_DURATION;
    drawVlogFrame(vlogState.timeSec);
    syncVlogHud();
  });

  vlogState.playBtn?.addEventListener('click', () => {
    vlogState.playing = !vlogState.playing;
    syncVlogHud();
    if (vlogState.playing) {
      vlogState.lastTs = 0;
      vlogState.rafId = requestAnimationFrame(tickVlog);
    } else {
      stopVlogLoop();
    }
  });

  vlogState.audioBtn?.addEventListener('click', () => {
    vlogState.ambientOn = !vlogState.ambientOn;
    syncVlogHud();
  });

  drawVlogFrame(vlogState.timeSec);
  syncVlogHud();
  if (vlogState.playing) {
    vlogState.lastTs = 0;
    vlogState.rafId = requestAnimationFrame(tickVlog);
  }
}

function resolveHubOrPoint(
  text: string,
  targetKind?: 'cn' | 'country' | null,
  targetId?: string | null
): { hub: string | null; lonLat: LonLat | null; kind: 'cn' | 'country'; id: string } {
  const data = window.LIFE_MAP_DATA;
  const hubs = window.LIFE_GLOBE_GEO?.hubs || GLOBE_HUBS;
  const normText = String(text || '').toLowerCase().trim();

  if (normText) {
    for (const [hubKey, words] of HUB_KEYWORDS) {
      if (hubs[hubKey] && words.some((w) => normText.includes(w))) {
        const tInfo = HUB_TO_TARGET[hubKey] || [targetKind || 'country', targetId || ''];
        return { hub: hubKey, lonLat: hubs[hubKey], kind: tInfo[0], id: tInfo[1] };
      }
    }
  }

  if (data && targetKind === 'cn' && targetId) {
    const prov = data.chinaProvs.find((p) => String(p.id) === String(targetId));
    if (prov?.c) return { hub: null, lonLat: prov.c, kind: 'cn', id: String(prov.id) };
  }
  if (data && targetKind === 'country' && targetId) {
    const co = data.countries.find((c) => String(c.id) === String(targetId));
    if (co?.c) return { hub: null, lonLat: co.c, kind: 'country', id: String(co.id) };
  }

  if (data && normText) {
    const prov = data.chinaProvs.find(
      (p) =>
        (p.short && normText.includes(p.short.toLowerCase())) ||
        normText.includes(p.zh.toLowerCase()) ||
        normText.includes(p.en.toLowerCase())
    );
    if (prov?.c) return { hub: null, lonLat: prov.c, kind: 'cn', id: String(prov.id) };

    const co = data.countries.find(
      (c) => normText.includes(c.zh.toLowerCase()) || (c.en.length > 2 && normText.includes(c.en.toLowerCase()))
    );
    if (co?.c) return { hub: null, lonLat: co.c, kind: 'country', id: String(co.id) };
  }

  return {
    hub: null,
    lonLat: null,
    kind: targetKind || 'country',
    id: targetId || '',
  };
}

function guessThemeForPlace(destText: string, transport: string): { scene: string; reel: string } {
  const s = String(destText || '').toLowerCase();
  if (/京都|东京|日本|kyoto|tokyo|japan/.test(s)) return { scene: 'torii_maple', reel: 'kyoto_autumn' };
  if (/瑞士|阿尔卑斯|雪|zurich|alps|swiss|冰岛|挪威/.test(s)) return { scene: 'swiss_alps', reel: 'swiss_alps' };
  if (/威尼斯|意大利|佛罗伦萨|罗马|venice|italy/.test(s)) return { scene: 'venice_canal', reel: 'venice_canal' };
  if (/巴黎|法国|paris|france/.test(s)) return { scene: 'paris_seine', reel: 'paris_seine' };
  if (/新疆|伊犁|赛里木|湖|xinjiang|lake/.test(s)) return { scene: 'sayram_blue', reel: 'xinjiang_lake' };
  if (/西藏|拉萨|高原|tibet|lhasa/.test(s)) return { scene: 'potala_dawn', reel: 'tibet_dawn' };
  if (/大理|云南|洱海|丽江|dali|yunnan/.test(s)) return { scene: 'erhai_breeze', reel: 'yunnan_erhai' };
  if (/海|岛|厦门|悉尼|湾|sea|island|sydney/.test(s) || transport === 'ship')
    return { scene: 'ferry_sunset', reel: 'xiamen_sea' };
  if (/上海|外滩|shanghai/.test(s)) return { scene: 'bund_sunset', reel: 'shanghai_bund' };
  return { scene: 'westlake_mist', reel: 'jiangnan_mist' };
}

function markFootprintLitForTrip(trip: LifeTrip): void {
  if (!trip || !trip.targetId) return;
  const cnMap = window.LIFE_CHINA_FOOTPRINTS || LIFE_CHINA_FOOTPRINTS;
  const famousMap = window.LIFE_FAMOUS_CITIES || LIFE_FAMOUS_CITIES;
  const countryMap = window.LIFE_COUNTRY_FOOTPRINTS || LIFE_COUNTRY_FOOTPRINTS;

  if (trip.targetKind === 'cn') {
    if (!cnMap[trip.targetId]) {
      cnMap[trip.targetId] = {
        status: 'visited',
        tripId: trip.id,
        period: trip.time,
        note: trip.description,
        cities: {},
      };
    } else {
      if (cnMap[trip.targetId].status === 'idle') cnMap[trip.targetId].status = 'visited';
      if (!cnMap[trip.targetId].tripId) cnMap[trip.targetId].tripId = trip.id;
    }
    if (trip.targetCityZh) {
      const cities = cnMap[trip.targetId].cities || (cnMap[trip.targetId].cities = {});
      const prev = cities[trip.targetCityZh];
      cities[trip.targetCityZh] = {
        status: prev && (prev.status === 'current' || prev.status === 'past') ? prev.status : 'visited',
        tripId: trip.id,
        period: trip.time,
        note: trip.description,
      };
    }
  } else if (trip.targetKind === 'country') {
    const list = famousMap[trip.targetId];
    if (list) {
      list.status = 'visited';
      if (!list.tripId) list.tripId = trip.id;
      list.period = trip.time;
      if (countryMap[trip.targetId]) {
        countryMap[trip.targetId].status = 'visited';
        if (!countryMap[trip.targetId].tripId) countryMap[trip.targetId].tripId = trip.id;
      }
      const match = list.find(
        (c) =>
          (trip.targetCityZh && (c.nameZh === trip.targetCityZh || c.name === trip.targetCityZh)) ||
          (trip.targetCityEn && (c.nameEn === trip.targetCityEn || c.en === trip.targetCityEn))
      );
      if (match) {
        match.status = 'visited';
        match.tripId = trip.id;
        match.period = trip.time;
        match.note = trip.description;
        if (match.sub && Array.isArray(list.litSubs) && !list.litSubs.includes(match.sub)) {
          list.litSubs.push(match.sub);
        }
      }
    }
  }
}

function buildEditorFormHtml(existingTrip: LifeTrip | null): string {
  const d = copy();
  const ctxDest = editorContext
    ? lang === 'en'
      ? editorContext.cityEn || editorContext.nameEn || editorContext.cityZh || editorContext.nameZh || ''
      : editorContext.cityZh
        ? editorContext.nameZh && editorContext.nameZh !== editorContext.cityZh
          ? `${editorContext.nameZh} · ${editorContext.cityZh}`
          : editorContext.cityZh
        : editorContext.nameZh || ''
    : '';

  const valTime = existingTrip ? pick(existingTrip.time) : '';
  const valPeople = existingTrip ? pick(existingTrip.people) : '';
  const valCount = existingTrip ? normalizePeopleCount(existingTrip.peopleCount, 1) : 2;
  const valTrans = existingTrip ? existingTrip.transport || 'plane' : 'plane';
  const valOrigin = existingTrip ? pick(existingTrip.origin) : lang === 'en' ? 'Shanghai' : '上海';
  const valDest = existingTrip ? pick(existingTrip.destination) : ctxDest;
  const valTitle = existingTrip
    ? pick(existingTrip.title)
    : ctxDest
      ? lang === 'en'
        ? `${ctxDest} Field Notes`
        : `${ctxDest} · 旅途手记`
      : '';
  const valDesc = existingTrip ? pick(existingTrip.description) : '';
  const valTags = existingTrip?.tags ? (existingTrip.tags[lang] || existingTrip.tags.zh || []).join(' ') : '';

  const modeBanner = existingTrip
    ? `<div class="ltm-mode-bar">
         <span>稿 ${escHtml(d.editModeBanner(pick(existingTrip.title)))}</span>
         <button type="button" class="ltm-btn ltm-btn--brass" id="ltm-switch-new-btn">${d.switchToNewBtn}</button>
       </div>`
    : `<div class="ltm-mode-bar">
         <span>✦ ${escHtml(d.addModeBanner(ctxDest))}</span>
         ${activeTripId ? `<button type="button" class="ltm-btn" id="ltm-switch-edit-btn">${d.switchToEditBtn}</button>` : ''}
       </div>`;

  const segBtns = [1, 2, 3, 4, 6, 8]
    .map(
      (n) => `
      <button type="button" class="ltm-seg-btn ${valCount === n ? 'is-active' : ''}" data-ppl-count="${n}">
        ${d.peopleUnit(n)}
      </button>`
    )
    .join('');

  const transBtns = (Object.entries(TRANSPORT_META) as Array<[TransportMode, { icon: string; zh: string; en: string }]>)
    .map(
      ([key, meta]) => `
      <button type="button" class="ltm-trans-opt ${valTrans === key ? 'is-active' : ''}" data-trans-key="${key}">
        <span>${meta.icon}</span><span>${escHtml(meta[lang])}</span>
      </button>`
    )
    .join('');

  const thumbHtml = draftUploads.photos
    .map(
      (ph, idx) => `
      <div class="ltm-thumb-item">
        <img src="${escHtml(ph.dataUrl || ph.imageUrl)}" alt="${escHtml(pick(ph.title))}"/>
        <button type="button" class="ltm-thumb-rm" data-rm-photo="${idx}" title="Remove">✕</button>
      </div>`
    )
    .join('');

  const vidChipsHtml = draftUploads.videos
    .map(
      (v, idx) => `
      <span class="ltm-vid-chip">
        <span>映 ${escHtml(v.name)}</span>
        <button type="button" data-rm-video="${idx}" title="Remove">✕</button>
      </span>`
    )
    .join('');

  return `
    ${modeBanner}
    <div id="ltm-form-error" class="ltm-form-error" hidden></div>
    <form class="ltm-form" id="ltm-memory-form" novalidate>
      <input type="hidden" name="transport" id="ltm-f-transport" value="${escHtml(valTrans)}"/>

      <div class="ltm-form-grid">
        <div class="ltm-field" data-field-wrap="time">
          <label for="ltm-f-time">${d.fTime}<span class="ltm-req-badge">${d.reqBadge}</span></label>
          <input id="ltm-f-time" name="time" type="text" required value="${escHtml(valTime)}" placeholder="${escHtml(d.fTimePh)}"/>
        </div>

        <div class="ltm-field" data-field-wrap="people">
          <label for="ltm-f-people">${d.fPeople}<span class="ltm-req-badge">${d.reqBadge}</span></label>
          <input id="ltm-f-people" name="people" type="text" required value="${escHtml(valPeople)}" placeholder="${escHtml(d.fPeoplePh)}"/>
        </div>

        <div class="ltm-field ltm-field--full">
          <label for="ltm-f-pplcount">${d.fPeopleCount}</label>
          <div class="ltm-ppl-row">
            <div class="ltm-seg-group" id="ltm-ppl-seg">${segBtns}</div>
            <div class="ltm-ppl-input-wrap">
              <input id="ltm-f-pplcount" name="peopleCount" type="number" min="1" step="1" inputmode="numeric" value="${valCount}" placeholder="${escHtml(d.fPeopleCustomPh)}" aria-label="${escHtml(d.fPeopleCount)}"/>
            </div>
          </div>
          <div class="ltm-ppl-hint" id="ltm-ppl-preview">${escHtml(d.fPeopleMapPreview(valCount))}</div>
        </div>

        <div class="ltm-field ltm-field--full" data-field-wrap="transport">
          <label>${d.fTransport}<span class="ltm-req-badge">${d.reqBadge}</span></label>
          <div class="ltm-trans-grid" id="ltm-trans-grid">${transBtns}</div>
        </div>

        <div class="ltm-field" data-field-wrap="origin">
          <label for="ltm-f-origin">${d.fOrigin}<span class="ltm-req-badge">${d.reqBadge}</span></label>
          <input id="ltm-f-origin" name="origin" type="text" list="ltm-city-datalist" required value="${escHtml(valOrigin)}" placeholder="${escHtml(d.fOriginPh)}"/>
        </div>

        <div class="ltm-field" data-field-wrap="destination">
          <label for="ltm-f-dest">${d.fDest}<span class="ltm-req-badge">${d.reqBadge}</span></label>
          <input id="ltm-f-dest" name="destination" type="text" list="ltm-city-datalist" required value="${escHtml(valDest)}" placeholder="${escHtml(d.fDestPh)}"/>
        </div>

        <datalist id="ltm-city-datalist">
          <option value="上海"><option value="北京"><option value="成都"><option value="杭州"><option value="苏州">
          <option value="广州"><option value="西安"><option value="拉萨"><option value="大理"><option value="伊犁">
          <option value="厦门"><option value="京都"><option value="东京"><option value="巴黎"><option value="威尼斯">
          <option value="苏黎世"><option value="旧金山"><option value="纽约"><option value="伦敦"><option value="清迈">
          <option value="新加坡"><option value="悉尼"><option value="长城站">
        </datalist>

        <div class="ltm-field">
          <label for="ltm-f-title">${d.fTitle}</label>
          <input id="ltm-f-title" name="title" type="text" value="${escHtml(valTitle)}" placeholder="${escHtml(d.fTitlePh)}"/>
        </div>

        <div class="ltm-field">
          <label for="ltm-f-tags">${d.fTags}</label>
          <input id="ltm-f-tags" name="tags" type="text" value="${escHtml(valTags)}" placeholder="${escHtml(d.fTagsPh)}"/>
        </div>

        <div class="ltm-field ltm-field--full">
          <label for="ltm-f-desc">${d.fDesc}</label>
          <textarea id="ltm-f-desc" name="description" placeholder="${escHtml(d.fDescPh)}">${escHtml(valDesc)}</textarea>
        </div>
      </div>

      <div class="ltm-upload-zone">
        <div>
          <div style="font-size:12.5px;font-weight:700;color:#192030;">${d.fUploadPhotos}</div>
          <div style="font-size:11px;color:#767d8e;">${d.fUploadPhotosHint}</div>
        </div>
        <label class="ltm-btn ltm-btn--brass" style="cursor:pointer;">
          ${d.btnPickPhotos}
          <input type="file" id="ltm-photo-file-input" class="ltm-file-input" accept="image/*" multiple/>
        </label>
        <div class="ltm-thumb-list" id="ltm-photo-thumbs">${thumbHtml}</div>
      </div>

      <div class="ltm-upload-zone">
        <div>
          <div style="font-size:12.5px;font-weight:700;color:#192030;">${d.fUploadVideos}</div>
          <div style="font-size:11px;color:#767d8e;">${d.fUploadVideosHint}</div>
        </div>
        <label class="ltm-btn ltm-btn--brass" style="cursor:pointer;">
          ${d.btnPickVideos}
          <input type="file" id="ltm-video-file-input" class="ltm-file-input" accept="video/*" multiple/>
        </label>
        <div class="ltm-thumb-list" id="ltm-video-chips">${vidChipsHtml}</div>
      </div>

      <div style="display:flex;align-items:center;justify-content:flex-end;gap:10px;padding-top:4px;">
        <button type="button" class="ltm-btn" id="ltm-cancel-btn">${d.btnCancel}</button>
        <button type="submit" class="ltm-btn ltm-btn--primary" id="ltm-save-btn">${d.btnSave}</button>
      </div>
    </form>`;
}

function seedDraftUploadsFromTrip(trip: LifeTrip | null): void {
  draftUploads = {
    photos: Array.isArray(trip?.uploadedPhotos) ? trip.uploadedPhotos.slice() : [],
    videos: Array.isArray(trip?.uploadedVideos) ? trip.uploadedVideos.slice() : [],
  };
}

function bindDraftRemoveButtons(): void {
  if (!modalEl) return;
  modalEl.querySelectorAll<HTMLButtonElement>('[data-rm-photo]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-rm-photo'));
      if (!Number.isNaN(idx)) {
        draftUploads.photos.splice(idx, 1);
        refreshDraftUploadPreviews();
      }
    });
  });
  modalEl.querySelectorAll<HTMLButtonElement>('[data-rm-video]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-rm-video'));
      if (!Number.isNaN(idx)) {
        draftUploads.videos.splice(idx, 1);
        refreshDraftUploadPreviews();
      }
    });
  });
}

function refreshDraftUploadPreviews(): void {
  const thumbBox = modalEl?.querySelector('#ltm-photo-thumbs');
  if (thumbBox) {
    thumbBox.innerHTML = draftUploads.photos
      .map(
        (ph, idx) => `
      <div class="ltm-thumb-item">
        <img src="${escHtml(ph.dataUrl || ph.imageUrl)}" alt="${escHtml(pick(ph.title))}"/>
        <button type="button" class="ltm-thumb-rm" data-rm-photo="${idx}" title="Remove">✕</button>
      </div>`
      )
      .join('');
  }
  const vidBox = modalEl?.querySelector('#ltm-video-chips');
  if (vidBox) {
    vidBox.innerHTML = draftUploads.videos
      .map(
        (v, idx) => `
      <span class="ltm-vid-chip">
        <span>映 ${escHtml(v.name)}</span>
        <button type="button" data-rm-video="${idx}" title="Remove">✕</button>
      </span>`
      )
      .join('');
  }
  bindDraftRemoveButtons();
}

function handleMemoryFormSubmit(e: Event): void {
  e.preventDefault();
  const form = e.currentTarget as HTMLFormElement;
  const d = copy();

  const field = (name: string) =>
    ((form.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement | null)?.value || '').trim();

  const vTime = field('time');
  const vPeople = field('people');
  const vCount = normalizePeopleCount(field('peopleCount'), 1);
  const vTrans = (field('transport') || 'plane') as TransportMode;
  const vOrigin = field('origin');
  const vDest = field('destination');
  const vTitle = field('title');
  const vDesc = field('description');
  const vTags = field('tags');

  const missing: string[] = [];
  const checks: Array<[string, string, string]> = [
    ['time', vTime, d.tagTime],
    ['people', vPeople, d.tagPeople],
    ['transport', vTrans, d.tagTransport],
    ['origin', vOrigin, d.tagOrigin],
    ['destination', vDest, d.tagDest],
  ];
  let firstBadEl: HTMLElement | null = null;
  for (const [key, val, label] of checks) {
    const wrap = form.querySelector<HTMLElement>(`[data-field-wrap="${key}"]`);
    const bad = !val;
    wrap?.classList.toggle('is-invalid', bad);
    if (bad) {
      missing.push(label);
      if (!firstBadEl && wrap) firstBadEl = wrap.querySelector<HTMLElement>('input,select,button');
    }
  }

  const errBox = modalEl?.querySelector<HTMLElement>('#ltm-form-error');
  if (missing.length) {
    if (errBox) {
      errBox.textContent = d.validationErr(missing);
      errBox.hidden = false;
    }
    firstBadEl?.focus();
    return;
  }
  if (errBox) errBox.hidden = true;

  const parsedTags = vTags
    ? vTags
        .split(/[\s,，、]+/)
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => (s.startsWith('#') ? s : `#${s}`))
    : ['#足迹记录', `#${vDest.replace(/\s+/g, '')}`];

  const trMeta = TRANSPORT_META[vTrans] || TRANSPORT_META.plane;
  const originLoc = resolveHubOrPoint(vOrigin, null, null);
  const ctx = editorContext || {};
  const destLoc = resolveHubOrPoint(vDest, ctx.kind, ctx.id);

  let savedTrip: LifeTrip;
  const existing = editorMode === 'edit' ? getTripById(activeTripId) : null;

  if (existing) {
    existing.time = {
      zh: lang === 'zh' ? vTime : existing.time.zh || vTime,
      en: lang === 'en' ? vTime : existing.time.en || vTime,
    };
    existing.people = {
      zh: lang === 'zh' ? vPeople : existing.people.zh || vPeople,
      en: lang === 'en' ? vPeople : existing.people.en || vPeople,
    };
    existing.peopleCount = vCount;
    existing.transport = vTrans;
    existing.transportLabel = { zh: trMeta.zh, en: trMeta.en };
    existing.origin = {
      zh: lang === 'zh' ? vOrigin : existing.origin.zh || vOrigin,
      en: lang === 'en' ? vOrigin : existing.origin.en || vOrigin,
    };
    existing.destination = {
      zh: lang === 'zh' ? vDest : existing.destination.zh || vDest,
      en: lang === 'en' ? vDest : existing.destination.en || vDest,
    };
    if (vTitle) {
      existing.title = {
        zh: lang === 'zh' ? vTitle : existing.title.zh || vTitle,
        en: lang === 'en' ? vTitle : existing.title.en || vTitle,
      };
    }
    if (vDesc) {
      existing.description = {
        zh: lang === 'zh' ? vDesc : existing.description.zh || vDesc,
        en: lang === 'en' ? vDesc : existing.description.en || vDesc,
      };
    }
    if (vTags) existing.tags = { zh: parsedTags, en: parsedTags };
    if (originLoc.hub) existing.fromHub = originLoc.hub;
    if (originLoc.lonLat) existing.fromLonLat = originLoc.lonLat;
    if (destLoc.hub) existing.toHub = destLoc.hub;
    if (destLoc.lonLat) existing.toLonLat = destLoc.lonLat;
    existing.uploadedPhotos = draftUploads.photos.slice();
    existing.uploadedVideos = draftUploads.videos.slice();
    savedTrip = existing;
  } else {
    const themeGuess = guessThemeForPlace(vDest, vTrans);
    const stamp = (ctx.cityEn || ctx.nameEn || 'MEMORY').toUpperCase().slice(0, 10);
    const fallbackSvg = buildSceneSvg(themeGuess.scene, stamp);
    const newId = `trip-user-${Date.now()}`;
    const dateMatch = vTime.match(/\d{4}[.\-/]\d{1,2}/);
    const sortDate = dateMatch ? dateMatch[0].replace(/[./]/g, '-') : '2025-01';
    const fallbackDescZh =
      vDesc || `从${vOrigin}出发，乘坐${trMeta.zh}前往${vDest}，与${vPeople}共同留下一段珍贵的旅途印记。`;
    const fallbackDescEn =
      vDesc || `Journeyed from ${vOrigin} to ${vDest} via ${trMeta.en} (${vPeople}).`;

    savedTrip = {
      id: newId,
      sortDate,
      targetKind: ctx.kind || destLoc.kind || 'country',
      targetId: ctx.id || destLoc.id || '',
      targetCityZh: ctx.cityZh || vDest,
      targetCityEn: ctx.cityEn || vDest,
      fromHub: originLoc.hub,
      toHub: destLoc.hub,
      fromLonLat: originLoc.lonLat,
      toLonLat: destLoc.lonLat,
      isResidence: null,
      time: { zh: vTime, en: vTime },
      people: { zh: vPeople, en: vPeople },
      peopleCount: vCount,
      transport: vTrans,
      transportLabel: { zh: trMeta.zh, en: trMeta.en },
      origin: { zh: vOrigin, en: vOrigin },
      destination: { zh: vDest, en: vDest },
      title: { zh: vTitle || `${vDest} · 旅途手记`, en: vTitle || `${vDest} · Travel Notes` },
      description: { zh: fallbackDescZh, en: fallbackDescEn },
      tags: { zh: parsedTags, en: parsedTags },
      gallery: [
        {
          id: `${newId}-art-1`,
          scene: themeGuess.scene,
          date: vTime.slice(0, 10),
          exif: 'ARCHIVAL 35MM SKETCH',
          title: { zh: `${vDest} · 印象手绘`, en: `${vDest} · Field Sketch` },
          caption: { zh: fallbackDescZh, en: fallbackDescEn },
          svg: fallbackSvg,
        },
      ],
      uploadedPhotos: draftUploads.photos.slice(),
      uploadedVideos: draftUploads.videos.slice(),
      videoReel: {
        title: { zh: `${vDest} · 旅拍手绘短片`, en: `${vDest} · Animated Travelogue` },
        duration: '00:18',
        theme: themeGuess.reel,
        subtitle: {
          zh: `${vTime} · ${vOrigin} → ${vDest} · ${vPeople}`,
          en: `${vTime} · ${vOrigin} → ${vDest}`,
        },
      },
    };

    if (!Array.isArray(window.LIFE_TRIPS)) window.LIFE_TRIPS = LIFE_TRIPS;
    window.LIFE_TRIPS.push(savedTrip);
  }

  markFootprintLitForTrip(savedTrip);
  try {
    window.refreshLifeMapAfterEdit?.(savedTrip);
  } catch {
    // Ignore downstream errors
  }

  activeTripId = savedTrip.id;
  editorMode = 'edit';
  activeTab = 'story';
  activeToastText = d.savedToast;
  if (toastTimer != null) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    activeToastText = '';
    modalEl?.querySelector('.ltm-toast')?.remove();
  }, 4500);

  renderTripModal();
}

function bindModalEvents(trip: LifeTrip | null): void {
  if (!modalEl) return;

  modalEl.querySelector('#ltm-close-btn')?.addEventListener('click', closeLifeTripShowcase);

  const replayBtn = modalEl.querySelector('#ltm-replay-map-btn');
  if (replayBtn && trip) {
    replayBtn.addEventListener('click', () => {
      const targetId = trip.id;
      closeLifeTripShowcase();
      window.closeLifeDetailModal?.();
      window.playSingleLifeTrip?.(targetId);
    });
  }

  modalEl.querySelectorAll<HTMLButtonElement>('.ltm-tab[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextTab = (btn.getAttribute('data-tab') || 'story') as 'story' | 'video' | 'edit';
      if (nextTab === activeTab) return;
      stopVlogLoop();
      activeTab = nextTab;
      if (activeTab === 'edit' && trip && editorMode === 'edit') {
        seedDraftUploadsFromTrip(trip);
      }
      renderTripModal();
    });
  });

  modalEl.querySelector('#ltm-quick-edit')?.addEventListener('click', () => {
    if (!trip) return;
    editorMode = 'edit';
    seedDraftUploadsFromTrip(trip);
    activeTab = 'edit';
    renderTripModal();
  });

  modalEl.querySelector('#ltm-goto-upload-vid')?.addEventListener('click', () => {
    if (!trip) return;
    editorMode = 'edit';
    seedDraftUploadsFromTrip(trip);
    activeTab = 'edit';
    renderTripModal();
  });

  modalEl.querySelectorAll<HTMLButtonElement>('.ltm-photo-card[data-photo-idx]').forEach((card) => {
    card.addEventListener('click', () => {
      const idx = Number(card.getAttribute('data-photo-idx')) || 0;
      if (trip) openLifeLightbox(trip.id, idx);
    });
  });

  modalEl.querySelector('#ltm-switch-new-btn')?.addEventListener('click', () => {
    editorMode = 'new';
    draftUploads = { photos: [], videos: [] };
    renderTripModal();
  });

  modalEl.querySelector('#ltm-switch-edit-btn')?.addEventListener('click', () => {
    editorMode = 'edit';
    const cur = getTripById(activeTripId);
    if (cur) seedDraftUploadsFromTrip(cur);
    renderTripModal();
  });

  const pplInput = modalEl.querySelector<HTMLInputElement>('#ltm-f-pplcount');
  const pplPreview = modalEl.querySelector<HTMLElement>('#ltm-ppl-preview');
  const pplSegBtns = modalEl.querySelectorAll<HTMLButtonElement>('#ltm-ppl-seg .ltm-seg-btn');
  const syncPeopleUi = (count: number) => {
    const safeCount = normalizePeopleCount(count, 1);
    pplSegBtns.forEach((b) => {
      b.classList.toggle('is-active', Number(b.getAttribute('data-ppl-count')) === safeCount);
    });
    if (pplPreview) pplPreview.textContent = copy().fPeopleMapPreview(safeCount);
  };
  pplSegBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const n = normalizePeopleCount(btn.getAttribute('data-ppl-count'), 1);
      if (pplInput) pplInput.value = String(n);
      syncPeopleUi(n);
    });
  });
  pplInput?.addEventListener('input', () => {
    const raw = Number(pplInput.value);
    if (Number.isFinite(raw) && raw >= 1) syncPeopleUi(raw);
    else pplSegBtns.forEach((b) => b.classList.remove('is-active'));
  });
  pplInput?.addEventListener('blur', () => {
    const safe = normalizePeopleCount(pplInput.value, 1);
    pplInput.value = String(safe);
    syncPeopleUi(safe);
  });

  const transInput = modalEl.querySelector<HTMLInputElement>('#ltm-f-transport');
  modalEl.querySelectorAll<HTMLButtonElement>('#ltm-trans-grid .ltm-trans-opt').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.getAttribute('data-trans-key') || 'plane';
      if (transInput) transInput.value = k;
      modalEl
        ?.querySelectorAll('#ltm-trans-grid .ltm-trans-opt')
        .forEach((b) => b.classList.toggle('is-active', b === btn));
    });
  });

  const photoFileIn = modalEl.querySelector<HTMLInputElement>('#ltm-photo-file-input');
  photoFileIn?.addEventListener('change', (e) => {
    const input = e.target as HTMLInputElement;
    const files = Array.from(input.files || []);
    if (!files.length) return;
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '.');
    let pending = files.length;
    const doneOne = () => {
      pending--;
      if (pending <= 0) refreshDraftUploadPreviews();
    };
    for (const file of files) {
      const cleanName = (file.name || 'Photo').replace(/\.[^.]+$/, '');
      const reader = new FileReader();
      reader.onload = () => {
        draftUploads.photos.push({
          id: `u-ph-${Date.now()}-${Math.floor(Math.random() * 999)}`,
          dataUrl: String(reader.result || ''),
          date: today,
          exif: `LOCAL UPLOAD · ${Math.max(1, Math.round(file.size / 1024))}KB`,
          title: { zh: cleanName, en: cleanName },
          caption: { zh: '用户本地上传的实拍旅途画面。', en: 'User-uploaded travel photograph.' },
        });
        doneOne();
      };
      reader.onerror = () => {
        try {
          draftUploads.photos.push({
            id: `u-ph-${Date.now()}`,
            imageUrl: URL.createObjectURL(file),
            date: today,
            exif: 'LOCAL UPLOAD',
            title: { zh: cleanName, en: cleanName },
            caption: { zh: '用户本地上传的实拍旅途画面。', en: 'User-uploaded travel photograph.' },
          });
        } catch {
          // Ignore URL errors
        }
        doneOne();
      };
      reader.readAsDataURL(file);
    }
    input.value = '';
  });

  const vidFileIn = modalEl.querySelector<HTMLInputElement>('#ltm-video-file-input');
  vidFileIn?.addEventListener('change', (e) => {
    const input = e.target as HTMLInputElement;
    const files = Array.from(input.files || []);
    if (!files.length) return;
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '.');
    for (const file of files) {
      try {
        draftUploads.videos.push({
          id: `u-vid-${Date.now()}-${Math.floor(Math.random() * 999)}`,
          name: file.name || 'Travel Clip',
          url: URL.createObjectURL(file),
          date: today,
        });
      } catch {
        // Ignore URL errors
      }
    }
    refreshDraftUploadPreviews();
    input.value = '';
  });

  bindDraftRemoveButtons();

  modalEl.querySelector('#ltm-cancel-btn')?.addEventListener('click', () => {
    if (activeTripId && getTripById(activeTripId)) {
      activeTab = 'story';
      editorMode = 'edit';
      renderTripModal();
    } else {
      closeLifeTripShowcase();
    }
  });

  modalEl.querySelector('#ltm-memory-form')?.addEventListener('submit', handleMemoryFormSubmit);
}

function renderTripModal(): void {
  ensureContainers();
  if (!modalEl) return;
  const d = copy();
  const trip = getTripById(activeTripId);
  const isNewMode = activeTab === 'edit' && editorMode === 'new';

  const sealKind = isNewMode
    ? 'new'
    : trip?.isResidence === 'current'
      ? 'current'
      : trip?.isResidence === 'past'
        ? 'past'
        : 'trip';
  const sealChar = isNewMode ? '记' : sealKind === 'current' ? '居' : sealKind === 'past' ? '昔' : '旅';
  const kicker = isNewMode
    ? d.kickerNew
    : sealKind === 'current'
      ? d.kickerResNow
      : sealKind === 'past'
        ? d.kickerResPast
        : d.kickerTrip;
  const headTitle = isNewMode
    ? (editorContext &&
        (lang === 'en'
          ? editorContext.cityEn || editorContext.nameEn
          : editorContext.cityZh || editorContext.nameZh)) ||
      (lang === 'en' ? 'New Footprint Memory' : '新增足迹记忆')
    : trip
      ? pick(trip.title)
      : '';

  const photos = getAllTripPhotos(trip);
  const videos = getAllTripVideos(trip);

  let stripHtml = '';
  if (trip && !isNewMode) {
    const trMeta = TRANSPORT_META[trip.transport as TransportMode] || TRANSPORT_META.plane;
    const pCount = normalizePeopleCount(trip.peopleCount, 1);
    const dotCount = Math.min(pCount, 6);
    let dots = '';
    for (let i = 0; i < dotCount; i++) dots += '<span class="ltm-ppl-dot" aria-hidden="true"></span>';
    if (pCount > 6) dots += `<span class="ltm-ppl-more" aria-hidden="true">+${pCount - 6}</span>`;

    stripHtml = `
      <div class="ltm-strip-wrap">
        <div class="ltm-tags-grid" role="list" aria-label="行程五大核心标签">
          <div class="ltm-tag-card" data-tag="time" role="listitem">
            <span class="ltm-tag-label">${d.tagTime}</span>
            <span class="ltm-tag-value">${escHtml(pick(trip.time))}</span>
          </div>
          <div class="ltm-tag-card" data-tag="people" role="listitem">
            <span class="ltm-tag-label">${d.tagPeople}</span>
            <span class="ltm-tag-value">${escHtml(pick(trip.people))}<span class="ltm-ppl-dots" title="${pCount}">${dots}</span></span>
          </div>
          <div class="ltm-tag-card" data-tag="transport" role="listitem">
            <span class="ltm-tag-label">${d.tagTransport}</span>
            <span class="ltm-tag-value">${trMeta.icon} ${escHtml(pick(trip.transportLabel, trMeta[lang]))}</span>
          </div>
          <div class="ltm-tag-card" data-tag="origin" role="listitem">
            <span class="ltm-tag-label">${d.tagOrigin}</span>
            <span class="ltm-tag-value">${escHtml(pick(trip.origin))}</span>
          </div>
          <div class="ltm-tag-card" data-tag="dest" role="listitem">
            <span class="ltm-tag-label">${d.tagDest}</span>
            <span class="ltm-tag-value">${escHtml(pick(trip.destination))}</span>
          </div>
        </div>
      </div>`;
  }

  const tabsHtml = `
    <nav class="ltm-tabs" role="tablist">
      ${
        trip
          ? `
        <button type="button" class="ltm-tab ${activeTab === 'story' ? 'is-active' : ''}" data-tab="story" role="tab" aria-selected="${activeTab === 'story'}">
          <span>册 ${d.tabStory}</span>
          <span class="ltm-tab-count">${photos.length}</span>
        </button>
        <button type="button" class="ltm-tab ${activeTab === 'video' ? 'is-active' : ''}" data-tab="video" role="tab" aria-selected="${activeTab === 'video'}">
          <span>映 ${d.tabVideo}</span>
          <span class="ltm-tab-count">${1 + videos.length}</span>
        </button>
      `
          : ''
      }
      <button type="button" class="ltm-tab ${activeTab === 'edit' ? 'is-active' : ''}" data-tab="edit" role="tab" aria-selected="${activeTab === 'edit'}">
        <span>${d.tabEdit}</span>
      </button>
    </nav>`;

  let bodyHtml = '';
  if (activeToastText) {
    bodyHtml += `<div class="ltm-toast" role="status"><span>${escHtml(activeToastText)}</span></div>`;
  }

  if (activeTab === 'story' && trip) {
    const tagsList = (trip.tags && (trip.tags[lang] || trip.tags.zh)) || [];
    const chipsHtml = tagsList.map((tg) => `<span class="ltm-chip">${escHtml(tg)}</span>`).join('');
    const galleryHtml = photos
      .map((ph, idx) => {
        const isLocal = Boolean(ph.dataUrl || ph.imageUrl);
        const mediaHtml = isLocal
          ? `<img src="${escHtml(ph.dataUrl || ph.imageUrl)}" alt="${escHtml(pick(ph.title))}"/>`
          : ph.svg || '';
        const badgeCls = isLocal ? 'ltm-photo-badge ltm-photo-badge--local' : 'ltm-photo-badge';
        const badgeTxt = isLocal
          ? d.uploadedBadge
          : `${String(idx + 1).padStart(2, '0')} · ${d.illustratedBadge}`;
        return `
          <button type="button" class="ltm-photo-card" data-photo-idx="${idx}" aria-label="${escHtml(pick(ph.title))}">
            <div class="ltm-photo-media">
              ${mediaHtml}
              <span class="${badgeCls}">${badgeTxt}</span>
              <span class="ltm-photo-zoom" aria-hidden="true">⤢</span>
            </div>
            <div class="ltm-photo-cap">
              <span class="ltm-photo-cap-title">${escHtml(pick(ph.title))}</span>
              <span class="ltm-photo-cap-meta">${escHtml(ph.date || '')}${ph.exif ? ` · ${escHtml(ph.exif)}` : ''}</span>
            </div>
          </button>`;
      })
      .join('');

    bodyHtml += `
      <div>
        <div class="ltm-sec-head">
          <span>${d.storyHead}</span>
          <button type="button" class="ltm-btn ltm-btn--brass" id="ltm-quick-edit">${d.quickEditBtn}</button>
        </div>
        <div class="ltm-story">
          <div>${escHtml(pick(trip.description))}</div>
          ${chipsHtml ? `<div class="ltm-chip-row">${chipsHtml}</div>` : ''}
        </div>
      </div>
      <div>
        <div class="ltm-sec-head">
          <span>${d.galleryHead}</span>
          <span style="font-family:var(--lm-mono,monospace);font-size:10.5px;color:#767d8e;">${d.galleryHint(photos.length)}</span>
        </div>
        <div class="ltm-gallery">${galleryHtml}</div>
      </div>`;
  } else if (activeTab === 'video' && trip) {
    const userVidsHtml = videos.length
      ? `<div class="ltm-user-videos">${videos
          .map(
            (v) => `
          <div class="ltm-user-video-card">
            <video controls playsinline preload="metadata" src="${escHtml(v.url)}"></video>
            <div class="ltm-user-video-meta">
              <span>映 ${escHtml(v.name || 'Local Video')}</span>
              <span style="font-family:var(--lm-mono,monospace);font-size:10px;color:#767d8e;">${escHtml(v.date || '')}</span>
            </div>
          </div>`
          )
          .join('')}</div>`
      : `<div class="ltm-empty-box">
           <span>${d.noUserVideos}</span>
           <button type="button" class="ltm-btn ltm-btn--brass" id="ltm-goto-upload-vid">${d.addVideoShortcut}</button>
         </div>`;

    bodyHtml += `
      <div>
        <div class="ltm-sec-head">
          <span>${d.vlogHead}</span>
          <span style="font-family:var(--lm-mono,monospace);font-size:10.5px;color:#b3883e;">${escHtml(pick(trip.videoReel?.title, pick(trip.title)))}</span>
        </div>
        <div class="ltm-video-box">
          <div class="ltm-video-stage">
            <canvas id="life-vlog-canvas" width="760" height="340"></canvas>
          </div>
          <div class="ltm-video-bar">
            <button type="button" id="life-vlog-play">${vlogState.playing ? d.vlogPause : d.vlogPlay}</button>
            <div class="ltm-video-progress" id="life-vlog-progress" role="slider" aria-label="Video Timeline">
              <div class="ltm-video-progress-fill" id="life-vlog-fill"></div>
            </div>
            <span id="life-vlog-timecode">${formatSec(vlogState.timeSec)} / ${formatSec(VLOG_DURATION)}</span>
            <button type="button" id="life-vlog-audio">${vlogState.ambientOn ? d.vlogAudioOn : d.vlogAudioOff}</button>
          </div>
          <div class="ltm-vlog-subbar">
            <span>映 ${escHtml(pick(trip.videoReel?.subtitle, pick(trip.destination)))}</span>
            <span style="font-family:var(--lm-mono,monospace);font-size:10.5px;color:#1f857a;font-weight:700;">60 FPS · CANVAS</span>
          </div>
        </div>
      </div>
      <div>
        <div class="ltm-sec-head">
          <span>${d.userVideosHead}</span>
          <span style="font-family:var(--lm-mono,monospace);font-size:10.5px;color:#767d8e;">${videos.length}</span>
        </div>
        ${userVidsHtml}
      </div>`;
  } else {
    bodyHtml += buildEditorFormHtml(isNewMode ? null : trip);
  }

  modalEl.innerHTML = `
    <div class="ltm-sheet">
      <header class="ltm-head">
        <div class="ltm-head-left">
          <span class="ltm-seal" data-kind="${sealKind}" aria-hidden="true">${sealChar}</span>
          <div>
            <div class="ltm-kicker">${kicker}</div>
            <h3 class="ltm-title" id="life-trip-modal-title">${escHtml(headTitle)}</h3>
          </div>
        </div>
        <div class="ltm-head-actions">
          ${trip && !isNewMode ? `<button type="button" class="ltm-btn ltm-btn--celadon" id="ltm-replay-map-btn">${d.replayMapBtn}</button>` : ''}
          <button type="button" class="ltm-close" id="ltm-close-btn" aria-label="${d.closeLabel}" title="${d.closeLabel}">✕</button>
        </div>
      </header>
      ${stripHtml}
      ${tabsHtml}
      <div class="ltm-body">${bodyHtml}</div>
      <footer class="ltm-foot">
        <span style="font-size:11.5px;color:#6f7686;">${d.footTip}</span>
        <span style="font-family:var(--lm-mono,monospace);font-size:11px;font-weight:700;color:#9a722a;">
          ${trip ? d.footCount(photos.length, 1 + videos.length) : ''}
        </span>
      </footer>
    </div>`;

  bindModalEvents(trip);
  if (activeTab === 'video' && trip) {
    mountVlogPlayer(trip);
  } else {
    stopVlogLoop();
  }
}

function renderLightbox(): void {
  ensureContainers();
  if (!lightboxEl) return;
  const trip = getTripById(lbTripId);
  const photos = getAllTripPhotos(trip);
  if (!photos.length) return;
  const idx = ((lbIndex % photos.length) + photos.length) % photos.length;
  lbIndex = idx;
  const ph = photos[idx];
  const d = copy();
  const isLocal = Boolean(ph.dataUrl || ph.imageUrl);
  const mediaHtml = isLocal
    ? `<img src="${escHtml(ph.dataUrl || ph.imageUrl)}" alt="${escHtml(pick(ph.title))}"/>`
    : ph.svg || '';

  lightboxEl.innerHTML = `
    <button type="button" class="ltm-lb-close" id="ltm-lb-close" aria-label="${d.lbClose}" title="${d.lbClose}">✕</button>
    ${
      photos.length > 1
        ? `
      <button type="button" class="ltm-lb-nav ltm-lb-prev" id="ltm-lb-prev" aria-label="${d.lbPrev}" title="${d.lbPrev}">‹</button>
      <button type="button" class="ltm-lb-nav ltm-lb-next" id="ltm-lb-next" aria-label="${d.lbNext}" title="${d.lbNext}">›</button>
    `
        : ''
    }
    <div class="ltm-lb-stage">
      <div class="ltm-lb-card">
        <div class="ltm-lb-media">${mediaHtml}</div>
        <div class="ltm-lb-meta">
          <div class="ltm-lb-toprow">
            <h4 class="ltm-lb-title">${escHtml(pick(ph.title))}</h4>
            <span class="ltm-lb-counter">${String(idx + 1).padStart(2, '0')} / ${String(photos.length).padStart(2, '0')}</span>
          </div>
          <p class="ltm-lb-desc">${escHtml(pick(ph.caption))}</p>
          <div class="ltm-lb-exif">${escHtml(ph.date || '')}${ph.exif ? ` · ${escHtml(ph.exif)}` : ''}</div>
        </div>
      </div>
    </div>`;

  lightboxEl.querySelector('#ltm-lb-close')?.addEventListener('click', closeLifeLightbox);
  lightboxEl.querySelector('#ltm-lb-prev')?.addEventListener('click', () => stepLightbox(-1));
  lightboxEl.querySelector('#ltm-lb-next')?.addEventListener('click', () => stepLightbox(1));
}

function stepLightbox(delta: number): void {
  lbIndex += delta;
  renderLightbox();
}

export function openLifeTripShowcase(
  tripId?: string,
  initialTab?: 'story' | 'video' | 'edit'
): void {
  lang = getSiteLang();
  ensureContainers();
  const trip = getTripById(tripId) || getTrips()[0];
  if (!trip) {
    openLifeMemoryEditor({});
    return;
  }
  activeTripId = trip.id;
  editorMode = 'edit';
  editorContext = {
    kind: trip.targetKind,
    id: trip.targetId,
    cityZh: trip.targetCityZh,
    cityEn: trip.targetCityEn,
    tripId: trip.id,
  };
  activeTab = initialTab === 'video' || initialTab === 'edit' ? initialTab : 'story';
  if (activeTab === 'edit') seedDraftUploadsFromTrip(trip);
  vlogState.timeSec = 0;
  vlogState.playing = true;
  activeToastText = '';

  renderTripModal();
  modalEl?.classList.add('is-open');
  modalEl?.setAttribute('aria-hidden', 'false');
  syncBodyScrollLock();
}

export function openLifeMemoryEditor(ctx?: LifeMemoryEditorContext): void {
  lang = getSiteLang();
  ensureContainers();
  stopVlogLoop();
  editorContext = ctx ? { ...ctx } : {};
  const matched =
    ctx?.tripId && !ctx.isNew
      ? getTripById(ctx.tripId)
      : ctx?.kind && ctx.id && !ctx.isNew
        ? findLifeTripForTarget(ctx.kind, ctx.id, ctx.cityZh)
        : null;

  if (matched && !ctx?.isNew) {
    activeTripId = matched.id;
    editorMode = 'edit';
    seedDraftUploadsFromTrip(matched);
  } else {
    activeTripId = matched ? matched.id : null;
    editorMode = 'new';
    draftUploads = { photos: [], videos: [] };
  }

  activeTab = 'edit';
  activeToastText = '';
  renderTripModal();
  modalEl?.classList.add('is-open');
  modalEl?.setAttribute('aria-hidden', 'false');
  syncBodyScrollLock();
}

export function closeLifeTripShowcase(): void {
  stopVlogLoop();
  if (!modalEl) return;
  modalEl.querySelectorAll('video').forEach((v) => {
    try {
      v.pause();
    } catch {
      // Ignore video pause error
    }
  });
  modalEl.classList.remove('is-open');
  modalEl.setAttribute('aria-hidden', 'true');
  syncBodyScrollLock();
}

export function openLifeLightbox(tripId?: string, photoIdx = 0): void {
  lang = getSiteLang();
  ensureContainers();
  const trip = getTripById(tripId) || getTripById(activeTripId);
  if (!trip) return;
  lbTripId = trip.id;
  lbIndex = Number(photoIdx) || 0;
  renderLightbox();
  lightboxEl?.classList.add('is-open');
  lightboxEl?.setAttribute('aria-hidden', 'false');
  syncBodyScrollLock();
}

export function closeLifeLightbox(): void {
  if (!lightboxEl) return;
  lightboxEl.classList.remove('is-open');
  lightboxEl.setAttribute('aria-hidden', 'true');
  syncBodyScrollLock();
}

export function setLifeMediaLang(nextLang: SiteLang): void {
  lang = nextLang === 'en' ? 'en' : 'zh';
  if (modalEl?.classList.contains('is-open')) renderTripModal();
  if (lightboxEl?.classList.contains('is-open')) renderLightbox();
}

export function findLifeTripForTarget(
  kind: 'cn' | 'country',
  id: string,
  cityZh?: string
): LifeTrip | null {
  const trips = getTrips();
  const sid = String(id || '');

  const cnMap = window.LIFE_CHINA_FOOTPRINTS || LIFE_CHINA_FOOTPRINTS;
  const famousMap = window.LIFE_FAMOUS_CITIES || LIFE_FAMOUS_CITIES;

  if (kind === 'cn' && cnMap[sid]) {
    const fp = cnMap[sid];
    if (cityZh && fp.cities?.[cityZh]?.tripId) {
      const hit = getTripById(fp.cities[cityZh].tripId);
      if (hit) return hit;
    }
    if (fp.tripId) {
      const hit = getTripById(fp.tripId);
      if (hit) return hit;
    }
  }
  if (kind === 'country' && famousMap[sid]) {
    const list = famousMap[sid];
    if (cityZh) {
      const cHit = list.find(
        (c) => c.nameZh === cityZh || c.name === cityZh || c.nameEn === cityZh || c.en === cityZh
      );
      if (cHit?.tripId) {
        const hit = getTripById(cHit.tripId);
        if (hit) return hit;
      }
    }
    if (list.tripId) {
      const hit = getTripById(list.tripId);
      if (hit) return hit;
    }
  }

  if (cityZh) {
    const exactCity = trips.find(
      (tr) =>
        tr.targetKind === kind &&
        String(tr.targetId) === sid &&
        (tr.targetCityZh === cityZh ||
          tr.targetCityEn === cityZh ||
          tr.destination.zh.includes(cityZh))
    );
    if (exactCity) return exactCity;
  }

  const byPrimary = trips.find((tr) => tr.targetKind === kind && String(tr.targetId) === sid);
  if (byPrimary) return byPrimary;

  const byAlso = trips.find(
    (tr) =>
      Array.isArray(tr.alsoTargets) &&
      tr.alsoTargets.some((at) => at.kind === kind && String(at.id) === sid)
  );
  return byAlso || null;
}

export function registerGlobeModalGlobals(): void {
  lang = getSiteLang();
  window.openLifeTripShowcase = openLifeTripShowcase;
  window.openLifeMemoryEditor = openLifeMemoryEditor;
  window.closeLifeTripShowcase = closeLifeTripShowcase;
  window.openLifeLightbox = openLifeLightbox;
  window.closeLifeLightbox = closeLifeLightbox;
  window.setLifeMediaLang = setLifeMediaLang;
  window.findLifeTripForTarget = findLifeTripForTarget;
}
