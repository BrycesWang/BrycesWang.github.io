/**
 * ACT 04: World Travel Atlas & Footprints Data Registry
 * - 16 chronological trips (2017.09 -> 2024.11)
 * - 48 procedural 35mm hand-drawn vector scene illustrations (3 per trip)
 * - 36 canonical hub coordinates (matching public/data/globe/geo.json)
 * - 27 famous countries catalog + 11 lit/residence Chinese provinces & prefecture cities
 * - 12 extra countries/Antarctica city entries
 */

import type { BilingualText } from './site';

export type FootprintStatus = 'current' | 'past' | 'visited' | 'idle';
export type TransportMode = 'plane' | 'hsr' | 'train' | 'car' | 'ship' | 'bike';
export type LonLat = [number, number];

export interface LifeTripPhoto {
  id: string;
  scene?: string;
  date: string;
  exif: string;
  title: BilingualText;
  caption: BilingualText;
  svg?: string;
  dataUrl?: string;
  imageUrl?: string;
}

export interface LifeTripVideo {
  id: string;
  name: string;
  url: string;
  date: string;
}

export interface LifeTripVideoReel {
  title: BilingualText;
  duration: string;
  theme: string;
  subtitle: BilingualText;
}

export interface LifeAlsoTarget {
  kind: 'cn' | 'country';
  id: string;
  cityZh: string;
  cityEn: string;
}

export interface LifeTrip {
  id: string;
  sortDate: string;
  targetKind: 'cn' | 'country';
  targetId: string;
  targetCityZh: string;
  targetCityEn: string;
  alsoTargets?: LifeAlsoTarget[];
  fromHub: string | null;
  toHub: string | null;
  fromLonLat?: LonLat | null;
  toLonLat?: LonLat | null;
  fromPt?: LonLat;
  toPt?: LonLat;
  unmapped?: boolean;
  isResidence: 'current' | 'past' | null;
  time: BilingualText;
  people: BilingualText;
  peopleCount: number;
  transport: TransportMode | string;
  transportLabel: BilingualText;
  origin: BilingualText;
  destination: BilingualText;
  title: BilingualText;
  description: BilingualText;
  tags: { zh: string[]; en: string[] };
  gallery: LifeTripPhoto[];
  uploadedPhotos?: LifeTripPhoto[];
  uploadedVideos?: LifeTripVideo[];
  videoReel?: LifeTripVideoReel;
  theme?: string;
  toName?: BilingualText | string;
  dest?: BilingualText | string;
  toLabel?: BilingualText | string;
  to?: BilingualText | string;
  companionCount?: number;
  companionsCount?: number;
  companions?: unknown[];
}

export interface LifeFamousCity {
  nameZh: string;
  nameEn: string;
  name: string;
  en: string;
  sub: string;
  lon: number;
  lat: number;
  status: FootprintStatus;
  tripId: string | null;
  period: BilingualText;
  note: BilingualText;
}

export interface LifeCountryCatalogMeta {
  status: FootprintStatus;
  tripId: string | null;
  period: BilingualText;
  note: BilingualText;
  litSubs: string[];
}

export type LifeCountryCatalog = LifeFamousCity[] &
  LifeCountryCatalogMeta & {
    readonly cities: LifeFamousCity[];
  };

export interface LifeCountryFootprint extends LifeCountryCatalogMeta {
  cities: LifeFamousCity[];
}

export interface LifeChinaCityFootprint {
  status: FootprintStatus;
  tripId: string | null;
  period: BilingualText;
  note: BilingualText;
}

export interface LifeChinaProvinceFootprint {
  status: FootprintStatus;
  tripId: string | null;
  period: BilingualText;
  note: BilingualText;
  cities: Record<string, LifeChinaCityFootprint>;
}

export interface ExtraCountryCity {
  name: string;
  en: string;
  lon: number;
  lat: number;
  note?: BilingualText;
}

export interface GlobeRegionRaw {
  id: string;
  en: string;
  zh: string;
  short?: string;
  c: LonLat;
  a?: number;
  r: number[][];
}

export interface GlobeOceanOrContinent {
  zh: string;
  en: string;
  c: LonLat;
}

export interface GlobeGeoData {
  countries: GlobeRegionRaw[];
  chinaProvs: GlobeRegionRaw[];
  hubs: Record<string, LonLat>;
  oceans: GlobeOceanOrContinent[];
  continents: GlobeOceanOrContinent[];
}

export interface GlobeSubdivisionItem {
  id: string;
  zh: string;
  en?: string;
  d: string;
  c: [number, number];
  _faRings?: unknown[];
}

export interface GlobeSubdivisionGroup {
  vb: [number, number];
  b: [number, number, number, number, number];
  isMunicipality?: boolean;
  unitZh?: string;
  unitEn?: string;
  sub: GlobeSubdivisionItem[];
}

export interface GlobeSubdivisionsData {
  chinaCities: Record<string, GlobeSubdivisionGroup>;
  worldDetails: Record<string, GlobeSubdivisionGroup>;
}

/** 36 canonical hub coordinates [lon, lat] matching public/data/globe/geo.json */
export const GLOBE_HUBS: Record<string, LonLat> = {
  "shanghai": [
    121.47,
    31.23
  ],
  "beijing": [
    116.4,
    39.9
  ],
  "chengdu": [
    104.07,
    30.67
  ],
  "chongqing": [
    106.55,
    29.56
  ],
  "lhasa": [
    91.11,
    29.65
  ],
  "tibet": [
    91.11,
    29.65
  ],
  "xian": [
    108.94,
    34.26
  ],
  "guangzhou": [
    113.26,
    23.13
  ],
  "shenzhen": [
    114.06,
    22.54
  ],
  "xinjiang": [
    81.32,
    43.92
  ],
  "ili": [
    81.32,
    43.92
  ],
  "urumqi": [
    87.62,
    43.82
  ],
  "yunnan": [
    100.23,
    25.69
  ],
  "dali": [
    100.23,
    25.69
  ],
  "xiamen": [
    118.09,
    24.48
  ],
  "hangzhou": [
    120.15,
    30.27
  ],
  "suzhou": [
    120.58,
    31.3
  ],
  "sanya": [
    109.51,
    18.25
  ],
  "harbin": [
    126.64,
    45.75
  ],
  "tokyo": [
    139.69,
    35.69
  ],
  "kyoto": [
    135.76,
    35.01
  ],
  "chiangmai": [
    98.99,
    18.79
  ],
  "singapore": [
    103.82,
    1.35
  ],
  "paris": [
    2.35,
    48.86
  ],
  "nice": [
    7.26,
    43.71
  ],
  "zurich": [
    8.54,
    47.37
  ],
  "venice": [
    12.32,
    45.44
  ],
  "rome": [
    12.5,
    41.9
  ],
  "sf": [
    -122.42,
    37.77
  ],
  "ny": [
    -74.01,
    40.71
  ],
  "nyc": [
    -74.01,
    40.71
  ],
  "seattle": [
    -122.33,
    47.61
  ],
  "london": [
    -0.13,
    51.51
  ],
  "sydney": [
    151.21,
    -33.87
  ],
  "antarctica": [
    -58.96,
    -62.22
  ],
  "greatwall": [
    -58.96,
    -62.22
  ]
};

export const TRANSPORT_META: Record<
  TransportMode,
  { icon: string; zh: string; en: string }
> = {
  plane: { icon: '↗', zh: '飞机 · 航班', en: 'Flight (Plane)' },
  hsr: { icon: 'HSR', zh: '高铁 · HSR', en: 'High-Speed Rail' },
  train: { icon: 'Rail', zh: '火车 · 景观列车', en: 'Scenic Train' },
  car: { icon: 'Car', zh: '自驾 · 公路旅行', en: 'Road Trip (Car)' },
  ship: { icon: 'Sea', zh: '轮船 · 跨海渡轮', en: 'Ferry / Ship' },
  bike: { icon: 'Bike', zh: '骑行 · 公路单车', en: 'Cycling (Bike)' },
};

export const HUB_KEYWORDS: readonly [string, readonly string[]][] = [
  ['shanghai', ['上海', '徐汇', '浦东', '黄浦', '静安', 'shanghai', 'xuhui']],
  ['beijing', ['北京', '海淀', '朝阳', '东城', 'beijing', 'haidian']],
  ['chengdu', ['成都', '四川', '甘孜', '阿坝', '乐山', 'chengdu', 'sichuan']],
  ['chongqing', ['重庆', 'chongqing']],
  ['hangzhou', ['杭州', '浙江', '绍兴', '舟山', 'hangzhou', 'zhejiang']],
  ['suzhou', ['苏州', '江苏', '南京', 'suzhou', 'jiangsu', 'nanjing']],
  ['dali', ['大理', '云南', '丽江', '香格里拉', '昆明', 'dali', 'yunnan', 'lijiang']],
  ['guangzhou', ['广州', '广东', 'guangzhou', 'canton']],
  ['shenzhen', ['深圳', 'shenzhen']],
  ['xian', ['西安', '陕西', '长安', 'xian', "xi'an", 'shaanxi']],
  ['lhasa', ['拉萨', '西藏', '羊卓雍措', '林芝', '山南', 'lhasa', 'tibet']],
  ['urumqi', ['乌鲁木齐', 'urumqi', 'ürümqi']],
  ['ili', ['伊犁', '新疆', '赛里木湖', '独库', '博尔塔拉', 'ili', 'xinjiang', 'sayram']],
  ['xiamen', ['厦门', '福建', '鼓浪屿', '泉州', 'xiamen', 'fujian', 'quanzhou']],
  ['tokyo', ['东京', '日本东京', 'tokyo']],
  ['kyoto', ['京都', '日本', '大阪', '奈良', '札幌', '福冈', 'kyoto', 'osaka', 'nara', 'japan']],
  ['zurich', ['苏黎世', '瑞士', '因特拉肯', '卢塞恩', '日内瓦', '采尔马特', 'zurich', 'switzerland', 'interlaken']],
  ['venice', ['威尼斯', '意大利', '佛罗伦萨', '米兰', 'venice', 'florence', 'italy']],
  ['rome', ['罗马', '那不勒斯', 'rome', 'naples']],
  ['paris', ['巴黎', '法国', '尼斯', '里昂', '马赛', '波尔多', 'paris', 'france', 'nice']],
  ['london', ['伦敦', '英国', '爱丁堡', '牛津', '剑桥', 'london', 'uk', 'edinburgh']],
  ['sf', ['旧金山', '加州', '洛杉矶', '美国', 'san francisco', 'sf', 'california']],
  ['nyc', ['纽约', '波士顿', '芝加哥', 'new york', 'nyc', 'boston']],
  ['seattle', ['西雅图', '华盛顿', 'seattle']],
  ['chiangmai', ['清迈', '泰国', '曼谷', '普吉', '清莱', 'chiang mai', 'thailand', 'bangkok']],
  ['singapore', ['新加坡', '滨海湾', '中峇鲁', '圣淘沙', 'singapore']],
  ['sydney', ['悉尼', '澳大利亚', '墨尔本', '布里斯班', '珀斯', 'sydney', 'australia', 'melbourne']],
  ['greatwall', ['长城站', '南极', '中山站', '麦克默多', '昆仑站', 'antarctica', 'great wall']],
];

export const HUB_TO_TARGET: Record<string, ['cn' | 'country', string]> = {
  shanghai: ['cn', '310000'],
  beijing: ['cn', '110000'],
  chengdu: ['cn', '510000'],
  chongqing: ['cn', '500000'],
  hangzhou: ['cn', '330000'],
  suzhou: ['cn', '320000'],
  dali: ['cn', '530000'],
  guangzhou: ['cn', '440000'],
  shenzhen: ['cn', '440000'],
  xian: ['cn', '610000'],
  lhasa: ['cn', '540000'],
  urumqi: ['cn', '650000'],
  ili: ['cn', '650000'],
  xiamen: ['cn', '350000'],
  tokyo: ['country', '392'],
  kyoto: ['country', '392'],
  zurich: ['country', '756'],
  venice: ['country', '380'],
  rome: ['country', '380'],
  paris: ['country', '250'],
  london: ['country', '826'],
  sf: ['country', '840'],
  nyc: ['country', '840'],
  seattle: ['country', '840'],
  chiangmai: ['country', '764'],
  singapore: ['country', '702'],
  sydney: ['country', '036'],
  greatwall: ['country', '010'],
};

/* --------------------------------------------------------------------------
 * 1. PARAMETRIC 2D ANIME / 35MM WATERCOLOR SVG SCENE ILLUSTRATION ENGINE
 * -------------------------------------------------------------------------- */
export const SCENE_PALETTES: Record<string, readonly string[]> = {
    kyoto_autumn:   ['#fce9d8', '#f5b895', '#c8573d', '#241c24', '#c9402b', '#f2cf7e'],
    bamboo_dawn:    ['#eef6ee', '#b7dcc6', '#3d7a64', '#182b24', '#e8b95c', '#ffffff'],
    kamogawa_dusk:  ['#f7d9c4', '#b48aa8', '#3c4a6b', '#1b2135', '#f39c4b', '#f9e3b8'],
    bund_sunset:    ['#fde8c8', '#f09c67', '#6c5a7b', '#1d2438', '#f6c453', '#fff5dc'],
    xuhui_morning:  ['#fbf7ec', '#dbe8d5', '#7ea37a', '#24302c', '#c96b45', '#f7e6b2'],
    vinyl_cafe:     ['#fdf4e3', '#e7caa0', '#8d5b3c', '#261b18', '#c9402b', '#f4d38c'],
    sayram_blue:    ['#e6f6fb', '#7ecce4', '#1e7998', '#152b3b', '#fdfbf6', '#8ec274'],
    duku_alpine:    ['#eaf4f6', '#9cc3d5', '#4c6d82', '#1d2a36', '#d8663a', '#e8e2d0'],
    alpine_night:   ['#141e36', '#243b63', '#42618a', '#0e1526', '#f4a24c', '#fff2c2'],
    potala_dawn:    ['#fdf2dc', '#f0be86', '#5a8ab5', '#212636', '#b83c2a', '#fffaf0'],
    yamdrok_jade:   ['#e9f7fa', '#69c2d1', '#186f8c', '#182633', '#d49a3a', '#ffffff'],
    tibet_rail:     ['#f4efe4', '#a8cadc', '#5b7e96', '#222b38', '#2a7254', '#e2b659'],
    xian_wall:      ['#f7e5cf', '#d59d78', '#564758', '#231f2b', '#c9402b', '#f5ce74'],
    xian_rain:      ['#e8ecee', '#b9c6cc', '#5b6c78', '#232c36', '#d6a43e', '#f5f1e6'],
    stele_ink:      ['#f5efe2', '#d7cbb5', '#6e6559', '#1f232c', '#9c3b2b', '#c9b48a'],
    erhai_breeze:   ['#eef8fb', '#9ad4e3', '#38859c', '#1c2b38', '#e8764a', '#fdfbf6'],
    lijiang_snow:   ['#edf6fb', '#a9d3e8', '#2c6d8c', '#1a2736', '#f7f9fb', '#54a69c'],
    shangrila_gold: ['#fdf1d6', '#e9b86b', '#6d5c78', '#231e2c', '#d88c28', '#fff7e0'],
    gulangyu_sea:   ['#f9eee2', '#9cd1d8', '#2d7a8c', '#1c2a38', '#c6583b', '#f5d9a8'],
    ferry_sunset:   ['#fde4c6', '#f29568', '#5c587a', '#1d2236', '#fff2d2', '#d45136'],
    quanzhou_dusk:  ['#f9e2cc', '#df9b72', '#644858', '#241c24', '#b84830', '#f4c66c'],
    paris_seine:    ['#f7ece6', '#d7c2d2', '#687394', '#222738', '#b3883e', '#fdf9f2'],
    orsay_gold:     ['#fdf1dc', '#e5bd84', '#6d6058', '#241e1c', '#b3883e', '#fff9eb'],
    nice_azure:     ['#eaf7fb', '#6bc4dc', '#1b769b', '#1b2c3d', '#e46244', '#fdf7e6'],
    venice_canal:   ['#fde8cc', '#e59d72', '#4c657c', '#1c2334', '#c94d34', '#f8d88e'],
    swiss_alps:     ['#eef7fa', '#99cfe0', '#2b7d7c', '#1b2a34', '#c9382b', '#ffffff'],
    florence_amber: ['#fde6c8', '#e39662', '#6a4d5c', '#231d28', '#b84c2e', '#f7cf7d'],
    sf_fog:         ['#f2f5f7', '#c4d5de', '#5e7e94', '#1d2836', '#c8432b', '#f8e6c6'],
    seattle_mist:   ['#e6eff2', '#9fb8c4', '#406273', '#1c2934', '#38857a', '#f7f4ec'],
    nyc_golden:     ['#fcead2', '#e4ab7a', '#59637c', '#1f2436', '#b85334', '#f7d894'],
    chiangmai_leaf: ['#f8f4e6', '#c6dbb6', '#4a7a52', '#202b22', '#c87e34', '#f7e7be'],
    doi_suthep:     ['#fde8c4', '#ea9d5c', '#5e4b66', '#221a28', '#e8b33c', '#fff4d4'],
    bangkok_dusk:   ['#f9dfc8', '#c88ba0', '#3f4b70', '#1a2034', '#e8b648', '#fdf6e4'],
    chengdu_tea:    ['#f2f4ec', '#bdd0be', '#4f7363', '#1f2b26', '#b8763c', '#f7f1e1'],
    gongga_gold:    ['#2a3552', '#706384', '#e89566', '#161c2e', '#f8c864', '#fff5dc'],
    siguniang_star: ['#121b33', '#233860', '#3c5c88', '#0d1424', '#e8eef8', '#f5c768'],
    beijing_ginkgo: ['#fbf3e0', '#eed082', '#9e3828', '#221c20', '#e5b132', '#fff9eb'],
    beijing_snow:   ['#eef2f6', '#cbd6e0', '#7e8fa0', '#202632', '#c9402b', '#ffffff'],
    liangma_night:  ['#1b2740', '#2f4568', '#4d6785', '#121a2c', '#f2b85c', '#74c4b8'],
    gz_arcade:      ['#fae9d6', '#e0a680', '#5a5064', '#231e28', '#b84230', '#4f8c6c'],
    pearl_night:    ['#1d243b', '#414068', '#8d5b7a', '#131829', '#f2a45c', '#7ad1c8'],
    shenzhen_bay:   ['#ebf5f8', '#98cde0', '#2b768f', '#1a2836', '#3ca08e', '#f9efd6'],
    sg_cloud:       ['#e8f7f2', '#96d4c4', '#26786b', '#172b28', '#e6b858', '#ffffff'],
    tiong_bahru:    ['#faf6ec', '#e4d8c0', '#6d7a74', '#22282c', '#c9402b', '#428c7c'],
    marina_dusk:    ['#232c48', '#685e88', '#d48d7a', '#161c30', '#f7ca72', '#7ad4c8'],
    westlake_mist:  ['#f2f7f4', '#bfd6cc', '#5b8278', '#1f2d2c', '#c97e4a', '#fdfbf4'],
    suzhou_garden:  ['#f7f4eb', '#d8d5c8', '#526860', '#1d2428', '#b84836', '#4c7c66'],
    zhoushan_sea:   ['#e7f4fa', '#84c5e0', '#1d668c', '#182636', '#c9402b', '#ffffff']
  };

export function buildSceneSvg(sceneKey: string, stampText?: string): string {
    const p = SCENE_PALETTES[sceneKey] || SCENE_PALETTES.kyoto_autumn;
    const gid = 'g_' + sceneKey.replace(/[^a-z0-9]/gi, '') + '_' + Math.floor(Math.random() * 9000 + 1000);
    const stamp = stampText || '35MM';

    let body = '';
    switch (sceneKey) {
      case 'torii_maple':
        body = `
          <circle cx="272" cy="56" r="24" fill="${p[5]}" opacity="0.88"/>
          <path d="M0,152 Q75,112 155,142 T360,136 L360,225 L0,225 Z" fill="${p[2]}" opacity="0.34"/>
          <path d="M0,168 Q120,145 230,162 T360,154 L360,225 L0,225 Z" fill="${p[3]}" opacity="0.18"/>
          <path d="M128,225 L164,158 L196,158 L232,225 Z" fill="#e6d7c1"/>
          <rect x="150" y="102" width="60" height="7" rx="2" fill="${p[4]}"/>
          <path d="M138,88 Q180,96 222,88 L224,96 Q180,104 136,96 Z" fill="${p[4]}"/>
          <path d="M135,84 Q180,92 225,84 L222,88 Q180,96 138,88 Z" fill="${p[3]}"/>
          <rect x="154" y="96" width="8" height="72" fill="${p[4]}"/>
          <rect x="198" y="96" width="8" height="72" fill="${p[4]}"/>
          <rect x="176" y="95" width="8" height="12" fill="${p[3]}"/>
          <rect x="268" y="150" width="10" height="30" fill="#8b8378"/>
          <polygon points="262,150 284,150 273,138" fill="#6f6960"/>
          <rect x="269" y="146" width="8" height="5" fill="${p[5]}"/>
          <g fill="${p[4]}" opacity="0.9">
            <circle cx="48" cy="52" r="5"/><circle cx="72" cy="70" r="4"/><circle cx="106" cy="46" r="4.5"/>
            <circle cx="298" cy="84" r="5"/><circle cx="322" cy="64" r="4"/><circle cx="256" cy="112" r="3.5"/>
            <circle cx="96" cy="118" r="3.5"/><circle cx="122" cy="138" r="3"/>
          </g>`;
        break;
      case 'bamboo_dawn':
        body = `
          <rect x="0" y="168" width="360" height="57" fill="#3a5e4e" opacity="0.45"/>
          <g stroke="#2a5a44" stroke-linecap="round">
            <line x1="34" y1="0" x2="28" y2="225" stroke-width="9" opacity="0.55"/>
            <line x1="62" y1="0" x2="68" y2="225" stroke-width="6" opacity="0.7"/>
            <line x1="94" y1="0" x2="88" y2="225" stroke-width="11" opacity="0.48"/>
            <line x1="264" y1="0" x2="272" y2="225" stroke-width="10" opacity="0.55"/>
            <line x1="298" y1="0" x2="292" y2="225" stroke-width="7" opacity="0.72"/>
            <line x1="330" y1="0" x2="338" y2="225" stroke-width="12" opacity="0.46"/>
          </g>
          <polygon points="120,0 205,0 165,225 90,225" fill="#fffdf2" opacity="0.26"/>
          <rect x="112" y="142" width="136" height="36" rx="6" fill="#5e3a6e"/>
          <rect x="116" y="148" width="128" height="14" rx="2" fill="#f7e8bc"/>
          <rect x="112" y="166" width="136" height="5" fill="${p[4]}"/>
          <line x1="158" y1="148" x2="158" y2="162" stroke="#5e3a6e" stroke-width="3"/>
          <line x1="202" y1="148" x2="202" y2="162" stroke="#5e3a6e" stroke-width="3"/>
          <line x1="0" y1="181" x2="360" y2="181" stroke="${p[3]}" stroke-width="2.5"/>`;
        break;
      case 'kamogawa_dusk':
        body = `
          <rect x="0" y="140" width="360" height="85" fill="${p[2]}" opacity="0.78"/>
          <path d="M0,140 L360,140 L360,114 L290,114 L290,94 L235,94 L235,108 L185,108 L185,98 L120,98 L120,116 L0,116 Z" fill="${p[3]}" opacity="0.82"/>
          <g fill="${p[4]}">
            <rect x="136" y="114" width="8" height="11" rx="3"/><rect x="164" y="114" width="8" height="11" rx="3"/>
            <rect x="206" y="114" width="8" height="11" rx="3"/><rect x="248" y="110" width="9" height="12" rx="3"/>
            <rect x="274" y="110" width="9" height="12" rx="3"/>
          </g>
          <g fill="${p[5]}" opacity="0.45">
            <rect x="134" y="152" width="14" height="3" rx="1"/><rect x="160" y="164" width="18" height="3" rx="1"/>
            <rect x="204" y="158" width="20" height="3" rx="1"/><rect x="246" y="170" width="22" height="3" rx="1"/>
            <rect x="270" y="184" width="16" height="3" rx="1"/>
          </g>
          <g fill="#d5cfc2"><rect x="44" y="182" width="24" height="9" rx="3"/><rect x="86" y="186" width="24" height="9" rx="3"/><rect x="130" y="190" width="24" height="9" rx="3"/></g>`;
        break;
      case 'bund_sunset':
        body = `
          <circle cx="96" cy="84" r="30" fill="${p[5]}" opacity="0.9"/>
          <rect x="0" y="148" width="360" height="77" fill="${p[2]}" opacity="0.65"/>
          <path d="M0,148 L0,118 L48,118 L54,104 L68,104 L74,118 L112,118 L112,148 Z" fill="${p[3]}" opacity="0.72"/>
          <g fill="${p[3]}" opacity="0.86">
            <rect x="206" y="90" width="22" height="58"/><rect x="234" y="72" width="24" height="76"/>
            <polygon points="282,148 286,52 294,52 298,148"/><rect x="306" y="84" width="20" height="64"/>
          </g>
          <line x1="258" y1="36" x2="258" y2="148" stroke="${p[3]}" stroke-width="3.5"/>
          <circle cx="258" cy="70" r="7" fill="${p[4]}" stroke="${p[3]}" stroke-width="2"/>
          <circle cx="258" cy="112" r="10.5" fill="${p[4]}" stroke="${p[3]}" stroke-width="2"/>
          <g fill="${p[4]}" opacity="0.58">
            <rect x="74" y="158" width="44" height="3" rx="1.5"/><rect x="64" y="168" width="62" height="3" rx="1.5"/>
            <rect x="82" y="178" width="36" height="2.5" rx="1"/><rect x="244" y="164" width="28" height="3" rx="1"/>
          </g>`;
        break;
      case 'xuhui_morning':
        body = `
          <rect x="0" y="154" width="360" height="71" fill="#e7decc"/>
          <path d="M126,225 L168,154 L192,154 L234,225 Z" fill="#cfc3ad"/>
          <rect x="22" y="94" width="96" height="64" fill="#d97b58" opacity="0.82"/>
          <polygon points="16,94 124,94 70,66" fill="#7a3b2e"/>
          <g fill="#fdf6e6"><rect x="38" y="110" width="16" height="24" rx="8"/><rect x="66" y="110" width="16" height="24" rx="8"/><rect x="92" y="110" width="16" height="24" rx="8"/></g>
          <path d="M268,225 L268,118 M268,136 L222,94 M268,130 L316,98" stroke="#5b4636" stroke-width="7" stroke-linecap="round"/>
          <g fill="${p[2]}" opacity="0.72">
            <circle cx="216" cy="78" r="34"/><circle cx="268" cy="64" r="42"/><circle cx="318" cy="84" r="32"/>
            <circle cx="176" cy="54" r="24"/>
          </g>
          <circle cx="294" cy="42" r="14" fill="${p[5]}" opacity="0.75"/>`;
        break;
      case 'vinyl_cafe':
        body = `
          <rect x="26" y="24" width="186" height="118" rx="3" fill="#fdfbf6" stroke="${p[2]}" stroke-width="5"/>
          <line x1="119" y1="24" x2="119" y2="142" stroke="${p[2]}" stroke-width="3.5"/>
          <polygon points="32,28 114,28 84,138 32,138" fill="${p[5]}" opacity="0.45"/>
          <rect x="0" y="148" width="360" height="77" fill="${p[2]}" opacity="0.88"/>
          <circle cx="272" cy="186" r="32" fill="${p[3]}"/><circle cx="272" cy="186" r="11" fill="${p[4]}"/><circle cx="272" cy="186" r="3" fill="#fdfbf6"/>
          <rect x="76" y="164" width="34" height="26" rx="3" fill="#fdfbf6" stroke="${p[3]}" stroke-width="2"/>
          <path d="M110,170 Q122,170 122,178 Q122,185 110,185" fill="none" stroke="#fdfbf6" stroke-width="3"/>
          <path d="M86,158 Q83,148 89,142 M97,158 Q94,146 100,140" fill="none" stroke="#fffdf6" stroke-width="2" opacity="0.7"/>
          <rect x="148" y="168" width="48" height="30" rx="4" fill="#2c3342"/><circle cx="172" cy="183" r="10" fill="#8fa2b4" stroke="#fdfbf6" stroke-width="2"/>`;
        break;
      case 'sayram_blue':
        body = `
          <polygon points="0,126 68,72 132,116 208,62 288,112 360,80 360,136 0,136" fill="#6f9bb3"/>
          <polygon points="68,72 52,92 84,92" fill="#ffffff" opacity="0.92"/>
          <polygon points="208,62 184,90 230,90" fill="#ffffff" opacity="0.95"/>
          <rect x="0" y="128" width="360" height="58" fill="${p[2]}"/>
          <g stroke="#d6f4fb" stroke-width="1.8" opacity="0.55">
            <line x1="36" y1="144" x2="112" y2="144"/><line x1="168" y1="152" x2="262" y2="152"/>
            <line x1="92" y1="166" x2="196" y2="166"/><line x1="254" y1="174" x2="328" y2="174"/>
          </g>
          <path d="M0,182 Q130,172 240,184 T360,176 L360,225 L0,225 Z" fill="${p[5]}"/>
          <path d="M58,196 L58,184 Q74,172 90,184 L90,196 Z" fill="#fdfbf6" stroke="${p[3]}" stroke-width="1.2"/>
          <g fill="#f7da64"><circle cx="164" cy="204" r="2.2"/><circle cx="182" cy="210" r="2.2"/><circle cx="212" cy="202" r="2.2"/><circle cx="286" cy="208" r="2.5"/></g>`;
        break;
      case 'duku_alpine':
        body = `
          <polygon points="0,136 90,56 178,128 268,66 360,122 360,225 0,225" fill="${p[2]}" opacity="0.72"/>
          <polygon points="90,56 68,86 112,86" fill="#ffffff" opacity="0.88"/>
          <path d="M0,162 Q110,128 190,158 T360,144 L360,225 L0,225 Z" fill="#466e56"/>
          <path d="M-10,225 C75,204 125,186 190,176 C246,168 292,158 370,150" fill="none" stroke="#2c3440" stroke-width="18" stroke-linecap="round"/>
          <path d="M-10,225 C75,204 125,186 190,176 C246,168 292,158 370,150" fill="none" stroke="#f5d57a" stroke-width="1.8" stroke-dasharray="9 7"/>
          <rect x="172" y="164" width="32" height="13" rx="3" fill="${p[4]}"/>
          <circle cx="179" cy="178" r="4" fill="#192030"/><circle cx="197" cy="178" r="4" fill="#192030"/>`;
        break;
      case 'alpine_night':
        body = `
          <g fill="${p[5]}">
            <circle cx="52" cy="36" r="1.6"/><circle cx="118" cy="28" r="2"/><circle cx="184" cy="48" r="1.4"/>
            <circle cx="236" cy="26" r="2.2"/><circle cx="294" cy="42" r="1.6"/><circle cx="326" cy="70" r="1.4"/>
            <circle cx="88" cy="68" r="1.3"/><circle cx="152" cy="30" r="1.5"/>
          </g>
          <path d="M276,44 A16,16 0 1,0 296,62 A12,12 0 1,1 276,44 Z" fill="${p[5]}"/>
          <polygon points="0,162 84,96 168,148 258,86 360,154 360,225 0,225" fill="${p[3]}"/>
          <polygon points="78,188 124,142 164,188" fill="#d97b3e"/>
          <polygon points="108,188 124,158 140,188" fill="${p[5]}" opacity="0.88"/>
          <polygon points="216,190 226,166 236,190" fill="${p[4]}"/>
          <polygon points="221,190 226,174 231,190" fill="${p[5]}"/>`;
        break;
      case 'potala_dawn':
        body = `
          <circle cx="72" cy="54" r="22" fill="#fff7dc" opacity="0.92"/>
          <path d="M0,156 Q100,114 182,126 T360,148 L360,225 L0,225 Z" fill="#9c8b7a"/>
          <polygon points="94,158 120,104 242,104 268,158" fill="#fdfaf2" stroke="${p[3]}" stroke-width="1"/>
          <rect x="148" y="80" width="66" height="36" fill="${p[4]}"/>
          <rect x="158" y="74" width="46" height="7" fill="#e8b84b"/>
          <path d="M0,74 Q180,104 360,64" fill="none" stroke="${p[3]}" stroke-width="1"/>
          <g>
            <rect x="34" y="80" width="12" height="10" fill="#2c7ab8"/><rect x="52" y="83" width="12" height="10" fill="#fdfbf6"/>
            <rect x="70" y="86" width="12" height="10" fill="#c9402b"/><rect x="88" y="88" width="12" height="10" fill="#2d8a64"/>
            <rect x="274" y="79" width="12" height="10" fill="#e8b84b"/><rect x="292" y="76" width="12" height="10" fill="#2c7ab8"/>
            <rect x="310" y="72" width="12" height="10" fill="#c9402b"/>
          </g>`;
        break;
      case 'yamdrok_jade':
        body = `
          <polygon points="0,122 86,62 174,108 264,54 360,102 360,140 0,140" fill="#7c98ad"/>
          <polygon points="264,54 242,84 286,84" fill="#ffffff" opacity="0.94"/>
          <path d="M0,136 L360,136 L360,225 L0,225 Z" fill="#b39c7e"/>
          <path d="M-10,148 C82,138 140,186 210,164 C264,146 312,172 370,154 L370,196 C296,208 230,184 156,204 C88,222 36,184 -10,192 Z" fill="${p[2]}"/>
          <path d="M24,158 C88,154 144,188 214,172" fill="none" stroke="#9be9f4" stroke-width="2" opacity="0.7"/>
          <g fill="#5b544c"><ellipse cx="64" cy="204" rx="16" ry="6"/><ellipse cx="64" cy="197" rx="12" ry="5"/><ellipse cx="64" cy="191" rx="7" ry="4"/></g>`;
        break;
      case 'tibet_rail':
        body = `
          <polygon points="0,124 102,68 206,118 308,60 360,96 360,144 0,144" fill="#89a7bc"/>
          <rect x="0" y="138" width="360" height="87" fill="#c8b896"/>
          <path d="M0,152 L360,152 L360,164 L0,164 Z" fill="#7c766e"/>
          <g fill="#c8b896"><path d="M36,190 A22,22 0 0,1 80,190 L80,225 L36,225 Z"/><path d="M116,190 A22,22 0 0,1 160,190 L160,225 L116,225 Z"/><path d="M196,190 A22,22 0 0,1 240,190 L240,225 L196,225 Z"/><path d="M276,190 A22,22 0 0,1 320,190 L320,225 L276,225 Z"/></g>
          <rect x="64" y="134" width="234" height="18" rx="3" fill="${p[4]}"/>
          <rect x="64" y="145" width="234" height="3" fill="${p[5]}"/>
          <g fill="#fdf6dc"><rect x="78" y="138" width="16" height="5"/><rect x="104" y="138" width="16" height="5"/><rect x="130" y="138" width="16" height="5"/><rect x="156" y="138" width="16" height="5"/><rect x="182" y="138" width="16" height="5"/><rect x="208" y="138" width="16" height="5"/><rect x="234" y="138" width="16" height="5"/><rect x="260" y="138" width="16" height="5"/></g>`;
        break;
      case 'xian_wall':
        body = `
          <circle cx="290" cy="56" r="20" fill="${p[5]}" opacity="0.85"/>
          <polygon points="106,104 180,68 254,104" fill="${p[3]}"/>
          <polygon points="122,126 180,96 238,126" fill="${p[3]}"/>
          <rect x="134" y="102" width="92" height="38" fill="#8b3b2e"/>
          <rect x="0" y="140" width="360" height="85" fill="#635d64"/>
          <g fill="#7d767e"><rect x="12" y="132" width="24" height="10"/><rect x="52" y="132" width="24" height="10"/><rect x="92" y="132" width="24" height="10"/><rect x="244" y="132" width="24" height="10"/><rect x="284" y="132" width="24" height="10"/><rect x="324" y="132" width="24" height="10"/></g>
          <g fill="${p[4]}"><circle cx="72" cy="148" r="6"/><circle cx="142" cy="148" r="6"/><circle cx="218" cy="148" r="6"/><circle cx="288" cy="148" r="6"/></g>`;
        break;
      case 'xian_rain':
        body = `
          <rect x="0" y="168" width="360" height="57" fill="#707f8a" opacity="0.65"/>
          <g fill="#736658">
            <rect x="150" y="132" width="60" height="36"/><rect x="156" y="106" width="48" height="26"/>
            <rect x="162" y="84" width="36" height="22"/><rect x="168" y="64" width="24" height="20"/>
            <polygon points="164,64 196,64 180,46"/>
          </g>
          <g stroke="#ffffff" stroke-width="1" opacity="0.45">
            <line x1="44" y1="24" x2="36" y2="56"/><line x1="94" y1="40" x2="86" y2="72"/>
            <line x1="256" y1="22" x2="248" y2="54"/><line x1="308" y1="48" x2="300" y2="80"/>
            <line x1="128" y1="62" x2="120" y2="94"/><line x1="228" y1="74" x2="220" y2="106"/>
          </g>
          <ellipse cx="118" cy="196" rx="22" ry="5" fill="none" stroke="#fdfbf6" stroke-width="1.2" opacity="0.6"/>
          <ellipse cx="246" cy="204" rx="18" ry="4" fill="none" stroke="#fdfbf6" stroke-width="1.2" opacity="0.5"/>`;
        break;
      case 'stele_ink':
        body = `
          <rect x="44" y="42" width="272" height="156" fill="#ebe2cf" stroke="#8c7d65" stroke-width="2"/>
          <rect x="128" y="62" width="104" height="122" fill="#2a2d34"/>
          <g stroke="#e8e0cf" stroke-width="1.4" opacity="0.65">
            <line x1="146" y1="80" x2="146" y2="162"/><line x1="164" y1="80" x2="164" y2="162"/>
            <line x1="182" y1="80" x2="182" y2="162"/><line x1="200" y1="80" x2="200" y2="162"/>
            <line x1="214" y1="80" x2="214" y2="142"/>
          </g>
          <rect x="140" y="156" width="12" height="12" fill="${p[4]}" opacity="0.88"/>
          <path d="M56,198 Q78,120 96,52 M78,198 Q92,138 112,86" fill="none" stroke="#4f6b58" stroke-width="3" opacity="0.72"/>`;
        break;
      case 'erhai_breeze':
        body = `
          <path d="M0,124 Q84,54 176,102 T360,82 L360,136 L0,136 Z" fill="#5e879c"/>
          <path d="M22,94 Q138,76 254,96 Q312,102 354,88" fill="none" stroke="#ffffff" stroke-width="12" stroke-linecap="round" opacity="0.72"/>
          <rect x="0" y="134" width="360" height="91" fill="${p[2]}"/>
          <polygon points="104,225 148,162 212,162 256,225" fill="#b88c60"/>
          <g stroke="${p[3]}" stroke-width="2.2" fill="none">
            <circle cx="164" cy="182" r="11"/><circle cx="198" cy="182" r="11"/>
            <polyline points="164,182 178,166 198,182 184,166 172,166"/>
          </g>
          <path d="M74,66 Q82,58 90,66 Q98,58 106,66 M246,56 Q252,50 258,56 Q264,50 270,56" fill="none" stroke="#ffffff" stroke-width="2"/>`;
        break;
      case 'lijiang_snow':
        body = `
          <polygon points="0,136 86,44 152,98 214,36 284,104 360,64 360,142 0,142" fill="#7ba8c2"/>
          <polygon points="86,44 58,82 114,82" fill="#ffffff" opacity="0.95"/>
          <polygon points="214,36 184,78 244,78" fill="#ffffff" opacity="0.96"/>
          <rect x="0" y="140" width="360" height="85" fill="${p[5]}"/>
          <polygon points="86,214 58,176 114,176" fill="#ffffff" opacity="0.34"/>
          <polygon points="214,220 184,178 244,178" fill="#ffffff" opacity="0.36"/>
          <path d="M0,142 L68,142 L56,124 L0,124 Z" fill="${p[3]}" opacity="0.75"/>`;
        break;
      case 'shangrila_gold':
        body = `
          <circle cx="180" cy="64" r="34" fill="${p[5]}" opacity="0.88"/>
          <path d="M0,156 Q90,118 180,136 T360,142 L360,225 L0,225 Z" fill="${p[2]}" opacity="0.58"/>
          <rect x="118" y="106" width="124" height="52" fill="#f7efe0"/>
          <rect x="134" y="88" width="92" height="22" fill="#b8422e"/>
          <polygon points="124,88 236,88 180,68" fill="${p[4]}"/>
          <path d="M0,186 Q95,168 185,184 T360,174 L360,225 L0,225 Z" fill="#fffaf0" opacity="0.55"/>`;
        break;
      case 'gulangyu_sea':
        body = `
          <rect x="0" y="142" width="360" height="83" fill="${p[2]}"/>
          <path d="M0,154 Q88,136 168,156 L168,225 L0,225 Z" fill="#527e62"/>
          <rect x="34" y="106" width="76" height="52" fill="${p[4]}"/>
          <polygon points="26,106 118,106 72,82" fill="#823426"/>
          <g fill="#fdf6e6"><rect x="46" y="120" width="12" height="18" rx="6"/><rect x="66" y="120" width="12" height="18" rx="6"/><rect x="86" y="120" width="12" height="18" rx="6"/></g>
          <rect x="276" y="92" width="14" height="54" fill="#ffffff"/>
          <polygon points="273,92 293,92 283,78" fill="${p[4]}"/>
          <path d="M210,186 L256,186 L264,174 L204,174 Z" fill="#ffffff"/>`;
        break;
      case 'ferry_sunset':
        body = `
          <circle cx="180" cy="116" r="34" fill="${p[4]}" opacity="0.95"/>
          <rect x="0" y="138" width="360" height="87" fill="${p[2]}"/>
          <g fill="${p[4]}" opacity="0.62">
            <rect x="136" y="146" width="88" height="4" rx="2"/><rect x="120" y="158" width="120" height="4" rx="2"/>
            <rect x="144" y="170" width="72" height="3" rx="1.5"/><rect x="158" y="182" width="44" height="3" rx="1.5"/>
          </g>
          <path d="M72,160 L156,160 L166,144 L64,144 Z" fill="#ffffff"/>
          <rect x="84" y="132" width="52" height="12" fill="${p[5]}"/>
          <path d="M250,64 Q258,56 266,64 Q274,56 282,64" fill="none" stroke="${p[3]}" stroke-width="1.8"/>`;
        break;
      case 'quanzhou_dusk':
        body = `
          <circle cx="180" cy="78" r="24" fill="${p[5]}" opacity="0.86"/>
          <rect x="0" y="166" width="360" height="59" fill="#5e4954"/>
          <g fill="#42363e">
            <polygon points="102,168 112,72 122,168"/><polygon points="238,168 248,72 258,168"/>
            <rect x="96" y="96" width="32" height="4"/><rect x="94" y="122" width="36" height="4"/><rect x="92" y="146" width="40" height="4"/>
            <rect x="232" y="96" width="32" height="4"/><rect x="230" y="122" width="36" height="4"/><rect x="228" y="146" width="40" height="4"/>
          </g>
          <path d="M0,180 Q90,162 180,174 T360,168 L360,225 L0,225 Z" fill="${p[4]}" opacity="0.72"/>`;
        break;
      case 'paris_seine':
        body = `
          <path d="M180,34 L173,144 L160,144 L176,112 L184,112 L200,144 L187,144 Z" fill="${p[3]}" opacity="0.72"/>
          <line x1="168" y1="104" x2="192" y2="104" stroke="${p[3]}" stroke-width="2.5"/>
          <line x1="172" y1="80" x2="188" y2="80" stroke="${p[3]}" stroke-width="2"/>
          <rect x="0" y="144" width="360" height="81" fill="${p[2]}" opacity="0.72"/>
          <path d="M0,152 L360,152 L360,174 Q270,148 180,174 Q90,148 0,174 Z" fill="#e6dcc8"/>
          <rect x="22" y="122" width="54" height="26" fill="#2f6656"/>
          <rect x="284" y="122" width="54" height="26" fill="#2f6656"/>`;
        break;
      case 'orsay_gold':
        body = `
          <rect x="0" y="0" width="360" height="225" fill="${p[3]}" opacity="0.22"/>
          <circle cx="180" cy="112" r="74" fill="${p[5]}" stroke="${p[3]}" stroke-width="9"/>
          <circle cx="180" cy="112" r="62" fill="none" stroke="${p[4]}" stroke-width="3"/>
          <line x1="180" y1="112" x2="180" y2="66" stroke="${p[3]}" stroke-width="4.5" stroke-linecap="round"/>
          <line x1="180" y1="112" x2="218" y2="124" stroke="${p[3]}" stroke-width="3.5" stroke-linecap="round"/>
          <circle cx="180" cy="112" r="5" fill="${p[4]}"/>
          <path d="M114,142 L142,142 L142,126 L166,126 L166,148 L244,148" fill="none" stroke="${p[2]}" stroke-width="2" opacity="0.45"/>`;
        break;
      case 'nice_azure':
        body = `
          <rect x="0" y="114" width="360" height="72" fill="${p[2]}"/>
          <path d="M0,172 Q160,150 360,192 L360,225 L0,225 Z" fill="#ece2cc"/>
          <path d="M64,174 A26,18 0 0,1 116,174 Z" fill="${p[4]}"/>
          <line x1="90" y1="174" x2="90" y2="202" stroke="${p[3]}" stroke-width="2"/>
          <path d="M148,180 A26,18 0 0,1 200,180 Z" fill="#26849c"/>
          <line x1="174" y1="180" x2="174" y2="208" stroke="${p[3]}" stroke-width="2"/>
          <path d="M294,202 L294,110 M294,114 L264,126 M294,114 L326,122 M294,114 L276,94 M294,114 L318,98" stroke="#366c4c" stroke-width="3.5" stroke-linecap="round"/>`;
        break;
      case 'venice_canal':
        body = `
          <rect x="0" y="144" width="360" height="81" fill="${p[2]}"/>
          <rect x="0" y="64" width="84" height="82" fill="#d97b54"/>
          <rect x="276" y="72" width="84" height="74" fill="#e6b06a"/>
          <g fill="#fdf6e6"><rect x="16" y="84" width="14" height="22" rx="7"/><rect x="46" y="84" width="14" height="22" rx="7"/><rect x="294" y="92" width="14" height="22" rx="7"/><rect x="324" y="92" width="14" height="22" rx="7"/></g>
          <path d="M84,144 Q180,96 276,144 L276,158 Q180,122 84,158 Z" fill="#efe6d6"/>
          <path d="M116,186 Q182,202 248,184 Q242,196 182,204 Q124,196 116,186 Z" fill="${p[3]}"/>
          <g fill="${p[5]}" opacity="0.52"><rect x="96" y="166" width="32" height="3"/><rect x="228" y="172" width="36" height="3"/></g>`;
        break;
      case 'swiss_alps':
        body = `
          <polygon points="0,136 96,46 164,108 238,34 316,112 360,82 360,148 0,148" fill="#6f90a8"/>
          <polygon points="96,46 68,86 122,86" fill="#ffffff"/><polygon points="238,34 208,82 268,82" fill="#ffffff"/>
          <rect x="0" y="146" width="360" height="79" fill="${p[2]}"/>
          <path d="M0,164 L360,146 L360,158 L0,176 Z" fill="#dcd4c4"/>
          <rect x="116" y="138" width="114" height="16" rx="3" fill="${p[4]}"/>
          <g fill="#fffdf6"><rect x="128" y="142" width="18" height="6"/><rect x="154" y="142" width="18" height="6"/><rect x="180" y="142" width="18" height="6"/><rect x="206" y="142" width="16" height="6"/></g>`;
        break;
      case 'florence_amber':
        body = `
          <circle cx="288" cy="58" r="24" fill="${p[5]}" opacity="0.9"/>
          <path d="M126,152 Q126,76 184,76 Q242,76 242,152 Z" fill="${p[4]}"/>
          <rect x="176" y="54" width="16" height="24" fill="#fdf6e8"/>
          <rect x="92" y="64" width="24" height="92" fill="#efe4d2" stroke="#9e6d52" stroke-width="1.5"/>
          <path d="M0,152 L360,152 L360,225 L0,225 Z" fill="#704a42"/>
          <g fill="#a4543c"><polygon points="18,162 66,144 114,162"/><polygon points="220,164 274,146 334,164"/></g>`;
        break;
      case 'sf_fog':
        body = `
          <rect x="0" y="152" width="360" height="73" fill="${p[2]}" opacity="0.65"/>
          <g stroke="${p[4]}" fill="none">
            <rect x="98" y="52" width="12" height="122" fill="${p[4]}" stroke="none"/>
            <rect x="248" y="68" width="10" height="106" fill="${p[4]}" stroke="none"/>
            <path d="M0,118 Q50,136 104,54 Q178,142 253,70 Q306,132 360,122" stroke-width="3.2"/>
            <line x1="0" y1="138" x2="360" y2="138" stroke-width="5"/>
          </g>
          <path d="M0,174 Q78,154 156,172 T360,162 L360,200 Q260,192 174,204 T0,196 Z" fill="#ffffff" opacity="0.72"/>`;
        break;
      case 'seattle_mist':
        body = `
          <polygon points="186,138 268,66 350,138" fill="#88a4b2" opacity="0.58"/>
          <polygon points="268,66 244,90 292,90" fill="#ffffff" opacity="0.88"/>
          <rect x="0" y="152" width="360" height="73" fill="${p[2]}" opacity="0.72"/>
          <path d="M108,152 L116,74 L122,74 L130,152 Z" fill="${p[3]}"/>
          <ellipse cx="119" cy="72" rx="28" ry="7" fill="${p[3]}"/>
          <line x1="119" y1="48" x2="119" y2="72" stroke="${p[3]}" stroke-width="2.5"/>`;
        break;
      case 'nyc_golden':
        body = `
          <g fill="${p[2]}" opacity="0.76">
            <rect x="26" y="72" width="34" height="114"/><rect x="68" y="48" width="42" height="138"/>
            <rect x="118" y="84" width="30" height="102"/><rect x="218" y="56" width="38" height="130"/>
            <rect x="264" y="82" width="44" height="104"/>
          </g>
          <rect x="166" y="34" width="34" height="152" fill="${p[3]}" opacity="0.85"/>
          <line x1="183" y1="14" x2="183" y2="34" stroke="${p[3]}" stroke-width="2.5"/>
          <path d="M0,164 L360,164 L360,225 L0,225 Z" fill="#527858"/>
          <path d="M60,225 L154,164 L206,164 L300,225 Z" fill="#dfd4be"/>`;
        break;
      case 'chiangmai_leaf':
        body = `
          <rect x="0" y="148" width="360" height="77" fill="#c79e6e"/>
          <g fill="${p[2]}" opacity="0.72">
            <ellipse cx="52" cy="64" rx="48" ry="18" transform="rotate(-18 52 64)"/>
            <ellipse cx="308" cy="58" rx="52" ry="18" transform="rotate(20 308 58)"/>
          </g>
          <circle cx="130" cy="66" r="14" fill="${p[4]}" opacity="0.85"/>
          <circle cx="230" cy="74" r="12" fill="${p[4]}" opacity="0.8"/>
          <line x1="130" y1="0" x2="130" y2="52" stroke="${p[3]}" stroke-width="1.4"/>
          <line x1="230" y1="0" x2="230" y2="62" stroke="${p[3]}" stroke-width="1.4"/>
          <rect x="144" y="160" width="96" height="46" rx="4" fill="#fdfbf6" stroke="${p[3]}" stroke-width="2"/>
          <rect x="88" y="162" width="26" height="36" rx="4" fill="#d99052" stroke="#fdfbf6" stroke-width="2"/>`;
        break;
      case 'doi_suthep':
        body = `
          <circle cx="268" cy="64" r="24" fill="${p[5]}" opacity="0.9"/>
          <path d="M0,160 Q110,118 220,146 T360,136 L360,225 L0,225 Z" fill="${p[2]}" opacity="0.75"/>
          <polygon points="154,168 180,58 206,168" fill="${p[4]}"/>
          <rect x="142" y="154" width="76" height="16" fill="#d4962c"/>
          <g fill="${p[5]}" opacity="0.82"><circle cx="76" cy="56" r="5"/><circle cx="118" cy="40" r="4"/><circle cx="314" cy="96" r="4.5"/></g>`;
        break;
      case 'bangkok_dusk':
        body = `
          <rect x="0" y="148" width="360" height="77" fill="${p[2]}"/>
          <polygon points="156,148 180,52 204,148" fill="#fdf6e4"/>
          <polygon points="122,148 136,96 150,148" fill="#efe4ce"/>
          <polygon points="210,148 224,96 238,148" fill="#efe4ce"/>
          <path d="M62,184 L168,184 L156,196 L74,196 Z" fill="${p[3]}"/>
          <g fill="${p[4]}" opacity="0.5"><rect x="166" y="164" width="28" height="3"/><rect x="160" y="176" width="40" height="3"/></g>`;
        break;
      case 'chengdu_tea':
        body = `
          <path d="M0,152 L360,152 L360,225 L0,225 Z" fill="#dcd2be"/>
          <g stroke="${p[2]}" stroke-width="4" opacity="0.65"><line x1="48" y1="0" x2="42" y2="160"/><line x1="68" y1="0" x2="72" y2="160"/><line x1="306" y1="0" x2="314" y2="160"/></g>
          <ellipse cx="180" cy="176" rx="52" ry="18" fill="${p[4]}" opacity="0.88"/>
          <path d="M162,170 Q180,186 198,170 L194,158 L166,158 Z" fill="#fdfbf6" stroke="${p[3]}" stroke-width="1.5"/>
          <ellipse cx="180" cy="158" rx="15" ry="4" fill="#d9e8e0" stroke="${p[3]}" stroke-width="1.2"/>`;
        break;
      case 'gongga_gold':
        body = `
          <polygon points="0,158 92,78 164,122 232,46 312,118 360,92 360,178 0,178" fill="#4b5374"/>
          <polygon points="232,46 202,94 264,94" fill="${p[4]}"/>
          <polygon points="92,78 72,108 114,108" fill="#f0a868" opacity="0.85"/>
          <path d="M0,164 Q80,146 168,162 T360,154 L360,225 L0,225 Z" fill="${p[5]}" opacity="0.72"/>`;
        break;
      case 'siguniang_star':
        body = `
          <g fill="${p[4]}" opacity="0.85">
            <circle cx="48" cy="34" r="1.6"/><circle cx="104" cy="24" r="2"/><circle cx="148" cy="46" r="1.4"/>
            <circle cx="218" cy="28" r="2.2"/><circle cx="272" cy="40" r="1.6"/><circle cx="316" cy="26" r="1.8"/>
            <circle cx="182" cy="58" r="1.5"/><circle cx="76" cy="64" r="1.3"/>
          </g>
          <path d="M30,110 Q180,38 330,18" fill="none" stroke="#a6c4ee" stroke-width="24" opacity="0.16"/>
          <polygon points="0,172 64,104 114,132 162,84 212,126 258,72 308,128 360,96 360,225 0,225" fill="${p[3]}"/>`;
        break;
      case 'beijing_ginkgo':
        body = `
          <rect x="0" y="96" width="360" height="129" fill="${p[2]}"/>
          <path d="M0,96 L360,96 L360,84 L0,84 Z" fill="${p[4]}"/>
          <path d="M236,84 Q288,82 346,56 L346,72 Q290,94 236,92 Z" fill="${p[3]}"/>
          <g fill="${p[4]}">
            <circle cx="62" cy="54" r="24" opacity="0.88"/><circle cx="102" cy="46" r="28" opacity="0.92"/><circle cx="136" cy="64" r="20" opacity="0.85"/>
            <ellipse cx="94" cy="142" rx="6" ry="3.5" transform="rotate(24 94 142)"/>
            <ellipse cx="152" cy="166" rx="6" ry="3.5" transform="rotate(-18 152 166)"/>
            <ellipse cx="222" cy="136" rx="5.5" ry="3" transform="rotate(30 222 136)"/>
            <ellipse cx="276" cy="178" rx="6" ry="3.5" transform="rotate(-12 276 178)"/>
          </g>`;
        break;
      case 'beijing_snow':
        body = `
          <rect x="0" y="156" width="360" height="69" fill="#ffffff"/>
          <rect x="92" y="88" width="176" height="72" fill="#828b96"/>
          <rect x="148" y="108" width="64" height="52" fill="${p[4]}"/>
          <polygon points="78,90 282,90 264,70 96,70" fill="#464e5a"/>
          <path d="M84,88 Q180,74 276,88" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/>
          <circle cx="134" cy="112" r="7" fill="${p[4]}"/><circle cx="226" cy="112" r="7" fill="${p[4]}"/>`;
        break;
      case 'liangma_night':
        body = `
          <rect x="0" y="146" width="360" height="79" fill="${p[3]}"/>
          <path d="M0,146 L360,146 L360,136 Q180,104 0,136 Z" fill="${p[2]}"/>
          <g fill="${p[4]}"><circle cx="88" cy="126" r="4"/><circle cx="180" cy="118" r="4.5"/><circle cx="272" cy="126" r="4"/></g>
          <g fill="${p[5]}" opacity="0.52"><rect x="74" y="166" width="28" height="3"/><rect x="162" y="174" width="36" height="3"/><rect x="256" y="168" width="30" height="3"/></g>`;
        break;
      case 'gz_arcade':
        body = `
          <polygon points="274,152 282,42 290,42 298,152" fill="${p[2]}" opacity="0.72"/>
          <rect x="20" y="88" width="196" height="104" fill="${p[4]}"/>
          <g fill="#fdf6e6"><path d="M38,192 L38,144 A22,22 0 0,1 82,144 L82,192 Z"/><path d="M98,192 L98,144 A22,22 0 0,1 142,144 L142,192 Z"/><path d="M158,192 L158,144 A22,22 0 0,1 202,144 L202,192 Z"/></g>
          <circle cx="246" cy="134" r="36" fill="${p[5]}" opacity="0.78"/>`;
        break;
      case 'pearl_night':
        body = `
          <rect x="0" y="144" width="360" height="81" fill="${p[3]}"/>
          <g fill="${p[1]}"><rect x="34" y="82" width="26" height="62"/><rect x="68" y="64" width="32" height="80"/><rect x="262" y="76" width="30" height="68"/><rect x="300" y="92" width="26" height="52"/></g>
          <path d="M170,144 Q180,96 174,38 L186,38 Q180,96 190,144 Z" fill="${p[4]}"/>
          <g fill="${p[5]}" opacity="0.56"><rect x="164" y="160" width="32" height="3"/><rect x="64" y="170" width="36" height="3"/><rect x="260" y="166" width="34" height="3"/></g>`;
        break;
      case 'shenzhen_bay':
        body = `
          <rect x="0" y="138" width="360" height="87" fill="${p[2]}"/>
          <g fill="#3a657a" opacity="0.72"><rect x="196" y="76" width="22" height="62"/><rect x="224" y="54" width="26" height="84"/><rect x="256" y="82" width="24" height="56"/><rect x="286" y="68" width="22" height="70"/></g>
          <path d="M0,180 Q130,164 260,192 L360,210 L360,225 L0,225 Z" fill="#e6dcc6"/>
          <path d="M58,194 L58,128 M58,132 L34,144 M58,132 L84,142" stroke="${p[4]}" stroke-width="3.5" stroke-linecap="round"/>`;
        break;
      case 'sg_cloud':
        body = `
          <path d="M62,172 A118,108 0 0,1 298,172 Z" fill="#ffffff" opacity="0.55" stroke="${p[2]}" stroke-width="2.5"/>
          <path d="M138,172 L154,90 L206,90 L222,172 Z" fill="#3a8a6c"/>
          <rect x="174" y="94" width="12" height="78" fill="#d8f4f8" opacity="0.88"/>
          <path d="M44,172 L44,118 M30,118 Q44,102 58,118" fill="none" stroke="${p[2]}" stroke-width="4"/>
          <path d="M316,172 L316,118 M302,118 Q316,102 330,118" fill="none" stroke="${p[2]}" stroke-width="4"/>`;
        break;
      case 'tiong_bahru':
        body = `
          <rect x="44" y="74" width="272" height="118" rx="18" fill="#fdfbf4" stroke="${p[2]}" stroke-width="2.5"/>
          <rect x="44" y="138" width="272" height="8" fill="${p[5]}"/>
          <g fill="${p[3]}" opacity="0.72"><rect x="74" y="96" width="38" height="24" rx="2"/><rect x="128" y="96" width="38" height="24" rx="2"/><rect x="182" y="96" width="38" height="24" rx="2"/></g>
          <path d="M244,192 L244,154 L294,154 L294,192 Z" fill="${p[4]}" opacity="0.85"/>`;
        break;
      case 'marina_dusk':
        body = `
          <rect x="0" y="146" width="360" height="79" fill="${p[3]}"/>
          <rect x="136" y="74" width="18" height="72" fill="${p[1]}"/><rect x="170" y="74" width="18" height="72" fill="${p[1]}"/><rect x="204" y="74" width="18" height="72" fill="${p[1]}"/>
          <path d="M114,74 Q180,62 248,72 L242,82 Q180,76 118,82 Z" fill="${p[4]}"/>
          <g fill="${p[5]}" opacity="0.5"><rect x="132" y="164" width="96" height="3"/><rect x="148" y="176" width="64" height="3"/></g>`;
        break;
      case 'westlake_mist':
        body = `
          <path d="M0,126 Q96,88 184,114 T360,104 L360,144 L0,144 Z" fill="#89a89e" opacity="0.62"/>
          <rect x="0" y="140" width="360" height="85" fill="#bfd8d2"/>
          <path d="M62,158 Q180,112 298,158 L298,168 Q180,132 62,168 Z" fill="#f2ece0" stroke="#7d847c" stroke-width="1.2"/>
          <polygon points="274,108 282,78 290,108" fill="${p[4]}"/>
          <path d="M28,0 Q34,54 24,104 M44,0 Q52,60 40,112 M60,0 Q66,48 56,96" fill="none" stroke="#4f826a" stroke-width="2" opacity="0.72"/>`;
        break;
      case 'suzhou_garden':
        body = `
          <rect x="0" y="0" width="360" height="225" fill="#f4efe4"/>
          <circle cx="180" cy="116" r="68" fill="#dbe6df" stroke="#5a6560" stroke-width="4"/>
          <path d="M120,148 Q180,136 240,148 L240,184 L120,184 Z" fill="#4f7c72" opacity="0.65"/>
          <path d="M138,72 Q168,84 198,68" fill="none" stroke="#2d343c" stroke-width="5"/>
          <path d="M214,174 L218,74 M228,174 L224,86" stroke="${p[5]}" stroke-width="3.5"/>
          <circle cx="158" cy="162" r="4" fill="${p[4]}"/>`;
        break;
      case 'zhoushan_sea':
        body = `
          <circle cx="272" cy="64" r="22" fill="#fff6d4"/>
          <rect x="0" y="138" width="360" height="87" fill="${p[2]}"/>
          <path d="M0,152 L134,152 L162,225 L0,225 Z" fill="#4f6472"/>
          <rect x="78" y="76" width="20" height="78" fill="#ffffff" stroke="${p[3]}" stroke-width="1.2"/>
          <rect x="78" y="98" width="20" height="14" fill="${p[4]}"/>
          <polygon points="74,76 102,76 88,60" fill="${p[4]}"/>
          <polygon points="98,68 250,42 250,86 98,76" fill="#fff9df" opacity="0.34"/>`;
        break;
      default:
        body = `
          <circle cx="268" cy="58" r="22" fill="${p[5]}" opacity="0.88"/>
          <path d="M0,148 Q95,96 190,136 T360,118 L360,225 L0,225 Z" fill="${p[2]}" opacity="0.65"/>
          <path d="M0,174 Q130,152 248,176 T360,164 L360,225 L0,225 Z" fill="${p[3]}" opacity="0.4"/>`;
        break;
    }

    return (
      `<svg viewBox="0 0 360 225" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${stamp}">` +
        `<defs>` +
          `<linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">` +
            `<stop offset="0%" stop-color="${p[0]}"/>` +
            `<stop offset="58%" stop-color="${p[1]}"/>` +
            `<stop offset="100%" stop-color="${p[2]}"/>` +
          `</linearGradient>` +
        `</defs>` +
        `<rect width="360" height="225" fill="url(#${gid})"/>` +
        body +
        `<rect x="7" y="7" width="346" height="211" fill="none" stroke="rgba(253,251,246,0.52)" stroke-width="1"/>` +
        `<rect x="16" y="192" width="76" height="17" rx="1.5" fill="rgba(25,32,48,0.68)"/>` +
        `<text x="54" y="203.5" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="8.5" font-weight="700" letter-spacing="0.8" fill="#fdfbf6">${stamp}</text>` +
      `</svg>`
    );
  }

export function makePhoto(
  id: string,
  scene: string,
  stamp: string,
  date: string,
  exif: string,
  titleZh: string,
  titleEn: string,
  capZh: string,
  capEn: string
): LifeTripPhoto {
  return {
    id,
    scene,
    date,
    exif,
    title: { zh: titleZh, en: titleEn },
    caption: { zh: capZh, en: capEn },
    svg: buildSceneSvg(scene, stamp),
  };
}

/* --------------------------------------------------------------------------
 * 2. CHRONOLOGICAL TRAVEL MEMORIES DATABASE (16 TRIPS, 48 ILLUSTRATIONS)
 * -------------------------------------------------------------------------- */
export const LIFE_TRIPS: LifeTrip[] = [
    {
      id: 'trip-chengdu',
      sortDate: '2017-09',
      targetKind: 'cn',
      targetId: '510000',
      targetCityZh: '成都市',
      targetCityEn: 'Chengdu',
      fromHub: 'chongqing',
      toHub: 'chengdu',
      isResidence: 'past',
      time: { zh: '2017.09 — 2021.06', en: '2017.09 — 2021.06' },
      people: { zh: '与大学室友同行 · 2人', en: 'With college roommate · 2 people' },
      peopleCount: 2,
      transport: 'hsr',
      transportLabel: { zh: '成渝高铁 · HSR', en: 'High-Speed Rail (HSR)' },
      origin: { zh: '重庆北站', en: 'Chongqing North' },
      destination: { zh: '四川 · 成都市', en: 'Chengdu, Sichuan' },
      title: { zh: '锦城四年 · 开源社团与川西雪峰', en: 'Four Years in Chengdu · Code & Alpine Peaks' },
      description: {
        zh: '拖着两只帆布行李箱坐成渝高铁来到成都，开启了改变轨迹的四年大学时光。白天泡在图书馆和机房里手写微内核与软光栅器，周末便一头扎进锦江茶馆或背上胶片机奔赴贡嘎与四姑娘山的旷野星空。',
        en: 'Arrived in Chengdu by high-speed rail with two canvas suitcases for four transformative university years — writing my first micro-kernel and 3D rasterizer by weekday, chasing golden Minya Konka sunrises and Jinjiang teahouses by weekend.'
      },
      tags: {
        zh: ['#曾居地', '#大学四年', '#川西胶片', '#系统工程启蒙'],
        en: ['#PastHome', '#UniversityYears', '#WestSichuanFilm', '#SystemsOrigins']
      },
      gallery: [
        makePhoto('cd-1', 'chengdu_tea', 'CHENGDU', '2018.04', 'CANON AE-1 · 50mm · FUJI C200',
          '锦江畔 · 竹影与盖碗茶', 'Jinjiang River · Bamboo & Gaiwan Tea',
          '周末下午在老茶馆里一坐就是半天，翻着《深入理解计算机系统》，听竹叶在微风里沙沙作响。',
          'Long weekend afternoons in a riverside teahouse reading CS:APP under rustling bamboo shade.'),
        makePhoto('cd-2', 'gongga_gold', 'GONGGA', '2020.10', 'LEICA M6 · 35mm · KODAK EKTAR',
          '川西子梅垭口 · 贡嘎日照金山', 'Zimei Pass · Minya Konka Alpenglow',
          '海拔四千五百米的寒风里守候了两个小时，云海裂开的刹那，蜀山之王披上熔金晚霞。',
          'Two freezing hours at 4,500m rewarded as the cloud sea parted over Minya Konka’s gilded summit.'),
        makePhoto('cd-3', 'siguniang_star', 'SIGUNIANG', '2019.08', 'SONY A7III · 24mm f/1.4 · 15s',
          '四姑娘山 · 双桥沟银河夜', 'Mt. Siguniang · Shuangqiao Milky Way',
          '和社团伙伴徒步露营，零点钻出帐篷时，整条银河像瀑布一样垂挂在四座雪峰之上。',
          'Stepped out of our alpine tent at midnight to find the Milky Way cascading over all four peaks.')
      ],
      videoReel: {
        title: { zh: '锦城四年 · 从竹影茶馆到川西雪线', en: 'Chengdu Reel · Bamboo Teahouses to Snowlines' },
        duration: '00:18',
        theme: 'chengdu_bamboo',
        subtitle: { zh: '2017–2021 · 成渝高铁出发 · 四川成都 / 甘孜 / 阿坝', en: '2017–2021 · Chengdu, Ganzi & Aba, Sichuan' }
      }
    },
    {
      id: 'trip-beijing',
      sortDate: '2021-07',
      targetKind: 'cn',
      targetId: '110000',
      targetCityZh: '北京市',
      targetCityEn: 'Beijing',
      fromHub: 'chengdu',
      toHub: 'beijing',
      isResidence: 'past',
      time: { zh: '2021.07 — 2024.02', en: '2021.07 — 2024.02' },
      people: { zh: '独自北上赴任 · 1人', en: 'Solo relocation north · 1 person' },
      peopleCount: 1,
      transport: 'hsr',
      transportLabel: { zh: '京昆高铁 · HSR', en: 'High-Speed Rail (HSR)' },
      origin: { zh: '成都东站', en: 'Chengdu East' },
      destination: { zh: '北京市', en: 'Beijing' },
      title: { zh: '京华三年 · 银杏红墙与内核调试夜', en: 'Three Years in Beijing · Ginkgo Walls & Kernel Nights' },
      description: {
        zh: '毕业季独自乘坐复兴号北上，在海淀与朝阳度过了近三年高密度的工程成长期。深夜里用 eBPF 追踪微秒级内核延迟，晴朗的秋日则沿着钓鱼台银杏大道和亮马河夜跑，记录下最清冽的北方四季。',
        en: 'Boarded the Fuxing bullet train solo after graduation for nearly three intense years in Haidian and Chaoyang — profiling microsecond Linux kernel traces by night and running beneath golden ginkgo walls every crisp autumn.'
      },
      tags: {
        zh: ['#曾居地', '#北漂成长', '#秋日银杏', '#eBPF内核'],
        en: ['#PastHome', '#BeijingChapter', '#AutumnGinkgo', '#LinuxKernel']
      },
      gallery: [
        makePhoto('bj-1', 'beijing_ginkgo', 'BEIJING', '2022.11', 'LEICA M6 · 35mm · PORTRA 400',
          '红墙飞檐 · 深秋银杏雨', 'Crimson Wall · Golden Ginkgo Rain',
          '十一月的北京风一吹，满树金黄扇叶就顺着朱红宫墙缓缓飘落，像翻开一页古旧画谱。',
          'November gusts sweeping golden ginkgo fans across crimson palace walls like turning an old folio.'),
        makePhoto('bj-2', 'beijing_snow', 'HUTONG', '2023.12', 'RICOH GR III · 28mm · f/2.8',
          '初雪胡同 · 暖灯旧书店', 'First Snow · Lantern-Lit Hutong',
          '一场大雪让喧嚣的北京彻底安静下来，胡同朱门前亮起两盏暖红灯笼，脚下雪声咯吱作响。',
          'Fresh snow hushed the city as twin crimson lanterns glowed beside an old courtyard gate.'),
        makePhoto('bj-3', 'liangma_night', 'LIANGMA', '2023.09', 'SONY A7C · 40mm · f/2.5',
          '亮马河畔 · 晚风与夜跑光影', 'Liangma River · Evening Run Lights',
          '上线完 Multi-Raft 压测集群后沿着河岸跑完十公里，水面把城市灯光揉成柔亮的色带。',
          'A ten-kilometer evening run after shipping Multi-Raft stress tests, city lights melting across the water.')
      ],
      videoReel: {
        title: { zh: '京华四季 · 红墙落叶与初雪灯火', en: 'Beijing Seasons · Ginkgo Drift & Winter Lanterns' },
        duration: '00:18',
        theme: 'beijing_ginkgo',
        subtitle: { zh: '2021–2024 · 成都→北京 · 海淀 / 朝阳 / 东城', en: '2021–2024 · Chengdu to Beijing' }
      }
    },
    {
      id: 'trip-tibet',
      sortDate: '2022-08',
      targetKind: 'cn',
      targetId: '540000',
      targetCityZh: '拉萨市',
      targetCityEn: 'Lhasa',
      fromHub: 'beijing',
      toHub: 'lhasa',
      isResidence: null,
      time: { zh: '2022.08.10 — 2022.08.19', en: '2022.08.10 — 2022.08.19' },
      people: { zh: '与好友林岚同行 · 2人', en: 'With friend Lin Lan · 2 people' },
      peopleCount: 2,
      transport: 'train',
      transportLabel: { zh: 'Z21 青藏铁路 · 火车', en: 'Qinghai-Tibet Railway (Z21)' },
      origin: { zh: '北京西站', en: 'Beijing West' },
      destination: { zh: '西藏 · 拉萨市', en: 'Lhasa, Tibet' },
      title: { zh: '天路雪域 · 四十小时穿越唐古拉', en: 'Sky Railway · 40 Hours Across Tanggula Pass' },
      description: {
        zh: '搭上 Z21 次绿皮进藏列车，在四十小时的车窗流动里看戈壁化作可可西里藏羚羊与措那湖湛蓝。清晨在八廓街喝完甜茶，翻过岗巴拉山口时，羊卓雍措像一块切开的蓝宝石静静卧在群山怀抱中。',
        en: 'Forty unforgettable hours aboard the Z21 Qinghai-Tibet train watching desert transform into Kekexili plateaus. After dawn sweet tea on Barkhor Street, Yamdrok Lake unveiled itself like carved sapphire from Gampala Pass.'
      },
      tags: {
        zh: ['#青藏铁路', '#雪域日光', '#羊卓雍措', '#高原徒步'],
        en: ['#TibetRailway', '#HimalayanLight', '#YamdrokLake', '#HighAltitude']
      },
      gallery: [
        makePhoto('tb-1', 'potala_dawn', 'LHASA', '2022.08.13', 'LEICA M6 · 35mm · KODAK GOLD 200',
          '布达拉宫 · 清晨第一缕红山光', 'Potala Palace · First Dawn on Red Hill',
          '拉萨清晨的空气透明得近乎失重，经幡在微凉的风里猎猎作响，红白宫殿映着刚升起的金阳。',
          'Crisp weightless Lhasa dawn air as prayer flags fluttered before the sunlit white-and-ochre palace.'),
        makePhoto('tb-2', 'yamdrok_jade', 'YAMDROK', '2022.08.15', 'SONY A7C · 35mm · f/4',
          '岗巴拉山口 · 羊卓雍措宝石弯', 'Gampala Pass · Sapphire Bend of Yamdrok',
          '从海拔四千九百米向下望去，圣湖的蓝随云影深浅变幻，玛尼堆在山脊上沉默守望。',
          'From 4,900 meters, the sacred lake shifted from turquoise to cobalt beneath drifting Himalayan clouds.'),
        makePhoto('tb-3', 'tibet_rail', 'Z21 RAIL', '2022.08.11', 'RICOH GR III · 28mm · f/5.6',
          '天路铁桥 · 列车掠过念青唐古拉', 'Sky Viaduct · Passing Nyainqêntanglha',
          '车厢里的供氧声轻轻作响，窗外雪峰与草原连绵不绝，那是离天空最近的一次漫长旅行。',
          'Soft oxygen hum inside the cabin while glacier ridges and highland meadows rolled past the window.')
      ],
      videoReel: {
        title: { zh: '天路日光 · 青藏列车与羊湖云影', en: 'Tibet Dawn · Sky Train & Yamdrok Clouds' },
        duration: '00:18',
        theme: 'tibet_dawn',
        subtitle: { zh: '2022.08 · 北京西→拉萨 · Z21青藏铁路', en: '2022.08 · Beijing to Lhasa via Z21 Train' }
      }
    },
    {
      id: 'trip-xian',
      sortDate: '2022-10',
      targetKind: 'cn',
      targetId: '610000',
      targetCityZh: '西安市',
      targetCityEn: "Xi'an",
      fromHub: 'beijing',
      toHub: 'xian',
      isResidence: null,
      time: { zh: '2022.10.02 — 2022.10.06', en: '2022.10.02 — 2022.10.06' },
      people: { zh: '与阿哲同行 · 2人', en: 'With A-Zhe · 2 people' },
      peopleCount: 2,
      transport: 'hsr',
      transportLabel: { zh: '京西高铁 · HSR', en: 'High-Speed Rail (HSR)' },
      origin: { zh: '北京西站', en: 'Beijing West' },
      destination: { zh: '陕西 · 西安市', en: "Xi'an, Shaanxi" },
      title: { zh: '长安秋雨 · 古城墙夜骑与碑林墨韵', en: "Autumn Rain in Chang'an · City Wall & Stone Steles" },
      description: {
        zh: '国庆长假避开烈日，恰好遇上一场绵密的长安秋雨。和阿哲租了两辆单车在十四公里古城墙上顶风骑行，雨滴打湿青砖与红灯笼；次日钻进碑林博物馆，在千年刻石拓片前体味汉字结构之美。',
        en: "Caught a gentle autumn drizzle across ancient Chang'an. Cycled the fourteen-kilometer brick city wall under glowing red lanterns with A-Zhe, then spent an entire hushed afternoon inside the Forest of Stone Steles."
      },
      tags: {
        zh: ['#长安秋雨', '#城墙夜骑', '#碑林书法', '#碳水天堂'],
        en: ['#ChanganRain', '#CityWallRide', '#Calligraphy', '#AncientBricks']
      },
      gallery: [
        makePhoto('xa-1', 'xian_wall', 'XI-AN WALL', '2022.10.03', 'LEICA M6 · 35mm · CINESTILL 800T',
          '永宁门城楼 · 暮色灯笼与青砖', 'Yongning Gate · Lanterns on Ancient Brick',
          '夕阳沉下关中平原，城墙垛口亮起连绵朱红灯笼，脚踏车碾过微湿石板的回声清晰入耳。',
          'Vermilion lanterns kindled along the battlements as bicycle tires hummed over damp centuries-old stone.'),
        makePhoto('xa-2', 'xian_rain', 'PAGODA', '2022.10.04', 'RICOH GR III · 28mm · f/2.8',
          '大雁塔 · 秋雨涟漪与银杏', 'Giant Wild Goose Pagoda · Rain Ripples',
          '绵绵细雨把盛唐古塔洗得温润沉静，青石地面的水洼里倒映着七层檐角与落叶。',
          'Soft rain deepened the weathered brick tones while courtyard puddles mirrored all seven pagoda tiers.'),
        makePhoto('xa-3', 'stele_ink', 'BEILIN', '2022.10.05', 'SONY A7C · 50mm · f/2',
          '西安碑林 · 拓片竹影与金石气', 'Forest of Steles · Ink Rubbings & Bamboo',
          '站在颜真卿与欧阳询原碑前，才真切理解什么是跨越千年的字形骨架与排版秩序。',
          'Standing before Tang-dynasty stone inscriptions revealed timeless typographic proportion and rhythm.')
      ],
      videoReel: {
        title: { zh: '长安秋雨 · 十四公里城墙灯火', en: "Chang'an Dusk · Lanterns Along the Wall" },
        duration: '00:18',
        theme: 'xian_rain',
        subtitle: { zh: '2022.10 · 北京→西安 · 城墙 / 大雁塔 / 碑林', en: "2022.10 · Beijing to Xi'an · HSR" }
      }
    },
    {
      id: 'trip-chiangmai',
      sortDate: '2022-12',
      targetKind: 'country',
      targetId: '764',
      targetCityZh: '清迈市',
      targetCityEn: 'Chiang Mai',
      fromHub: 'beijing',
      toHub: 'chiangmai',
      isResidence: null,
      time: { zh: '2022.12.18 — 2022.12.31', en: '2022.12.18 — 2022.12.31' },
      people: { zh: '与林岚、阿哲旅居 · 3人', en: 'Digital-nomad stay with Lin Lan & A-Zhe · 3 people' },
      peopleCount: 3,
      transport: 'plane',
      transportLabel: { zh: '国际航班 · 飞机', en: 'International Flight' },
      origin: { zh: '北京首都机场', en: 'Beijing Capital (PEK)' },
      destination: { zh: '泰国 · 清迈市', en: 'Chiang Mai, Thailand' },
      title: { zh: '泰北暖冬 · 宁曼路咖啡与素贴山日落', en: 'Winter Escape · Nimman Cafes & Doi Suthep Dusk' },
      description: {
        zh: '年末逃离零下十度的京城寒风，和林岚、阿哲背着笔记本飞往二十四度的清迈旅居两周。白天在芭蕉叶遮荫的柚木咖啡馆里重写双语博客引擎，傍晚骑着小摩托上素贴山看全城灯光亮起。',
        en: 'Escaped sub-zero Beijing winter for two warm 24°C weeks in Chiang Mai with Lin Lan and A-Zhe — rebuilding my bilingual blog engine inside teakwood courtyard cafes by morning and watching city lights blossom from Doi Suthep at dusk.'
      },
      tags: {
        zh: ['#数字游民', '#清迈咖啡馆', '#跨年旅居', '#兰纳古城'],
        en: ['#DigitalNomad', '#ChiangMaiCafe', '#YearEndEscape', '#LannaDusk']
      },
      gallery: [
        makePhoto('cm-1', 'chiangmai_leaf', 'NIMMAN', '2022.12.21', 'RICOH GR III · 28mm · f/2.8',
          '宁曼路小巷 · 柚木庭院与冰手冲', 'Nimman Soi · Teak Courtyard & Pour-Over',
          '藤编吊灯下飘着浅烘耶加雪菲的柑橘香气，阳光穿过阔大芭蕉叶在键盘上投出温柔光斑。',
          'Rattan lamps, bright citrus pour-over aroma, and palm shadows dancing across our keyboards.'),
        makePhoto('cm-2', 'doi_suthep', 'SUTHEP', '2022.12.26', 'LEICA M6 · 35mm · PORTRA 400',
          '素贴山双龙寺 · 暮色金塔与天灯', 'Wat Phra That Doi Suthep · Golden Stupa',
          '落日把兰纳金塔镀得灿烂夺目，山风里传来清脆铜铃声，整座古城在雾霭下方渐次点亮。',
          'Evening bronze bells chimed around the gilded stupa as mist curled above the waking city lights.'),
        makePhoto('cm-3', 'bangkok_dusk', 'BANGKOK', '2022.12.30', 'SONY A7C · 35mm · f/2.8',
          '湄南河渡轮 · 跨年前夕郑王庙', 'Chao Phraya Ferry · Wat Arun Twilight',
          '回程顺路在曼谷停留两天，乘一元橙旗渡轮穿过晚霞，在河风里迎接新的一年。',
          'A stopover ferry across the Chao Phraya River watching Wat Arun glow on New Year’s Eve.')
      ],
      videoReel: {
        title: { zh: '泰北暖冬 · 柚木庭院与素贴金辉', en: 'Chiang Mai Reel · Courtyard Leaves & Golden Hills' },
        duration: '00:18',
        theme: 'chiangmai_cafe',
        subtitle: { zh: '2022.12 · 北京→清迈 · 国际航班 · 3人旅居', en: '2022.12 · Beijing to Chiang Mai · Flight' }
      }
    },
    {
      id: 'trip-guangzhou',
      sortDate: '2023-04',
      targetKind: 'cn',
      targetId: '440000',
      targetCityZh: '广州市',
      targetCityEn: 'Guangzhou',
      fromHub: 'beijing',
      toHub: 'guangzhou',
      isResidence: null,
      time: { zh: '2023.04.14 — 2023.04.18', en: '2023.04.14 — 2023.04.18' },
      people: { zh: '与开源伙伴同行 · 2人', en: 'With open-source collaborator · 2 people' },
      peopleCount: 2,
      transport: 'hsr',
      transportLabel: { zh: '京广高铁 · HSR', en: 'Beijing-Guangzhou HSR' },
      origin: { zh: '北京西站', en: 'Beijing West' },
      destination: { zh: '广东 · 广州市', en: 'Guangzhou, Guangdong' },
      title: { zh: '岭南春行 · 东山口早茶与珠江夜航', en: 'Lingnan Spring · Red-Brick Villas & Pearl River' },
      description: {
        zh: '乘京广高铁一路南下，车窗外的柳绿迅速变成木棉与榕树。在广州东山口红砖骑楼里慢喝早茶、聊了一整天开源硬件，又坐城际去深圳湾吹海风，和久未谋面的技术老友把酒言欢。',
        en: 'Rode the Beijing-Guangzhou HSR south into lush banyan spring — slow dim sum mornings among Dongshankou’s red-brick villas, Pearl River dusk breezes, and an open-source reunion along Shenzhen Bay.'
      },
      tags: {
        zh: ['#岭南早茶', '#东山口骑楼', '#开源老友', '#大湾区'],
        en: ['#CantoneseDimSum', '#Dongshankou', '#OpenSourceFriends', '#GreaterBay']
      },
      gallery: [
        makePhoto('gz-1', 'gz_arcade', 'CANTON', '2023.04.15', 'LEICA M6 · 35mm · FUJI PRO 400H',
          '东山口 · 红砖洋楼与老榕树影', 'Dongshankou · Red-Brick Villas & Banyan Shade',
          '四月的广州微润温暖，百年红砖拱廊下飘来虾饺与普洱香气，满洲窗透出宝石色光影。',
          'Warm April air under century-old red-brick arcades scented with pu-erh tea and dim sum steam.'),
        makePhoto('gz-2', 'pearl_night', 'PEARL R.', '2023.04.16', 'SONY A7C · 35mm · f/2',
          '珠江夜航 · 霓虹水色与广州塔', 'Pearl River Cruise · Twilight Reflections',
          '夜色把江面染成深蓝紫，水波碎开两岸万家灯火，江风带着岭南特有的甜润气息。',
          'Indigo river ripples fractured twilight reflections along the lively Canton waterfront.'),
        makePhoto('gz-3', 'shenzhen_bay', 'SHENZHEN', '2023.04.17', 'RICOH GR III · 28mm · f/4',
          '深圳湾公园 · 骑行道与天际线', 'Shenzhen Bay · Waterfront Cycling Path',
          '顺道去华强北淘了一包微控制器零件，傍晚沿着海岸线骑车，看对岸薄雾中的群山。',
          'After treasure-hunting microcontrollers in Huaqiangbei, cycled the breezy bayfront toward dusk.')
      ],
      videoReel: {
        title: { zh: '岭南春夜 · 红砖骑楼与珠江流光', en: 'Guangzhou Reel · Banyan Lanes & Pearl River Glow' },
        duration: '00:18',
        theme: 'guangzhou_night',
        subtitle: { zh: '2023.04 · 北京→广州 / 深圳 · 京广高铁', en: '2023.04 · Beijing to Guangzhou & Shenzhen' }
      }
    },
    {
      id: 'trip-paris',
      sortDate: '2023-05',
      targetKind: 'country',
      targetId: '250',
      targetCityZh: '巴黎市',
      targetCityEn: 'Paris',
      fromHub: 'beijing',
      toHub: 'paris',
      isResidence: null,
      time: { zh: '2023.05.01 — 2023.05.09', en: '2023.05.01 — 2023.05.09' },
      people: { zh: '与好友林岚同行 · 2人', en: 'With friend Lin Lan · 2 people' },
      peopleCount: 2,
      transport: 'plane',
      transportLabel: { zh: '国际直飞 · 飞机', en: 'Direct Flight' },
      origin: { zh: '北京首都机场', en: 'Beijing Capital (PEK)' },
      destination: { zh: '法国 · 巴黎市', en: 'Paris, France' },
      title: { zh: '左岸光影 · 奥赛钟楼与蔚蓝海岸', en: 'Left Bank Light · Orsay Clock & French Riviera' },
      description: {
        zh: '五月的巴黎正值栗树花开，我和林岚几乎用双脚丈量了整条塞纳河左岸。在奥赛美术馆巨大时钟背后俯瞰金色屋顶，在莎士比亚书店挑了两本法文诗集，随后乘 TGV 一路南下蔚蓝海岸听地中海拍打鹅卵石滩。',
        en: 'May chestnut blossoms along the Left Bank with Lin Lan — gazing over golden Parisian rooftops behind Musée d’Orsay’s translucent clock, browsing Shakespeare and Company, then taking the TGV south to Nice’s turquoise shore.'
      },
      tags: {
        zh: ['#塞纳河左岸', '#奥赛美术馆', '#蔚蓝海岸', '#艺术巡礼'],
        en: ['#ParisLeftBank', '#MuseeDOrsay', '#FrenchRiviera', '#ArtPilgrimage']
      },
      gallery: [
        makePhoto('pa-1', 'paris_seine', 'PARIS', '2023.05.02', 'LEICA M6 · 35mm · PORTRA 400',
          '塞纳河左岸 · 旧书摊与薄雾铁塔', 'Left Bank · Green Bouquinistes & Mist Tower',
          '傍晚七点的阳光斜照在墨绿色铁皮旧书箱上，游船缓缓划过石拱桥，远处的铁塔温柔伫立。',
          '7 PM golden light brushed emerald riverside bookstalls as barges glided beneath sandstone arches.'),
        makePhoto('pa-2', 'orsay_gold', 'ORSAY', '2023.05.04', 'SONY A7C · 35mm · f/2.8',
          '奥赛美术馆 · 巨型车站时钟剪影', 'Musée d’Orsay · Giant Station Clock',
          '站在旧火车站改建的玻璃拱顶下，透过透光大钟看塞纳河对岸的巴黎天际线，时间仿佛慢了下来。',
          'Time seemed to suspend looking through the luminous Beaux-Arts station clock toward Montmartre.'),
        makePhoto('pa-3', 'nice_azure', 'NICE', '2023.05.07', 'RICOH GR III · 28mm · f/5.6',
          '尼斯天使湾 · 蔚蓝地中海与条纹阳伞', 'Baie des Anges · Turquoise Sea & Parasols',
          '坐五个半小时高铁来到地中海边，海水蓝得毫无杂质，鹅卵石被浪花冲刷出清脆的沙沙声。',
          'Five hours south by TGV, the Mediterranean shimmered pure cerulean against sun-warmed pebbles.')
      ],
      videoReel: {
        title: { zh: '巴黎与蔚蓝海岸 · 塞纳河金色黄昏', en: 'Paris Reel · Golden Dusk Over the Seine' },
        duration: '00:18',
        theme: 'paris_seine',
        subtitle: { zh: '2023.05 · 北京→巴黎 / 尼斯 · 国际航班 + TGV', en: '2023.05 · Beijing to Paris & Nice' }
      }
    },
    {
      id: 'trip-xinjiang',
      sortDate: '2023-07',
      targetKind: 'cn',
      targetId: '650000',
      targetCityZh: '伊犁哈萨克自治州',
      targetCityEn: 'Ili / Sayram',
      fromHub: 'beijing',
      toHub: 'ili',
      isResidence: null,
      time: { zh: '2023.07.15 — 2023.07.26', en: '2023.07.15 — 2023.07.26' },
      people: { zh: '六人独库越野车队 · 6人', en: '6-Person Duku Road-Trip Crew' },
      peopleCount: 6,
      transport: 'car',
      transportLabel: { zh: '独库越野 · 自驾', en: 'Duku Highway Road Trip' },
      origin: { zh: '乌鲁木齐（北京飞抵）', en: 'Urumqi (via Beijing)' },
      destination: { zh: '新疆 · 伊犁与赛里木湖', en: 'Ili & Sayram Lake, Xinjiang' },
      title: { zh: '北疆盛夏 · 穿越独库与十点落日', en: 'Midsummer Xinjiang · Duku Highway & 10 PM Sunsets' },
      description: {
        zh: '六个人组了两辆四驱越野车队，从乌鲁木齐一路向西跨越天山。十二天里驶过独库公路的雪墙与云杉谷，在赛里木湖透亮的蓝波旁支起露营椅，在琼库什台木屋前等到晚上十点才缓缓落下的盛夏夕阳。',
        en: 'Six friends in a two-car 4WD convoy spending twelve days crossing the Tian Shan mountains — hairpin snow walls along the Duku Highway, crystal turquoise waves on Sayram Lake, and lingering 10 PM golden sunsets in Jongkushitai.'
      },
      tags: {
        zh: ['#独库公路', '#赛里木湖', '#六人自驾', '#伊犁草原'],
        en: ['#DukuHighway', '#SayramLake', '#RoadTrip4x4', '#IliMeadows']
      },
      gallery: [
        makePhoto('xj-1', 'sayram_blue', 'SAYRAM', '2023.07.18', 'LEICA M6 · 35mm · EKTAR 100',
          '赛里木湖 · 大西洋最后一滴眼泪', 'Sayram Lake · Last Tear of the Atlantic',
          '环湖九十公里几乎每五分钟就想停车，雪山倒映在清澈见底的湖水里，岸边开满金黄色野花。',
          'Stopped every five minutes along the 90km loop — snow peaks mirrored over wildflower shores.'),
        makePhoto('xj-2', 'duku_alpine', 'DUKU HWY', '2023.07.21', 'SONY A7C · 24mm · f/5.6',
          '独库公路 · 一日穿越四季云杉谷', 'Duku Highway · Four Seasons in One Day',
          '车窗外刚还是冰川碎石与达坂冷风，翻过垭口半小时就坠入漫山遍野的翠绿云杉与溪流。',
          'From windswept glacier passes to emerald spruce valleys within half an hour of mountain switchbacks.'),
        makePhoto('xj-3', 'alpine_night', 'STEPPE', '2023.07.23', 'SONY A7C · 24mm f/1.8 · 12s',
          '琼库什台 · 草原篝火与星河牧歌', 'Jongkushitai · Steppe Campfire & Stars',
          '晚上十点半天色才彻底暗下来，六个人围着炉火煮奶茶，头顶星辰密得连星座都辨认不清。',
          'Night finally settled at 10:30 PM as we brewed milk tea around embers under an overwhelming starfield.')
      ],
      videoReel: {
        title: { zh: '北疆盛夏 · 赛里木湖碧波与独库公路', en: 'Xinjiang Reel · Sayram Waves & Tian Shan Passes' },
        duration: '00:18',
        theme: 'xinjiang_lake',
        subtitle: { zh: '2023.07 · 六人自驾车队 · 赛里木湖 / 伊犁 / 独库公路', en: '2023.07 · 6-Person Road-Trip Crew · Xinjiang' }
      }
    },
    {
      id: 'trip-sf',
      sortDate: '2023-09',
      targetKind: 'country',
      targetId: '840',
      targetCityZh: '旧金山市',
      targetCityEn: 'San Francisco',
      fromHub: 'beijing',
      toHub: 'sf',
      isResidence: null,
      time: { zh: '2023.09.12 — 2023.09.20', en: '2023.09.12 — 2023.09.20' },
      people: { zh: '与系统团队赴会 · 4人', en: 'With systems team for summit · 4 people' },
      peopleCount: 4,
      transport: 'plane',
      transportLabel: { zh: '跨太平洋航班 · 飞机', en: 'Trans-Pacific Flight' },
      origin: { zh: '北京首都机场', en: 'Beijing Capital (PEK)' },
      destination: { zh: '美国 · 旧金山市', en: 'San Francisco, USA' },
      title: { zh: '美西峰会 · 金门海雾与系统架构对话', en: 'West Coast Summit · Golden Gate Fog & Systems Talks' },
      description: {
        zh: '与团队同事跨越大洋赴旧金山参加分布式系统峰会，白天在会场与来自全球的内核及存储开发者热烈切磋，傍晚步行穿过 City Lights 书店，去马林高地看太平洋海雾缓缓吞没金门大桥塔尖。',
        en: 'Crossed the Pacific with a teammate for the distributed-systems summit — trading storage architecture insights by day, browsing City Lights Books by twilight, and watching Pacific fog roll past the Golden Gate towers.'
      },
      tags: {
        zh: ['#系统峰会', '#金门海雾', '#独立书店', '#美西之旅'],
        en: ['#SystemsSummit', '#GoldenGateFog', '#CityLightsBooks', '#WestCoast']
      },
      gallery: [
        makePhoto('sf-1', 'sf_fog', 'SAN FRAN', '2023.09.14', 'LEICA M6 · 35mm · PORTRA 400',
          '金门大桥 · 太平洋平流雾与国际橙', 'Golden Gate · Pacific Fog & International Orange',
          '傍晚海风把厚重的乳白色海雾推过海峡，两座朱红色巨塔从云海里探出，壮阔得像科幻电影。',
          'Thick ocean fog poured through the strait while vermilion bridge towers rose above the drifting sea.'),
        makePhoto('sf-2', 'seattle_mist', 'SEATTLE', '2023.09.17', 'RICOH GR III · 28mm · f/4',
          '西雅图 · 晨雨太空针与雷尼尔峰', 'Seattle · Morning Rain & Mt. Rainier',
          '会后顺访西雅图，端着热拿铁走过派克市场微湿的街道，放晴瞬间雷尼尔雪山浮现在天际。',
          'Sipping hot espresso along rain-kissed Pike Place when clouds broke to reveal Mt. Rainier.'),
        makePhoto('sf-3', 'nyc_golden', 'NEW YORK', '2023.09.19', 'SONY A7C · 40mm · f/2.8',
          '曼哈顿高线公园 · 铁轨花园日落', 'High Line Park · Elevated Garden Sunset',
          '飞往东海岸中转的两天里，在废旧高架铁轨改造的空中花园里漫步，看夕阳染亮红砖水塔。',
          'Strolling Manhattan’s elevated railway garden as sunset gilded brick rooftops and water towers.')
      ],
      videoReel: {
        title: { zh: '美西海雾 · 金门大桥与太平洋日落', en: 'San Francisco Reel · Rolling Fog Over Golden Gate' },
        duration: '00:18',
        theme: 'sf_bridge',
        subtitle: { zh: '2023.09 · 北京→旧金山 / 西雅图 / 纽约 · 跨洋航班', en: '2023.09 · Beijing to San Francisco & Seattle' }
      }
    },
    {
      id: 'trip-yunnan',
      sortDate: '2023-10',
      targetKind: 'cn',
      targetId: '530000',
      targetCityZh: '大理白族自治州',
      targetCityEn: 'Dali',
      fromHub: 'beijing',
      toHub: 'dali',
      isResidence: null,
      time: { zh: '2023.10.01 — 2023.10.08', en: '2023.10.01 — 2023.10.08' },
      people: { zh: '八人环洱海好友团 · 8人', en: '8-Friend Erhai Lake Group' },
      peopleCount: 8,
      transport: 'bike',
      transportLabel: { zh: '环洱海公路车 · 骑行', en: 'Erhai Lake Cycling' },
      origin: { zh: '大理古城（北京飞抵）', en: 'Dali Old Town (via Beijing)' },
      destination: { zh: '云南 · 大理与香格里拉', en: 'Dali & Shangri-La, Yunnan' },
      title: { zh: '风花雪月 · 环洱海一百二十公里骑行', en: 'Wind & Clouds · 120km Bicycle Loop Around Erhai' },
      description: {
        zh: '十月滇西北的天空清澈得没有一丝杂云。和七位好友组成八人骑行团，用两天时间沿着生态廊道骑完一百二十公里洱海；一路向北经过丽江白沙古镇，在香格里拉松赞林寺的金色晨雾里结束长假。',
        en: 'Crystal-clear October skies across northwestern Yunnan. Cycled the entire 120km Erhai Lake loop with a group of eight friends, then journeyed north through Baisha village to dawn mist over Songzanlin Monastery.'
      },
      tags: {
        zh: ['#环洱海骑行', '#苍山云带', '#香格里拉', '#公路车'],
        en: ['#ErhaiCycling', '#CangshanClouds', '#ShangriLa', '#RoadBike']
      },
      gallery: [
        makePhoto('yn-1', 'erhai_breeze', 'ERHAI 120K', '2023.10.02', 'RICOH GR III · 28mm · f/5.6',
          '才村生态廊道 · 苍山玉带云与骑行', 'Caicun Pier · Cangshan Cloud Belt & Bikes',
          '左手苍山玉带云，右手波光粼粼的洱海，迎着微甜的秋风踩下踏板，连时间都轻盈起来。',
          'Ribbon clouds crowning Cangshan on our left and sparkling Erhai waves on our right.'),
        makePhoto('yn-2', 'lijiang_snow', 'YULONG', '2023.10.05', 'LEICA M6 · 35mm · PORTRA 160',
          '玉龙雪山 · 蓝月谷碧潭倒影', 'Jade Dragon Peak · Blue Moon Valley Mirror',
          '冰川融水把阶梯湖泊染成牛奶般的蒂芙尼蓝，白沙古镇院子里的手冲咖啡馆正对着雪峰。',
          'Glacial meltwater turned terraced pools luminous turquoise beneath snow-draped peaks.'),
        makePhoto('yn-3', 'shangrila_gold', 'SHANGRILA', '2023.10.07', 'SONY A7C · 50mm · f/2.8',
          '松赞林寺 · 晨雾中的金色屋顶', 'Songzanlin · Golden Roofs in Morning Mist',
          '清晨七点拉姆央措湖面飘起轻柔白雾，阳光刚好落到寺庙金顶上，藏鸦掠过宁静屋檐。',
          'Thin white mist drifted off Lamuyangcuo Lake just as first sunlight ignited the gilded roofs.')
      ],
      videoReel: {
        title: { zh: '洱海骑行记 · 苍山云带与海鸥清晨', en: 'Yunnan Reel · Cycling the Erhai Dawn Breeze' },
        duration: '00:18',
        theme: 'yunnan_erhai',
        subtitle: { zh: '2023.10 · 八人环洱海120km骑行 · 大理 / 丽江 / 香格里拉', en: '2023.10 · 120km Erhai Lake Cycling · 8 Friends' }
      }
    },
    {
      id: 'trip-xiamen',
      sortDate: '2024-01',
      targetKind: 'cn',
      targetId: '350000',
      targetCityZh: '厦门市',
      targetCityEn: 'Xiamen',
      fromHub: 'beijing',
      toHub: 'xiamen',
      isResidence: null,
      time: { zh: '2024.01.19 — 2024.01.24', en: '2024.01.19 — 2024.01.24' },
      people: { zh: '与苏晴冬日看海 · 2人', en: 'Winter coastal getaway with Su Qing · 2 people' },
      peopleCount: 2,
      transport: 'ship',
      transportLabel: { zh: '鼓浪屿渡轮 · 轮船', en: 'Coastal Ferry (Ship)' },
      origin: { zh: '厦门邮轮码头（北京南下）', en: 'Xiamen Pier (from Beijing)' },
      destination: { zh: '福建 · 厦门与泉州', en: 'Xiamen & Quanzhou, Fujian' },
      title: { zh: '闽南暖冬 · 鼓浪屿琴声与开元双塔', en: 'Warm Winter Sea · Gulangyu Ferry & Twin Pagodas' },
      description: {
        zh: '大寒时节南下看海，坐渡轮穿过橘子味的冬日海湾登上鼓浪屿。在没有汽车的三角梅红砖小巷里听老钢琴声，再乘动车去泉州西街喝工夫茶，在开元寺东西双塔的暮色中感受半城烟火半城仙。',
        en: 'Sailed south into a warm coastal winter with Su Qing — crossing tangerine waves by ferry to car-free Gulangyu alleys, then savoring kung-fu tea under Quanzhou’s twin stone pagodas at dusk.'
      },
      tags: {
        zh: ['#冬日看海', '#鼓浪屿渡轮', '#闽南红砖', '#泉州古厝'],
        en: ['#WinterSea', '#GulangyuFerry', '#RedBrickVillas', '#QuanzhouTea']
      },
      gallery: [
        makePhoto('xm-1', 'gulangyu_sea', 'GULANGYU', '2024.01.20', 'LEICA M6 · 35mm · KODAK GOLD',
          '鼓浪屿 · 红砖洋房与灯塔海湾', 'Gulangyu · Nanyang Villas & Coastal Light',
          '日光岩脚下的老洋房爬满三角梅，海风把远处的钢琴声和汽笛声轻轻吹进窄巷。',
          'Bougainvillea spilled over red-brick facades as distant piano notes mingled with harbor breezes.'),
        makePhoto('xm-2', 'ferry_sunset', 'XIAMEN BAY', '2024.01.21', 'SONY A7C · 50mm · f/2.8',
          '鹭江晚渡 · 橘色海浪与归巢海鸥', 'Lujiang Ferry · Tangerine Waves & Gulls',
          '傍晚五点半的渡轮甲板上满是温暖夕光，海鸥贴着船尾浪花滑翔，整个海湾像融化的琥珀。',
          '5:30 PM deck light turned the strait into molten amber while seagulls surfed our ferry wake.'),
        makePhoto('xm-3', 'quanzhou_dusk', 'QUANZHOU', '2024.01.23', 'RICOH GR III · 28mm · f/2.8',
          '泉州开元寺 · 东西双塔暮色', 'Kaiyuan Temple · Twin Stone Pagodas at Dusk',
          '爬上西街天台刚好赶上粉色晚霞，两座宋代石塔在燕尾脊屋顶上方静静守望了八百年。',
          'Rooftop tea at sunset overlooking two Song-dynasty stone pagodas rising above curved swallowtail roofs.')
      ],
      videoReel: {
        title: { zh: '鹭江晚渡 · 冬日暖阳与海鸥航迹', en: 'Xiamen Sea Reel · Winter Ferry & Sunset Gulls' },
        duration: '00:18',
        theme: 'xiamen_sea',
        subtitle: { zh: '2024.01 · 厦门鼓浪屿渡轮 / 泉州 · 2人冬日看海', en: '2024.01 · Xiamen Ferry & Quanzhou' }
      }
    },
    {
      id: 'trip-singapore',
      sortDate: '2024-02',
      targetKind: 'country',
      targetId: '702',
      targetCityZh: '新加坡市',
      targetCityEn: 'Singapore',
      fromHub: 'beijing',
      toHub: 'singapore',
      isResidence: null,
      time: { zh: '2024.02.10 — 2024.02.15', en: '2024.02.10 — 2024.02.15' },
      people: { zh: '与林岚春节南游 · 2人', en: 'Lunar New Year trip with Lin Lan · 2 people' },
      peopleCount: 2,
      transport: 'plane',
      transportLabel: { zh: '赤道直飞 · 飞机', en: 'Direct Flight' },
      origin: { zh: '北京大兴机场', en: 'Beijing Daxing (PKX)' },
      destination: { zh: '新加坡 · 滨海湾与中峇鲁', en: 'Singapore' },
      title: { zh: '赤道花园 · 云雾林瀑布与中峇鲁书店', en: 'Equatorial Garden · Cloud Forest & Tiong Bahru' },
      description: {
        zh: '春节告别北京前飞往北纬一度的新加坡过了一个短袖新年。在滨海湾云雾林感受热带植物与钢结构玻璃穹顶的未来感共生，又花了一整个下午逛遍中峇鲁流线型白色老组屋里的独立书店与黑胶小铺。',
        en: 'Celebrated Lunar New Year at 1°N in t-shirts before relocating south — marveling at Cloud Forest’s futuristic glass biome and spending a serene afternoon among Tiong Bahru’s Art Deco bookshops.'
      },
      tags: {
        zh: ['#花园城市', '#云雾林', '#中峇鲁书店', '#春节旅行'],
        en: ['#GardenCity', '#CloudForest', '#TiongBahru', '#EquatorialNewYear']
      },
      gallery: [
        makePhoto('sg-1', 'sg_cloud', 'CLOUD DOME', '2024.02.11', 'SONY A7C · 24mm · f/4',
          '滨海湾云雾林 · 室内空中瀑布', 'Cloud Forest · Glass Dome Waterfall',
          '推开玻璃门的刹那水雾扑面而来，三十五米室内瀑布从长满蕨类的绿柱上倾泻而下。',
          'Cool mist greeted us inside the soaring glass dome where a 35-meter waterfall plunged through ferns.'),
        makePhoto('sg-2', 'tiong_bahru', 'TIONG BAHRU', '2024.02.12', 'LEICA M6 · 35mm · PORTRA 400',
          '中峇鲁街区 · 流线型骑楼与独立书店', 'Tiong Bahru · Streamline Art Deco & Books',
          '奶油白色的弧形阳台、旋转铁梯和咖啡香气，把老南洋的慢节奏藏在繁华都会一隅。',
          'Cream curved balconies, spiral iron stairs, and indie print editions tucked away from downtown rush.'),
        makePhoto('sg-3', 'marina_dusk', 'MARINA BAY', '2024.02.14', 'RICOH GR III · 28mm · f/2.8',
          '滨海湾暮色 · 紫金天际与海风', 'Marina Bay Dusk · Violet-Gold Reflections',
          '热带雷阵雨过后天空绽开绚烂紫霞，海湾水面如镜般倒映出三座高塔与空中花园。',
          'After a brief tropical shower, violet sunset clouds mirrored across the calm bay skyline.')
      ],
      videoReel: {
        title: { zh: '狮城暮色 · 云雾玻璃穹顶与热带海风', en: 'Singapore Reel · Glass Conservatory & Bay Twilight' },
        duration: '00:18',
        theme: 'singapore_garden',
        subtitle: { zh: '2024.02 · 北京→新加坡 · 国际航班 · 2人', en: '2024.02 · Beijing to Singapore · Flight' }
      }
    },
    {
      id: 'trip-shanghai',
      sortDate: '2024-03',
      targetKind: 'cn',
      targetId: '310000',
      targetCityZh: '上海市',
      targetCityEn: 'Shanghai',
      fromHub: 'beijing',
      toHub: 'shanghai',
      isResidence: 'current',
      time: { zh: '2024.03 — 至今', en: '2024.03 — Present' },
      people: { zh: '迁居定居上海 · 1人', en: 'Relocated & settled in Shanghai · 1 person' },
      peopleCount: 1,
      transport: 'hsr',
      transportLabel: { zh: '京沪高铁 · HSR', en: 'Beijing-Shanghai HSR' },
      origin: { zh: '北京南站', en: 'Beijing South' },
      destination: { zh: '上海市（现居）', en: 'Shanghai (Home)' },
      title: { zh: '申城新章 · 梧桐光影与外滩暮色', en: 'Current Home · Xuhui Plane Trees & Bund Sunsets' },
      description: {
        zh: '春分前后乘京沪高铁迁居上海，把书架、胶片相机和工作站安放在徐汇梧桐树荫下。白天设计高可靠分布式存储系统，傍晚沿着苏州河或西岸滨江散步，在爵士黑胶与手冲咖啡里开启人生崭新篇章。',
        en: 'Relocated to Shanghai via the Beijing-Shanghai HSR around the spring equinox, unpacking bookshelves and 35mm cameras beneath Xuhui’s sycamores — architecting cloud storage by day and chasing Bund sunsets by evening.'
      },
      tags: {
        zh: ['#现居地', '#徐汇梧桐', '#外滩日落', '#黑胶与咖啡'],
        en: ['#CurrentHome', '#XuhuiSycamores', '#BundSunset', '#VinylAndCoffee']
      },
      gallery: [
        makePhoto('sh-1', 'bund_sunset', 'THE BUND', '2024.04.12', 'LEICA M6 · 35mm · PORTRA 400',
          '外滩与陆家嘴 · 熔金黄浦江日落', 'The Bund & Lujiazui · Molten Dusk Horizon',
          '下班后坐地铁来江边吹风，夕阳把东方明珠与百年万国建筑群同时涂上温润琥珀色。',
          'Post-work river breeze as amber dusk washed equally across historic Bund stone and Lujiazui spires.'),
        makePhoto('sh-2', 'xuhui_morning', 'XUHUI HOME', '2024.05.03', 'RICOH GR III · 28mm · f/2.8',
          '衡复风貌区 · 清晨梧桐树影与红砖', 'Xuhui Lanes · Morning Plane-Tree Light',
          '每天出门最喜欢的十分钟，阳光穿过新绿的法国梧桐叶，把老洋房红砖墙晃成流动油画。',
          'My favorite ten minutes every morning — fresh sycamore leaves painting dancing light on red brick.'),
        makePhoto('sh-3', 'vinyl_cafe', 'ANFU CAFE', '2024.07.18', 'SONY A7C · 40mm · f/2',
          '静安暗房旁 · 黑胶唱片与手冲午后', 'Quiet Vinyl & Pour-Over Afternoon',
          '把刚冲扫出来的胶片底片铺在木桌上，耳边转着 Bill Evans 黑胶，构思出本博客的瓷白美学。',
          'Reviewing fresh film contact sheets beside Bill Evans vinyl — where this porcelain aesthetic began.')
      ],
      videoReel: {
        title: { zh: '申城日常 · 梧桐晨光与外滩流金', en: 'Shanghai Reel · Bund Horizon & River Light Trails' },
        duration: '00:18',
        theme: 'shanghai_bund',
        subtitle: { zh: '2024.03–至今 · 现居地 · 徐汇 / 黄浦 / 浦东 / 静安', en: '2024.03–Present · Current Home · Shanghai' }
      }
    },
    {
      id: 'trip-jiangnan',
      sortDate: '2024-05',
      targetKind: 'cn',
      targetId: '330000',
      targetCityZh: '杭州市',
      targetCityEn: 'Hangzhou',
      alsoTargets: [
        { kind: 'cn', id: '320000', cityZh: '苏州市', cityEn: 'Suzhou' }
      ],
      fromHub: 'shanghai',
      toHub: 'hangzhou',
      isResidence: null,
      time: { zh: '2024.05.18 — 2024.05.21', en: '2024.05.18 — 2024.05.21' },
      people: { zh: '与苏晴周末漫游 · 2人', en: 'Weekend Jiangnan wander with Su Qing · 2 people' },
      peopleCount: 2,
      transport: 'hsr',
      transportLabel: { zh: '沪杭苏高铁 · HSR', en: 'Jiangnan High-Speed Rail' },
      origin: { zh: '上海虹桥站', en: 'Shanghai Hongqiao' },
      destination: { zh: '江南 · 杭州与苏州', en: 'Hangzhou & Suzhou' },
      title: { zh: '烟雨江南 · 西湖晨雾与沧浪亭漏窗', en: 'Misty Jiangnan · West Lake Dawn & Suzhou Gardens' },
      description: {
        zh: '定居上海后最惬意的福利，是四十五分钟高铁就能闪现江南水墨里。清晨六点沿着杭州杨公堤听画眉鸣叫，夏日又乘高铁去苏州沧浪亭看竹影投射粉墙，再到舟山东极岛守一场蓝色灯塔日出。',
        en: 'The quiet joy of living in Shanghai: 45 minutes by rail straight into ink-wash Jiangnan — 6 AM willow mist along West Lake, framed bamboo shadows in Suzhou gardens, and a white lighthouse sunrise in Zhoushan.'
      },
      tags: {
        zh: ['#江南周末', '#西湖晨雾', '#苏州园林', '#东极灯塔'],
        en: ['#JiangnanWeekend', '#WestLakeMist', '#SuzhouGarden', '#EastSeaLight']
      },
      gallery: [
        makePhoto('jn-1', 'westlake_mist', 'WEST LAKE', '2024.05.19', 'LEICA M6 · 35mm · FUJI PRO 400H',
          '杭州杨公堤 · 六点垂柳与薄雾拱桥', 'Yanggong Causeway · 6 AM Willows & Arch Bridge',
          '赶在游人醒来前漫步湖岸，青绿色柳丝低垂水面，远山与雷峰塔隐没在淡青晨雾之间。',
          'Before crowds awoke, willow strands brushed still celadon water beneath misty distant hills.'),
        makePhoto('jn-2', 'suzhou_garden', 'SUZHOU', '2024.08.11', 'RICOH GR III · 28mm · f/4',
          '苏州沧浪亭 · 月洞门与修竹粉墙', 'Canglang Pavilion · Moon Gate & Bamboo',
          '一扇白墙月洞门把青瓦、翠竹与锦鲤池框成天然的瑞士网格，移步换景令人叹服。',
          'A whitewashed moon gate framing dark roof tiles, slender bamboo, and quiet koi ripples.'),
        makePhoto('jn-3', 'zhoushan_sea', 'ZHOUSHAN', '2024.09.15', 'SONY A7C · 35mm · f/5.6',
          '舟山东极岛 · 蓝海白塔第一束日出', 'Dongji Island · First Lighthouse Sunrise',
          '凌晨五点在礁石边吹着微咸海风，看着东方第一缕金色晨光照亮红白相间的悬崖灯塔。',
          '5 AM salty sea breeze as the first golden ray illuminated the crimson-and-white cliff lighthouse.')
      ],
      videoReel: {
        title: { zh: '江南水墨 · 西湖薄雾与粉墙竹影', en: 'Jiangnan Reel · Willow Mist & Courtyard Shadows' },
        duration: '00:18',
        theme: 'jiangnan_mist',
        subtitle: { zh: '2024.05–09 · 上海→杭州 / 苏州 / 舟山 · 高铁', en: '2024.05–09 · Shanghai to Hangzhou & Suzhou' }
      }
    },
    {
      id: 'trip-euro',
      sortDate: '2024-06',
      targetKind: 'country',
      targetId: '380',
      targetCityZh: '威尼斯市',
      targetCityEn: 'Venice',
      alsoTargets: [
        { kind: 'country', id: '756', cityZh: '苏黎世市', cityEn: 'Zurich' }
      ],
      fromHub: 'shanghai',
      toHub: 'venice',
      isResidence: null,
      time: { zh: '2024.06.08 — 2024.06.20', en: '2024.06.08 — 2024.06.20' },
      people: { zh: '与林岚、阿哲欧游 · 3人', en: 'European rail journey with Lin Lan & A-Zhe · 3 people' },
      peopleCount: 3,
      transport: 'train',
      transportLabel: { zh: '瑞士与意铁 · 全景火车', en: 'Alpine & Italian Panoramic Train' },
      origin: { zh: '上海浦东（飞苏黎世转铁路）', en: 'Shanghai (Zurich Rail Link)' },
      destination: { zh: '瑞士苏黎世 → 意大利威尼斯', en: 'Zurich, Switzerland → Venice, Italy' },
      title: { zh: '阿尔卑斯至亚平宁 · 瑞士网格与威尼斯水色', en: 'Alps to Apennines · Swiss Precision & Venetian Canals' },
      description: {
        zh: '从苏黎世设计博物馆的瑞士国际排版展出发，和林岚、阿哲乘红色全景火车翻越雪峰冰川湖，一路南下进入意大利。在无人清晨的威尼斯泻湖听桨声，再去佛罗伦萨米开朗基罗广场守候整片红瓦穹顶日落。',
        en: 'Began at Zurich’s Museum für Gestaltung exploring Swiss grid typography, then rode crimson panoramic trains across emerald alpine lakes down into Italy — empty dawn canals in Venice and terracotta sunsets over Florence.'
      },
      tags: {
        zh: ['#瑞士全景列车', '#威尼斯泻湖', '#佛罗伦萨日落', '#瑞士排版灵感'],
        en: ['#SwissPanoramicRail', '#VeniceLagoon', '#FlorenceDuomo', '#SwissGrid']
      },
      gallery: [
        makePhoto('eu-1', 'swiss_alps', 'SWISS ALPS', '2024.06.10', 'LEICA M6 · 35mm · EKTAR 100',
          '瑞士因特拉肯 · 红色齿轮列车与冰川湖', 'Interlaken · Crimson Cog Train & Emerald Lake',
          '列车窗外是明信片般清透的布里恩茨青绿湖水与少女峰积雪，瑞士的准点与秩序令人着迷。',
          'Emerald Lake Brienz and snowy alpine crests gliding past the punctual crimson Swiss train window.'),
        makePhoto('eu-2', 'venice_canal', 'VENICE', '2024.06.14', 'LEICA M6 · 35mm · PORTRA 400',
          '威尼斯大运河 · 里亚托桥与暮色贡多拉', 'Grand Canal · Rialto Arch & Twilight Gondola',
          '趁着潮汐最平静的黄昏走过小巷石桥，赭红与鹅黄老宅的倒影在运河水波里轻轻摇晃。',
          'Ochre and terracotta palazzo reflections swayed softly across the lagoon beneath stone arches.'),
        makePhoto('eu-3', 'florence_amber', 'FLORENCE', '2024.06.17', 'SONY A7C · 50mm · f/2.8',
          '佛罗伦萨 · 圣母百花大教堂琥珀日落', 'Florence · Amber Sunset Over the Duomo',
          '站在米开朗基罗广场台阶上听街头吉他声，整座文艺复兴古城在落日余晖里泛起温暖红金。',
          'Acoustic guitar drifted across Piazzale Michelangelo as sunset bathed Brunelleschi’s dome in warm gold.')
      ],
      videoReel: {
        title: { zh: '雪山与水城 · 阿尔卑斯列车到威尼斯暮色', en: 'Alps & Venice Reel · Emerald Peaks to Twilight Canals' },
        duration: '00:18',
        theme: 'venice_canal',
        subtitle: { zh: '2024.06 · 瑞士苏黎世 / 因特拉肯 → 意大利威尼斯 / 佛罗伦萨', en: '2024.06 · Switzerland & Italy Rail · 3 Friends' }
      }
    },
    {
      id: 'trip-kyoto',
      sortDate: '2024-11',
      targetKind: 'country',
      targetId: '392',
      targetCityZh: '京都市',
      targetCityEn: 'Kyoto',
      fromHub: 'shanghai',
      toHub: 'kyoto',
      isResidence: null,
      time: { zh: '2024.11.14 — 2024.11.21', en: '2024.11.14 — 2024.11.21' },
      people: { zh: '与林岚、阿哲赏枫 · 3人', en: 'Autumn maple trip with Lin Lan & A-Zhe · 3 people' },
      peopleCount: 3,
      transport: 'plane',
      transportLabel: { zh: '东亚直飞 + 新干线 · 飞机', en: 'Flight + Shinkansen' },
      origin: { zh: '上海浦东机场', en: 'Shanghai Pudong (PVG)' },
      destination: { zh: '日本 · 京都与东京', en: 'Kyoto & Tokyo, Japan' },
      title: { zh: '古都红叶 · 伏见鸟居与鸭川暮色', en: 'Kyoto Maples · Vermilion Gates & Kamogawa Dusk' },
      description: {
        zh: '深秋直飞关西，和林岚、阿哲把最静谧的红叶季留给了京都与奈良。清晨走过朱红鸟居与岚山竹林电车，傍晚坐在鸭川跳石旁看纸灯笼亮起，最后北上东京神保町淘画册——这一趟旅程直接点亮了本站和风瓷白的视觉灵魂。',
        en: 'Flew to Kansai at peak autumn foliage with Lin Lan and A-Zhe — sunrise vermilion torii, Arashiyama’s vintage tram through bamboo, Kamogawa lantern dusk, and Jimbocho bookshops that directly inspired this site’s porcelain aesthetic.'
      },
      tags: {
        zh: ['#京都红叶', '#美学灵感源', '#鸭川黄昏', '#神保町画册'],
        en: ['#KyotoAutumn', '#AestheticOrigin', '#KamogawaDusk', '#JimbochoBooks']
      },
      gallery: [
        makePhoto('ky-1', 'torii_maple', 'KYOTO 01', '2024.11.16', 'LEICA M6 · 35mm · PORTRA 400',
          '伏见稻荷 · 清晨朱红鸟居与红枫', 'Fushimi Inari · Sunrise Torii & Falling Maples',
          '六点半的山间参道静得能听见落叶声，朱砂红鸟居与暖金日光成了我们最难忘的配色记忆。',
          '6:30 AM silence broken only by drifting maple leaves — vermilion timber and golden dawn light.'),
        makePhoto('ky-2', 'bamboo_dawn', 'ARASHIYAMA', '2024.11.17', 'SONY A7C · 35mm · f/2.8',
          '岚山竹林 · 紫色岚电穿梭翠影', 'Arashiyama · Vintage Tram Through Bamboo',
          '一列古典紫色单节电车叮当作响地驶过竹径平交道，碎金阳光在车窗玻璃上一闪而过。',
          'A single vintage violet tram chimed past the bamboo crossing through shafts of morning sun.'),
        makePhoto('ky-3', 'kamogawa_dusk', 'KAMOGAWA', '2024.11.18', 'RICOH GR III · 28mm · f/2.8',
          '鸭川暮色 · 町屋暖灯与水面跳石', 'Kamogawa Dusk · Machiya Lanterns & Stepping Stones',
          '暮紫天色里两岸木格窗透出琥珀色暖光，三个人坐在河畔石阶上喝热焙茶，聊了整晚未来。',
          'Warm paper-lantern light spilled from wooden machiya eaves while we sipped roasted hojicha by the river.')
      ],
      videoReel: {
        title: { zh: '古都红叶 · 飞枫鸟居与鸭川流光', en: 'Kyoto Autumn Reel · Drifting Maples & Dusk Lanterns' },
        duration: '00:18',
        theme: 'kyoto_autumn',
        subtitle: { zh: '2024.11 · 上海→京都 / 奈良 / 东京 · 3人赏枫', en: '2024.11 · Shanghai to Kyoto & Tokyo · 3 Friends' }
      }
    }
  ];

/* --------------------------------------------------------------------------
 * 3. FAMOUS WORLD CITIES CATALOG (27 COUNTRIES) & COUNTRY FOOTPRINTS
 * -------------------------------------------------------------------------- */
function city(
  nameZh: string,
  nameEn: string,
  sub: string,
  lon: number,
  lat: number,
  status: FootprintStatus,
  tripId: string | null,
  pZh: string,
  pEn: string,
  nZh: string,
  nEn: string
): LifeFamousCity {
  return {
    nameZh,
    nameEn,
    name: nameZh,
    en: nameEn,
    sub: sub || nameEn,
    lon,
    lat,
    status: status || 'idle',
    tripId: tripId || null,
    period: {
      zh: pZh || (status === 'visited' ? '已点亮' : '心愿单'),
      en: pEn || (status === 'visited' ? 'Visited' : 'Wishlist'),
    },
    note: { zh: nZh, en: nEn },
  };
}

function makeCountryCatalog(
  meta: Partial<LifeCountryCatalogMeta>,
  list: LifeFamousCity[]
): LifeCountryCatalog {
  const arr = list.slice() as LifeCountryCatalog;
  Object.defineProperties(arr, {
    status: { value: meta.status || 'idle', writable: true, enumerable: false },
    period: {
      value: meta.period || { zh: '待探索', en: 'Wishlist' },
      writable: true,
      enumerable: false,
    },
    note: { value: meta.note || { zh: '', en: '' }, writable: true, enumerable: false },
    litSubs: { value: meta.litSubs || [], writable: true, enumerable: false },
    tripId: { value: meta.tripId || null, writable: true, enumerable: false },
    cities: { value: arr, writable: false, enumerable: false },
  });
  return arr;
}

export const LIFE_FAMOUS_CITIES: Record<string, LifeCountryCatalog> = {
    // 1. Japan (392) — 15 cities (4 visited; every sub matches LIFE_MAP_DATA.worldDetails['392'])
    '392': makeCountryCatalog({
      status: 'visited',
      tripId: 'trip-kyoto',
      period: { zh: '2024.11 · 深秋红叶季', en: '2024.11 · Autumn Foliage' },
      note: { zh: '从京都红叶古刹到东京神保町古书街，和风瓷白视觉灵感的直接源头。', en: 'From Kyoto’s autumn temples to Tokyo’s Jimbocho bookshops — directly inspiring this portfolio’s aesthetic.' },
      litSubs: ['Kyoto', 'Tokyo', 'Osaka', 'Nara']
    }, [
      city('京都市', 'Kyoto', 'Kyoto', 135.76, 35.01, 'visited', 'trip-kyoto', '2024.11', '2024.11', '伏见稻荷清晨鸟居、岚山竹林电车与鸭川暮色灯火。', 'Sunrise torii gates, Arashiyama bamboo tram & Kamogawa twilight.'),
      city('东京都', 'Tokyo', 'Tokyo', 139.69, 35.69, 'visited', 'trip-kyoto', '2024.11', '2024.11', '神保町建筑画册店、代官山书店与雨夜涩谷街景。', 'Jimbocho architecture bookshops & Daikanyama evenings.'),
      city('大阪市', 'Osaka', 'Osaka', 135.50, 34.69, 'visited', 'trip-kyoto', '2024.11', '2024.11', '中之岛美术馆、道顿堀夜景与深夜暖心拉面馆。', 'Nakanoshima Art Museum & lively late-night ramen alleys.'),
      city('奈良市', 'Nara', 'Nara', 135.83, 34.68, 'visited', 'trip-kyoto', '2024.11', '2024.11', '春日大社青苔石灯笼，本站经历长卷路标的实体原型。', 'Mossy Kasuga Taisha stone lanterns inspiring our journey wayposts.'),
      city('札幌市', 'Sapporo', 'Hokkai', 141.35, 43.06, 'idle', null, '心愿单', 'Wishlist', '期待冬日乘坐雪国列车穿越北海道并漫步小樽运河。', 'Winter wishlist for snow trains and lantern-lit Otaru canal.'),
      city('福冈市', 'Fukuoka', 'Fukuoka', 130.40, 33.59, 'idle', null, '心愿单', 'Wishlist', '九州暖冬屋台拉面与太宰府天满宫梅花季。', 'Kyushu yatai stalls and spring plum blossoms at Dazaifu.'),
      city('横滨市', 'Yokohama', 'Kanagawa', 139.64, 35.44, 'idle', null, '心愿单', 'Wishlist', '红砖仓库海港暮色、港未来摩天轮与山手西洋馆。', 'Red Brick Warehouse twilight, Minato Mirai bayfront & Yamate hills.'),
      city('名古屋市', 'Nagoya', 'Aichi', 136.91, 35.18, 'idle', null, '心愿单', 'Wishlist', '热田神宫古木、吉卜力公园与昭和复古咖啡馆早餐。', 'Atsuta Shrine cedar groves, Ghibli Park & classic morning kissaten.'),
      city('神户市', 'Kobe', 'Hyogo', 135.20, 34.69, 'idle', null, '心愿单', 'Wishlist', '北野异人馆山坡、六甲山百万夜景与有马温泉老街。', 'Kitano hillside houses, Mt. Rokko night panorama & Arima hot springs.'),
      city('广岛市', 'Hiroshima', 'Hiroshima', 132.46, 34.39, 'idle', null, '心愿单', 'Wishlist', '宫岛严岛神社海上朱红大鸟居与濑户内海静谧岛影。', 'Floating vermilion torii of Miyajima & serene Seto Inland Sea views.'),
      city('仙台市', 'Sendai', 'Miyagi', 140.87, 38.27, 'idle', null, '心愿单', 'Wishlist', '定禅寺通榉树林荫道、伊东丰雄媒体中心与松岛海湾。', 'Zelkova-lined Jozenji-dori, Sendai Mediatheque & Matsushima Bay.'),
      city('金泽市', 'Kanazawa', 'Ishikawa', 136.66, 36.56, 'idle', null, '心愿单', 'Wishlist', '兼六园冬日雪吊、21世纪美术馆泳池与东茶屋街金箔。', 'Kenroku-en snow-roped pines, 21st Century Museum & Higashi Chaya.'),
      city('那霸市', 'Naha', 'Okinawa', 127.68, 26.21, 'idle', null, '心愿单', 'Wishlist', '琉球首里城朱瓦、庆良间果冻蓝海湾与壶屋陶瓷小径。', 'Shuri limestone walls, Kerama coral seas & Tsuboya pottery lanes.'),
      city('长崎市', 'Nagasaki', 'Nagasaki', 129.88, 32.75, 'idle', null, '心愿单', 'Wishlist', '稻佐山俯瞰弧形海港灯火、路面叮当电车与出岛遗迹。', 'Mt. Inasa harbor nightscape, vintage streetcars & historic Dejima.'),
      city('函馆市', 'Hakodate', 'Hokkai', 140.73, 41.77, 'idle', null, '心愿单', 'Wishlist', '函馆山双海湾沙漏夜景、元町坡道与金森红砖码头。', 'Mt. Hakodate double-bay dusk panorama, Motomachi slopes & wharf.')
    ]),

    // 2. USA (840) — 16 cities (3 visited; every sub matches LIFE_MAP_DATA.worldDetails['840'])
    '840': makeCountryCatalog({
      status: 'visited',
      tripId: 'trip-sf',
      period: { zh: '2023.09 · 美西系统峰会', en: '2023.09 · West Coast Summit' },
      note: { zh: '赴旧金山与西雅图参加分布式系统技术峰会，并顺访纽约高线公园。', en: 'Distributed-systems summit across San Francisco and Seattle with a stopover in New York.' },
      litSubs: ['California', 'Washington', 'New York']
    }, [
      city('旧金山市', 'San Francisco', 'California', -122.42, 37.77, 'visited', 'trip-sf', '2023.09', '2023.09', '金门大桥太平洋海雾、City Lights 独立书店与系统峰会。', 'Golden Gate fog, City Lights Books & distributed-systems summit.'),
      city('西雅图市', 'Seattle', 'Washington', -122.33, 47.61, 'visited', 'trip-sf', '2023.09', '2023.09', '派克市场晨雨浓缩咖啡与天晴时的雷尼尔雪峰。', 'Pike Place morning espresso and Mt. Rainier on a clearing horizon.'),
      city('纽约市', 'New York', 'New York', -74.01, 40.71, 'visited', 'trip-sf', '2023.09', '2023.09', '曼哈顿高线空中花园日落与 MoMA 现代平面设计展。', 'High Line sunset walks and MoMA graphic design collections.'),
      city('洛杉矶市', 'Los Angeles', 'California', -118.24, 34.05, 'idle', null, '心愿单', 'Wishlist', '盖蒂中心白色石阶建筑与格里菲斯天文台黄昏。', 'Getty Center travertine terraces and Griffith Observatory dusk.'),
      city('芝加哥市', 'Chicago', 'Illinois', -87.63, 41.88, 'idle', null, '心愿单', 'Wishlist', '密歇根湖畔建筑游船与现代摩天大楼发源史。', 'Chicago River architectural boat cruise and skyline heritage.'),
      city('波士顿市', 'Boston', 'Massachusetts', -71.06, 42.36, 'idle', null, '心愿单', 'Wishlist', '查尔斯河畔红叶漫步与 MIT 媒体实验室建筑群。', 'Autumn foliage along the Charles River and MIT campus.'),
      city('华盛顿特区', 'Washington D.C.', 'District of Columbia', -77.04, 38.91, 'idle', null, '心愿单', 'Wishlist', '史密森尼国家航空航天馆、国家美术馆与潮汐湖樱花。', 'Smithsonian Air & Space Museum, National Gallery & Tidal Basin blossoms.'),
      city('迈阿密市', 'Miami', 'Florida', -80.19, 25.76, 'idle', null, '心愿单', 'Wishlist', '南海滩糖果色装饰艺术建筑、温伍德壁画与大西洋暖风。', 'South Beach pastel Art Deco avenues, Wynwood murals & warm surf.'),
      city('拉斯维加斯', 'Las Vegas', 'Nevada', -115.14, 36.17, 'idle', null, '心愿单', 'Wishlist', '内华达荒漠霓虹奇观与前往红岩峡谷和大峡谷的起点。', 'Mojave desert neon horizon & gateway to Red Rock and Grand Canyon.'),
      city('奥斯汀市', 'Austin', 'Texas', -97.74, 30.27, 'idle', null, '心愿单', 'Wishlist', '南国会街独立现场音乐、科罗拉多河木栈道与 SXSW 创意节。', 'South Congress live music, Lady Bird Lake boardwalk & SXSW culture.'),
      city('丹佛市', 'Denver', 'Colorado', -104.99, 39.74, 'idle', null, '心愿单', 'Wishlist', '落基山麓一英里高城、红石露天剧场与雪峰日出铁路。', 'Mile-High foothills, Red Rocks Amphitheatre & Rocky Mountain passes.'),
      city('圣地亚哥', 'San Diego', 'California', -117.16, 32.72, 'idle', null, '心愿单', 'Wishlist', '拉霍亚悬崖太平洋落日、索尔克研究所清水混凝土中轴线。', 'La Jolla Pacific cliffs & Louis Kahn’s iconic Salk Institute courtyard.'),
      city('费城', 'Philadelphia', 'Pennsylvania', -75.16, 39.95, 'idle', null, '心愿单', 'Wishlist', '费城艺术博物馆台阶、巴恩斯基金会藏画与老城红砖街。', 'Philadelphia Museum of Art, Barnes Foundation & historic brick alleys.'),
      city('新奥尔良', 'New Orleans', 'Louisiana', -90.07, 29.95, 'idle', null, '心愿单', 'Wishlist', '法语区铁艺阳台、保护厅原声爵士乐与密西西比河蒸汽船。', 'French Quarter iron balconies, Preservation Hall jazz & riverboats.'),
      city('波特兰市', 'Portland', 'Oregon', -122.68, 45.52, 'idle', null, '心愿单', 'Wishlist', '鲍威尔一整座街区的独立书城、日本庭园与太平洋西北烘焙咖啡。', 'Block-wide Powell’s City of Books, Japanese Garden & roasteries.'),
      city('亚特兰大', 'Atlanta', 'Georgia', -84.39, 33.75, 'idle', null, '心愿单', 'Wishlist', '高等艺术博物馆白色立面、皮德蒙特林荫公园与城市绿道。', 'High Museum of Art’s sunlit atrium, Piedmont Park & BeltLine trail.')
    ]),

    // 3. France (250) — 12 cities (2 visited; every sub matches LIFE_MAP_DATA.worldDetails['250'])
    '250': makeCountryCatalog({
      status: 'visited',
      tripId: 'trip-paris',
      period: { zh: '2023.05 · 巴黎与蔚蓝海岸', en: '2023.05 · Paris & Riviera' },
      note: { zh: '塞纳河左岸旧书摊、奥赛美术馆光影与尼斯蔚蓝地中海。', en: 'Left Bank bookstalls, Musée d’Orsay light, and Nice’s turquoise shore.' },
      litSubs: ['Île-de-France', "Provence-Alpes-Côte d'Azur"]
    }, [
      city('巴黎市', 'Paris', 'Île-de-France', 2.35, 48.86, 'visited', 'trip-paris', '2023.05', '2023.05', '塞纳河左岸书摊、奥赛大钟与蓬皮杜艺术中心。', 'Left Bank bouquinistes, Musée d’Orsay clock & Centre Pompidou.'),
      city('尼斯市', 'Nice', "Provence-Alpes-Côte d'Azur", 7.26, 43.71, 'visited', 'trip-paris', '2023.05', '2023.05', '天使湾鹅卵石滩与蔚蓝清澈的地中海阳光。', 'Pebbled Baie des Anges & luminous Mediterranean afternoons.'),
      city('里昂市', 'Lyon', 'Auvergne-Rhône-Alpes', 4.84, 45.76, 'idle', null, '心愿单', 'Wishlist', '老城秘密串廊通道、罗讷河夜景与电影博物馆。', 'Historic traboules passages and Lumière cinema heritage.'),
      city('马赛市', 'Marseille', "Provence-Alpes-Côte d'Azur", 5.37, 43.30, 'idle', null, '心愿单', 'Wishlist', '旧港渔船、马赛公寓现代主义建筑与卡朗格石灰岩峡湾。', 'Old Port harborside, Unité d’Habitation & Calanques limestone fjords.'),
      city('波尔多市', 'Bordeaux', 'Nouvelle-Aquitaine', -0.58, 44.84, 'idle', null, '心愿单', 'Wishlist', '水镜广场倒影与十八世纪石灰岩古典街区。', 'Miroir d’Eau reflections and neoclassical limestone avenues.'),
      city('斯特拉斯堡', 'Strasbourg', 'Grand Est', 7.75, 48.57, 'idle', null, '心愿单', 'Wishlist', '小法兰西半木结构运河老屋与红砂岩哥特大教堂。', 'Petite France timbered canals & rose-sandstone Gothic cathedral.'),
      city('图卢兹市', 'Toulouse', 'Occitanie', 1.44, 43.60, 'idle', null, '心愿单', 'Wishlist', '玫瑰之城赤陶砖广场、加龙河夕阳与航空航天博物馆。', 'La Ville Rose terracotta facades, Garonne dusk & aerospace heritage.'),
      city('南特市', 'Nantes', 'Pays de la Loire', -1.55, 47.22, 'idle', null, '心愿单', 'Wishlist', '儒勒·凡尔纳故乡机械岛巨象工坊与卢瓦尔河畔艺术路线。', 'Les Machines de l’Île mechanical gallery & Loire art trail.'),
      city('里尔市', 'Lille', 'Hauts-de-France', 3.06, 50.63, 'idle', null, '心愿单', 'Wishlist', '佛兰德红砖巴洛克老交易所旧书市与现代艺术博物馆。', 'Flemish red-brick Vieille Bourse book market & fine arts palace.'),
      city('蒙彼利埃', 'Montpellier', 'Occitanie', 3.88, 43.61, 'idle', null, '心愿单', 'Wishlist', '阳光喜剧广场、地中海大学城石巷与当代建筑新地标。', 'Sunlit Place de la Comédie, medieval alleys & bold contemporary forms.'),
      city('阿维尼翁', 'Avignon', "Provence-Alpes-Côte d'Azur", 4.81, 43.95, 'idle', null, '心愿单', 'Wishlist', '罗讷河断桥暮色、教皇宫石墙与盛夏街头戏剧节。', 'Pont d’Avignon twilight, Palais des Papes & vibrant summer theater.'),
      city('安纳西', 'Annecy', 'Auvergne-Rhône-Alpes', 6.13, 45.90, 'idle', null, '心愿单', 'Wishlist', '阿尔卑斯冰川湖澄澈碧水、花桥运河与雪山倒影。', 'Crystal alpine Lake Annecy, floral canal bridges & snow-peak mirrors.')
    ]),

    // 4. Italy (380) — 10 cities (3 visited; every sub matches LIFE_MAP_DATA.worldDetails['380'])
    '380': makeCountryCatalog({
      status: 'visited',
      tripId: 'trip-euro',
      period: { zh: '2024.06 · 亚平宁夏日', en: '2024.06 · Italian Summer' },
      note: { zh: '从威尼斯泻湖出发，经佛罗伦萨红瓦穹顶抵达永恒之城罗马。', en: 'From Venetian canals across Florence’s terracotta domes down to Rome.' },
      litSubs: ['Veneto', 'Toscana', 'Lazio']
    }, [
      city('威尼斯市', 'Venice', 'Veneto', 12.32, 45.44, 'visited', 'trip-euro', '2024.06', '2024.06', '清晨无人的圣马可广场、里亚托桥与大运河水波光影。', 'Empty dawn Piazza San Marco and Grand Canal reflections.'),
      city('佛罗伦萨市', 'Florence', 'Toscana', 11.25, 43.77, 'visited', 'trip-euro', '2024.06', '2024.06', '米开朗基罗广场俯瞰圣母百花大教堂琥珀色日落。', 'Amber sunset over Brunelleschi’s Duomo from Piazzale Michelangelo.'),
      city('罗马市', 'Rome', 'Lazio', 12.49, 41.90, 'visited', 'trip-euro', '2024.06', '2024.06', '万神殿穹顶圆孔天光与特拉斯提弗列暮色小巷。', 'Pantheon oculus light beam and warm Trastevere twilight.'),
      city('米兰市', 'Milan', 'Lombardia', 9.19, 45.46, 'idle', null, '心愿单', 'Wishlist', '期待春季设计周造访大教堂、布雷拉画廊与普拉达基金会。', 'Saved for Milan Design Week, Brera galleries & Fondazione Prada.'),
      city('那不勒斯市', 'Naples', 'Campania', 14.27, 40.85, 'idle', null, '心愿单', 'Wishlist', '维苏威火山海湾远景、庞贝遗迹与阿马尔菲悬崖公路。', 'Bay of Naples panorama, Pompeii & Amalfi cliffside drives.'),
      city('博洛尼亚市', 'Bologna', 'Emilia-Romagna', 11.34, 44.49, 'idle', null, '心愿单', 'Wishlist', '绵延四十公里红砖拱廊、欧洲最古老大学与斜塔夕照。', 'UNESCO terracotta porticoes, historic university & leaning towers.'),
      city('都灵市', 'Turin', 'Piemonte', 7.69, 45.07, 'idle', null, '心愿单', 'Wishlist', '阿尔卑斯雪峰背景下的巴洛克拱廊广场与国家电影博物馆。', 'Baroque piazzas backed by Alpine snow peaks & National Cinema Museum.'),
      city('维罗纳市', 'Verona', 'Veneto', 10.99, 45.44, 'idle', null, '心愿单', 'Wishlist', '古罗马露天圆形剧场夏夜歌剧与阿迪杰河石拱老桥。', 'Summer opera in the Roman Arena & Adige River brick bridges.'),
      city('巴勒莫市', 'Palermo', 'Sicilia', 13.36, 38.12, 'idle', null, '心愿单', 'Wishlist', '西西里阿拉伯-诺曼金色马赛克穹顶与热闹露天集市。', 'Sicilian Arab-Norman golden mosaics & vibrant street markets.'),
      city('热那亚市', 'Genoa', 'Liguria', 8.94, 44.41, 'idle', null, '心愿单', 'Wishlist', '利古里亚彩色山海梯巷、旧港灯塔与通往五渔村的海岸铁路。', 'Ligurian cliffside alleys, harbor lighthouse & Cinque Terre rail link.')
    ]),

    // 5. Switzerland (756) — 7 cities (3 visited)
    '756': makeCountryCatalog({
      status: 'visited',
      tripId: 'trip-euro',
      period: { zh: '2024.06 · 阿尔卑斯全景列车', en: '2024.06 · Alpine Rail' },
      note: { zh: '瑞士国际排版网格发源地，乘坐红色全景列车穿越雪峰与碧绿湖泊。', en: 'Birthplace of Swiss typographic precision, traversed by crimson panoramic trains.' },
      litSubs: ['Zurich', 'Bern', 'Lucerne']
    }, [
      city('苏黎世市', 'Zurich', 'Zurich', 8.54, 47.37, 'visited', 'trip-euro', '2024.06', '2024.06', '设计博物馆瑞士国际风格海报展与利马特河畔散步。', 'Museum für Gestaltung Swiss poster archives & Limmat riverside.'),
      city('因特拉肯', 'Interlaken', 'Bern', 7.86, 46.69, 'visited', 'trip-euro', '2024.06', '2024.06', '布里恩茨青绿湖面与少女峰高山齿轮铁路。', 'Emerald Lake Brienz and Jungfraujoch alpine cog railway.'),
      city('卢塞恩市', 'Lucerne', 'Lucerne', 8.31, 47.05, 'visited', 'trip-euro', '2024.06', '2024.06', '卡佩尔木质廊桥倒影与皮拉图斯山缆车云海。', 'Chapel Bridge reflections and Mt. Pilatus cloud seas.'),
      city('日内瓦市', 'Geneva', 'Geneva', 6.14, 46.20, 'idle', null, '心愿单', 'Wishlist', '莱芒湖大喷泉、CERN 粒子物理实验室与钟表工坊。', 'Lake Geneva fountain, CERN physics campus & horology.'),
      city('采尔马特', 'Zermatt', 'Valais', 7.75, 46.02, 'idle', null, '心愿单', 'Wishlist', '无车雪山小镇仰望马特洪峰日出金顶。', 'Car-free alpine village gazing up at Matterhorn alpenglow.'),
      city('伯尔尼市', 'Bern', 'Bern', 7.45, 46.95, 'idle', null, '心愿单', 'Wishlist', '阿勒河碧绿U形弯道环抱的砂岩拱廊老城与保罗·克利中心。', 'Emerald Aare River loop, sandstone arcades & Zentrum Paul Klee.'),
      city('巴塞尔市', 'Basel', 'Basel', 7.59, 47.56, 'idle', null, '心愿单', 'Wishlist', '莱茵河畔巴塞尔艺博会、贝耶勒基金会与维特拉设计园。', 'Art Basel on the Rhine, Fondation Beyeler & Vitra Design Campus.')
    ]),

    // 6. United Kingdom (826) — 12 cities
    '826': makeCountryCatalog({
      status: 'idle',
      period: { zh: '欧洲心愿单', en: 'Europe Wishlist' },
      note: { zh: '泰晤士河美术馆巡礼、爱丁堡高地晨雾与剑桥学院草坪。', en: 'Thames galleries, Scottish highland mist, and collegiate bookshops.' }
    }, [
      city('伦敦市', 'London', 'England', -0.13, 51.51, 'idle', null, '心愿单', 'Wishlist', '泰特现代美术馆、大英图书馆与诺丁山旧书店。', 'Tate Modern, British Library & Notting Hill bookshops.'),
      city('爱丁堡市', 'Edinburgh', 'Scotland', -3.19, 55.95, 'idle', null, '心愿单', 'Wishlist', '卡尔顿山日落全景与皇家一英里哥特石阶。', 'Calton Hill sunset panoramas & Royal Mile stone closes.'),
      city('牛津市', 'Oxford', 'England', -1.26, 51.75, 'idle', null, '心愿单', 'Wishlist', '拉德克利夫穹顶图书馆与蜂蜜色学院回廊。', 'Radcliffe Camera dome & honey-stone collegiate quads.'),
      city('剑桥市', 'Cambridge', 'England', 0.12, 52.21, 'idle', null, '心愿单', 'Wishlist', '康河撑篙穿过数学桥与国王学院礼拜堂。', 'Punting beneath the Mathematical Bridge on the River Cam.'),
      city('曼彻斯特', 'Manchester', 'England', -2.24, 53.48, 'idle', null, '心愿单', 'Wishlist', '红砖工业运河区、约翰·赖兰兹图书馆与独立唱片店。', 'Red-brick canals, John Rylands Library & indie vinyl shops.'),
      city('利物浦市', 'Liverpool', 'England', -2.99, 53.41, 'idle', null, '心愿单', 'Wishlist', '阿尔伯特码头红砖港湾、泰特利物浦馆与披头士音乐记忆。', 'Royal Albert Dock waterfront, Tate Liverpool & storied music pubs.'),
      city('巴斯市', 'Bath', 'England', -2.36, 51.38, 'idle', null, '心愿单', 'Wishlist', '皇家新月楼乔治亚弧形石灰岩立面与古罗马温泉浴场。', 'Georgian honey-stone Royal Crescent & ancient Roman Baths.'),
      city('约克市', 'York', 'England', -1.08, 53.96, 'idle', null, '心愿单', 'Wishlist', '约克大教堂彩绘花窗、肉铺街木构老巷与国家铁路博物馆。', 'York Minster stained glass, The Shambles & National Railway Museum.'),
      city('布里斯托', 'Bristol', 'England', -2.59, 51.45, 'idle', null, '心愿单', 'Wishlist', '克利夫顿悬索桥峡谷晨雾、彩色港口屋舍与街头艺术。', 'Clifton Suspension Bridge gorge mist, colorful harbor & street art.'),
      city('格拉斯哥', 'Glasgow', 'Scotland', -4.25, 55.86, 'idle', null, '心愿单', 'Wishlist', '麦金托什新艺术建筑、凯文葛罗夫美术馆与独立现场音乐。', 'Mackintosh Art Nouveau architecture, Kelvingrove & indie venues.'),
      city('贝尔法斯特', 'Belfast', 'Northern Ireland', -5.93, 54.60, 'idle', null, '心愿单', 'Wishlist', '泰坦尼克船坞几何铝板地标与通往巨人之路玄武岩海岸的门户。', 'Titanic Quarter shipyards & gateway to the Giant’s Causeway coast.'),
      city('布莱顿市', 'Brighton', 'England', -0.14, 50.82, 'idle', null, '心愿单', 'Wishlist', '英吉利海峡鹅卵石海滩、复古旧货巷与七姐妹白色粉笔悬崖。', 'Channel pebble piers, independent Lanes & Seven Sisters white cliffs.')
    ]),

    // 7. Germany (276) — 10 cities
    '276': makeCountryCatalog({
      status: 'idle',
      period: { zh: '包豪斯与森林心愿单', en: 'Bauhaus Wishlist' },
      note: { zh: '柏林现代博物馆岛、慕尼黑阿尔卑斯门户与汉堡仓库城。', en: 'Berlin museums, Munich beer gardens & Hamburg brick warehouses.' }
    }, [
      city('柏林市', 'Berlin', 'Berlin', 13.40, 52.52, 'idle', null, '心愿单', 'Wishlist', '包豪斯档案馆、博物馆岛与施普雷河畔独立画廊。', 'Bauhaus Archive, Museum Island & Spree riverside galleries.'),
      city('慕尼黑市', 'Munich', 'Bavaria', 11.58, 48.14, 'idle', null, '心愿单', 'Wishlist', '英国花园冲浪波浪、德意志科技馆与新天鹅堡门户。', 'Deutsches Museum engineering halls & Bavarian foothills.'),
      city('法兰克福市', 'Frankfurt', 'Hesse', 8.68, 50.11, 'idle', null, '心愿单', 'Wishlist', '美因河畔博物馆堤岸与法兰克福国际书展。', 'Main River museum embankment & international book fair.'),
      city('汉堡市', 'Hamburg', 'Hamburg', 9.99, 53.55, 'idle', null, '心愿单', 'Wishlist', '易北爱乐音乐厅玻璃波浪与红砖仓库城运河。', 'Elbphilharmonie glass wave & Speicherstadt brick canals.'),
      city('科隆市', 'Cologne', 'NRW', 6.96, 50.94, 'idle', null, '心愿单', 'Wishlist', '莱茵河铁桥与高耸入云的科隆哥特大教堂双尖塔。', 'Rhine steel bridge framing Cologne Cathedral twin spires.'),
      city('德累斯顿', 'Dresden', 'Saxony', 13.74, 51.05, 'idle', null, '心愿单', 'Wishlist', '易北河畔茨温格宫巴洛克长廊与圣母教堂砂岩穹顶。', 'Elbe River baroque Zwinger Pavilion & restored Frauenkirche dome.'),
      city('斯图加特', 'Stuttgart', 'Baden-Württemberg', 9.18, 48.78, 'idle', null, '心愿单', 'Wishlist', '纯白极简立体市立图书馆、保时捷博物馆与黑森林门户。', 'Minimalist white cube City Library, Porsche Museum & vineyard hills.'),
      city('海德堡', 'Heidelberg', 'Baden-Württemberg', 8.67, 49.40, 'idle', null, '心愿单', 'Wishlist', '内卡河红砂岩老桥、半山城堡夕阳与哲学家小径。', 'Neckar red-sandstone Old Bridge, hilltop castle & Philosophers’ Walk.'),
      city('纽伦堡', 'Nuremberg', 'Bavaria', 11.08, 49.45, 'idle', null, '心愿单', 'Wishlist', '中世纪半木结构老城墙、丢勒故居画室与佩格尼茨河木桥。', 'Medieval timbered ramparts, Albrecht Dürer House & river bridges.'),
      city('莱比锡', 'Leipzig', 'Saxony', 12.37, 51.34, 'idle', null, '心愿单', 'Wishlist', '旧棉纺厂当代艺术园区、巴赫圣托马斯教堂与书展传统。', 'Spinnerei cotton-mill studios, Bach’s St. Thomas Church & book culture.')
    ]),

    // 8. Australia (036) — 9 cities
    '036': makeCountryCatalog({
      status: 'idle',
      period: { zh: '南半球心愿单', en: 'Southern Wishlist' },
      note: { zh: '悉尼海港风帆、墨尔本咖啡巷弄与大洋路十二门徒悬崖。', en: 'Sydney Harbour sails, Melbourne laneway coffee & Great Ocean Road.' }
    }, [
      city('悉尼市', 'Sydney', 'NSW', 151.21, -33.87, 'idle', null, '心愿单', 'Wishlist', '悉尼歌剧院白色贝壳、邦迪海岸徒步与海港渡轮。', 'Opera House sails, Bondi-to-Coogee cliff walk & ferries.'),
      city('墨尔本市', 'Melbourne', 'Victoria', 144.96, -37.81, 'idle', null, '心愿单', 'Wishlist', '涂鸦小巷澳白咖啡、维多利亚州立图书馆与大洋路起点。', 'Laneway flat whites, State Library dome & Great Ocean Road.'),
      city('布里斯班市', 'Brisbane', 'Queensland', 153.02, -27.47, 'idle', null, '心愿单', 'Wishlist', '阳光河岸公园、现代艺术馆与亚热带微风渡轮。', 'South Bank parklands, GOMA gallery & sunlit river ferries.'),
      city('珀斯市', 'Perth', 'WA', 115.86, -31.95, 'idle', null, '心愿单', 'Wishlist', '印度洋日落海岸、国王公园与罗特尼斯岛短尾矮袋鼠。', 'Indian Ocean sunsets, Kings Park & Rottnest Island.'),
      city('堪培拉市', 'Canberra', 'ACT', 149.13, -35.28, 'idle', null, '心愿单', 'Wishlist', '伯利·格里芬湖秋色热气球与国家肖像美术馆。', 'Autumn hot-air balloons over Lake Burley Griffin.'),
      city('阿德莱德', 'Adelaide', 'SA', 138.60, -34.93, 'idle', null, '心愿单', 'Wishlist', '环城绿带公园、巴罗萨谷红酒庄园与南澳中央市场。', 'Parkland-ringed boulevards, Barossa Valley & Central Market.'),
      city('霍巴特市', 'Hobart', 'Tasmania', 147.33, -42.88, 'idle', null, '心愿单', 'Wishlist', '塔斯马尼亚 MONA 地下岩壁美术馆、威灵顿山与萨拉曼卡市集。', 'Subterranean MONA museum, Mt. Wellington & Salamanca waterfront.'),
      city('凯恩斯市', 'Cairns', 'Queensland', 145.77, -16.92, 'idle', null, '心愿单', 'Wishlist', '大堡礁珊瑚海浮潜与古老丹翠热带雨林观光缆车。', 'Great Barrier Reef coral dives & Daintree rainforest skyway.'),
      city('黄金海岸', 'Gold Coast', 'Queensland', 153.40, -28.02, 'idle', null, '心愿单', 'Wishlist', '绵延五十公里金色冲浪沙滩、伯利角海岬日出与雨林萤火虫。', 'Golden surf breaks, Burleigh Heads dawn & hinterland rainforest.')
    ]),

    // 9. Canada (124) — 9 cities
    '124': makeCountryCatalog({
      status: 'idle',
      period: { zh: '枫叶与落基山心愿单', en: 'Maple Wishlist' },
      note: { zh: '温哥华雪山海湾、班夫冰川湖与蒙特利尔法语秋色。', en: 'Pacific snow bays, Banff turquoise glaciers & Montreal autumn.' }
    }, [
      city('温哥华市', 'Vancouver', 'BC', -123.12, 49.28, 'idle', null, '心愿单', 'Wishlist', '斯坦利公园海堤骑行与格劳斯山俯瞰太平洋暮色。', 'Stanley Park seawall cycling & Pacific twilight views.'),
      city('多伦多市', 'Toronto', 'Ontario', -79.38, 43.65, 'idle', null, '心愿单', 'Wishlist', '酿酒厂红砖艺术区、安大略湖渡轮与多伦多电影节。', 'Distillery District galleries & Lake Ontario island ferries.'),
      city('蒙特利尔市', 'Montreal', 'Quebec', -73.57, 45.50, 'idle', null, '心愿单', 'Wishlist', '皇家山秋枫全景、法语区石板街与爵士音乐节。', 'Mount Royal autumn maples, Old Port cobblestones & jazz.'),
      city('班夫镇', 'Banff', 'Alberta', -115.57, 51.18, 'idle', null, '心愿单', 'Wishlist', '露易丝湖与梦莲湖冰川翡翠水色，落基山徒步圣地。', 'Turquoise Lake Louise & Moraine Lake in the Canadian Rockies.'),
      city('渥太华市', 'Ottawa', 'Ontario', -75.70, 45.42, 'idle', null, '心愿单', 'Wishlist', '里多运河冬日滑冰道与国会山哥特河景。', 'Rideau Canal skateway and Parliament Hill river cliffs.'),
      city('卡尔加里', 'Calgary', 'Alberta', -114.07, 51.05, 'idle', null, '心愿单', 'Wishlist', '弓河红色和平桥、雪松木拱形中央图书馆与落基山门户。', 'Bow River Peace Bridge, cedar-clad Central Library & Rockies gateway.'),
      city('魁北克城', 'Quebec City', 'Quebec', -71.21, 46.81, 'idle', null, '心愿单', 'Wishlist', '圣劳伦斯河畔芳堤娜城堡、小尚普兰秋枫石街与古城墙。', 'Château Frontenac, Petit-Champlain cobbles & riverside autumn.'),
      city('维多利亚市', 'Victoria', 'BC', -123.37, 48.43, 'idle', null, '心愿单', 'Wishlist', '温哥华岛内港灯影、布查特花园与太平洋观鲸海岸。', 'Inner Harbour lights, Butchart Gardens & Pacific island ferries.'),
      city('哈利法克斯', 'Halifax', 'Nova Scotia', -63.57, 44.65, 'idle', null, '心愿单', 'Wishlist', '大西洋木栈道港湾、佩吉湾白色灯塔与海风龙虾小屋。', 'Atlantic boardwalk harbor, Peggy’s Cove lighthouse & sea fog.')
    ]),

    // 10. South Korea (410) — 8 cities (all strictly within mainland bounds 126.12..129.47 x 34.39..38.61)
    '410': makeCountryCatalog({
      status: 'idle',
      period: { zh: '东亚近邻心愿单', en: 'East Asia Wishlist' },
      note: { zh: '首尔北村设计小店、釜山甘川海景与庆州千年古陵。', en: 'Seoul design studios, Busan coastal terraces & Gyeongju heritage.' }
    }, [
      city('首尔市', 'Seoul', 'Seoul', 126.98, 37.56, 'idle', null, '心愿单', 'Wishlist', '圣水洞独立设计店、北村韩屋光影与汉江公园黄昏。', 'Seongsu design ateliers, Bukchon hanok alleys & Han River dusk.'),
      city('釜山市', 'Busan', 'Busan', 129.07, 35.18, 'idle', null, '心愿单', 'Wishlist', '海云台胶囊海岸小火车、甘川文化村与广安大桥夜景。', 'Haeundae coastal rail capsules & Gwangan Bridge lights.'),
      city('庆州市', 'Gyeongju', 'Gyeongbuk', 129.22, 35.85, 'idle', null, '心愿单', 'Wishlist', '佛国寺秋枫、瞻星台草坪与千年新罗古都夜色。', 'Bulguksa autumn maples and Silla-dynasty astronomical mounds.'),
      city('仁川市', 'Incheon', 'Incheon', 126.70, 37.45, 'idle', null, '心愿单', 'Wishlist', '松岛未来主义建筑群、月尾岛海风与开港旧街区。', 'Songdo modern waterfront parks and historic port alleys.'),
      city('大邱市', 'Daegu', 'Daegu', 128.60, 35.87, 'idle', null, '心愿单', 'Wishlist', '八公山秋日红叶缆车、金光石壁画巷与近代建筑胡同。', 'Mt. Palgong autumn cableway, Kim Gwang-seok mural street & cafes.'),
      city('全州市', 'Jeonju', 'Jeonbuk', 127.15, 35.82, 'idle', null, '心愿单', 'Wishlist', '七百余座青瓦韩屋村落、手工韩纸工坊与传统拌饭老店。', 'Traditional tiled Hanok Village, artisan hanji paper & heritage cuisine.'),
      city('江陵市', 'Gangneung', 'Gangwon', 128.88, 37.75, 'idle', null, '心愿单', 'Wishlist', '镜浦台东海日出、安木海滩手冲咖啡街与松林木栈道。', 'East Sea sunrise at Gyeongpo, Anmok coffee street & pine shores.'),
      city('光州市', 'Gwangju', 'Gwangju', 126.85, 35.16, 'idle', null, '心愿单', 'Wishlist', '亚洲文化殿堂下沉庭院、光州双年展与无等山立柱玄武岩。', 'Asia Culture Center, Gwangju Biennale & Mudeungsan stone ridges.')
    ]),

    // 11. Thailand (764) — 7 cities (2 visited)
    '764': makeCountryCatalog({
      status: 'visited',
      tripId: 'trip-chiangmai',
      period: { zh: '2022.12 · 泰北暖冬旅居', en: '2022.12 · Winter Escape' },
      note: { zh: '在清迈宁曼路咖啡馆重写博客引擎两周，跨年顺访曼谷湄南河。', en: 'Two-week remote-work stint in Chiang Mai followed by New Year on the Chao Phraya.' },
      litSubs: ['Chiang Mai', 'Bangkok']
    }, [
      city('清迈市', 'Chiang Mai', 'Chiang Mai', 98.98, 18.79, 'visited', 'trip-chiangmai', '2022.12', '2022.12', '宁曼路柚木手冲咖啡馆、塔佩门与素贴山金色日落。', 'Nimman teakwood cafes, Tha Phae Gate & Doi Suthep sunsets.'),
      city('曼谷市', 'Bangkok', 'Bangkok', 100.50, 13.75, 'visited', 'trip-chiangmai', '2022.12', '2022.12', '湄南河渡轮、郑王庙晚霞与 BACC 艺术文化中心。', 'Chao Phraya ferries, Wat Arun dusk & BACC art galleries.'),
      city('普吉市', 'Phuket', 'Phuket', 98.39, 7.88, 'idle', null, '心愿单', 'Wishlist', '安达曼海跳岛潜浮与中葡老城彩色骑楼街。', 'Andaman Sea islands and colorful Sino-Portuguese shophouses.'),
      city('清莱市', 'Chiang Rai', 'Chiang Rai', 99.83, 19.91, 'idle', null, '心愿单', 'Wishlist', '纯白雕花白庙、黑屋艺术馆与泰北茶园山雾。', 'Intricate White Temple, Baan Dam art house & northern tea hills.'),
      city('芭提雅', 'Pattaya', 'Chonburi', 100.88, 12.93, 'idle', null, '心愿单', 'Wishlist', '全柚木手工雕花真理圣殿与暹罗湾热带夕阳海风。', 'All-teak Sanctuary of Truth & warm Gulf of Thailand sunsets.'),
      city('甲米市', 'Krabi', 'Krabi', 98.91, 8.09, 'idle', null, '心愿单', 'Wishlist', '莱利海滩喀斯特石灰岩峭壁、长尾船与翡翠珊瑚礁。', 'Railay limestone sea cliffs, longtail boats & emerald coves.'),
      city('大城府', 'Ayutthaya', 'Ayutthaya', 100.57, 14.35, 'idle', null, '心愿单', 'Wishlist', '树抱佛头红砖古寺遗址群与湄南河支流傍晚骑行。', 'Banyan-entwined brick temple ruins & quiet sunset cycling.')
    ]),

    // 12. Singapore (702) — 4 districts/zones (visited!)
    '702': makeCountryCatalog({
      status: 'visited',
      tripId: 'trip-singapore',
      period: { zh: '2024.02 · 狮城春节', en: '2024.02 · Lunar New Year' },
      note: { zh: '热带云雾林穹顶、国家美术馆与中峇鲁独立书店漫步。', en: 'Cloud Forest glass biome, National Gallery & Tiong Bahru bookshops.' }
    }, [
      city('新加坡市', 'Singapore', 'Central', 103.82, 1.35, 'visited', 'trip-singapore', '2024.02', '2024.02', '国家美术馆旧市政厅回廊与新加坡河畔夜风。', 'National Gallery colonial colonnades & Singapore River nights.'),
      city('滨海湾', 'Marina Bay', 'Central', 103.86, 1.28, 'visited', 'trip-singapore', '2024.02', '2024.02', '云雾林室内瀑布、擎天树灯光与热带雨后紫霞。', 'Cloud Forest waterfall, Supertrees & post-rain violet twilight.'),
      city('中峇鲁', 'Tiong Bahru', 'Central', 103.83, 1.285, 'visited', 'trip-singapore', '2024.02', '2024.02', '白色流线型老组屋街区、独立书店与南洋咖啡。', 'Art Deco curved shophouses, indie bookshops & kopi stalls.'),
      city('圣淘沙', 'Sentosa', 'South', 103.825, 1.25, 'idle', null, '心愿单', 'Wishlist', '赤道海滨吊桥、热带棕榈沙滩与海上日落。', 'Equatorial suspension bridge and palm-fringed beach sunsets.')
    ]),

    // 13. Spain (724) — 9 cities
    '724': makeCountryCatalog({
      status: 'idle',
      period: { zh: '伊比利亚心愿单', en: 'Iberia Wishlist' },
      note: { zh: '高迪曲线穹顶、马德里普拉多画作与安达卢西亚橘花庭院。', en: 'Gaudí vaults, Prado masterworks & Andalusian orange-blossom courtyards.' }
    }, [
      city('巴塞罗那市', 'Barcelona', 'Catalonia', 2.17, 41.39, 'idle', null, '心愿单', 'Wishlist', '圣家堂森林彩窗光柱、巴特罗之家与地中海日落。', 'Sagrada Família stained-glass light columns & Casa Batlló.'),
      city('马德里市', 'Madrid', 'Madrid', -3.70, 40.42, 'idle', null, '心愿单', 'Wishlist', '普拉多美术馆、丽池公园水晶宫与太阳门广场。', 'Museo del Prado, Retiro Crystal Palace & lively tapas plazas.'),
      city('塞维利亚市', 'Seville', 'Andalusia', -5.98, 37.39, 'idle', null, '心愿单', 'Wishlist', '西班牙广场釉面瓷砖回廊与春季橙花香气。', 'Ceramic tile bridges of Plaza de España & spring orange blossoms.'),
      city('格拉纳达市', 'Granada', 'Andalusia', -3.60, 37.18, 'idle', null, '心愿单', 'Wishlist', '阿尔罕布拉宫几何石雕与内华达雪山映衬。', 'Alhambra geometric stucco arches framed by Sierra Nevada snow.'),
      city('瓦伦西亚市', 'Valencia', 'Valencia', -0.38, 39.47, 'idle', null, '心愿单', 'Wishlist', '艺术科学城未来感白色建筑与图里亚干涸河床公园。', 'Futuristic City of Arts and Sciences & Turia parklands.'),
      city('毕尔巴鄂', 'Bilbao', 'Basque Country', -2.93, 43.26, 'idle', null, '心愿单', 'Wishlist', '弗兰克·盖里钛金属曲线古根海姆美术馆与巴斯克小酒馆。', 'Frank Gehry’s titanium Guggenheim Bilbao & Basque pintxos bars.'),
      city('马拉加市', 'Málaga', 'Andalusia', -4.42, 36.72, 'idle', null, '心愿单', 'Wishlist', '毕加索故乡博物馆、太阳海岸暖阳与摩尔人山顶堡垒。', 'Picasso Museum, Alcazaba hilltop terraces & sunlit Costa del Sol.'),
      city('托莱多市', 'Toledo', 'Castilla-La Mancha', -4.02, 39.86, 'idle', null, '心愿单', 'Wishlist', '塔霍河三面环抱的中世纪金色山城与埃尔·格列柯画作。', 'Golden medieval hilltop citadel encircled by the Tagus River.'),
      city('圣塞巴斯蒂安', 'San Sebastián', 'Basque Country', -1.98, 43.32, 'idle', null, '心愿单', 'Wishlist', '贝壳海湾弧形沙滩、比斯开湾海浪与精致巴斯克料理。', 'La Concha shell-shaped bay, Bay of Biscay surf & Basque gastronomy.')
    ]),

    // 14. New Zealand (554) — 4 cities
    '554': makeCountryCatalog({
      status: 'idle',
      period: { zh: '中土旷野心愿单', en: 'Aotearoa Wishlist' },
      note: { zh: '南岛雪山冰川湖、暗夜星空保护区与峡湾航行。', en: 'South Island glacier lakes, dark-sky stargazing & Milford Sound.' }
    }, [
      city('奥克兰市', 'Auckland', 'North Island', 174.76, -36.85, 'idle', null, '心愿单', 'Wishlist', '千帆之都海港、伊甸山火山口与怀赫科酒庄岛。', 'City of Sails harbor, Mt. Eden crater & Waiheke ferries.'),
      city('皇后镇', 'Queenstown', 'South Island', 168.66, -45.03, 'idle', null, '心愿单', 'Wishlist', '瓦卡蒂普湖百年蒸汽船与通往米尔福德峡湾的雪山公路。', 'Lake Wakatipu steamship and gateway to Milford Sound fjords.'),
      city('惠灵顿市', 'Wellington', 'North Island', 174.77, -41.29, 'idle', null, '心愿单', 'Wishlist', '红色山坡缆车、库克海峡海风与蒂帕帕国家博物馆。', 'Hillside red cable car, craft coffee & Te Papa museum.'),
      city('基督城市', 'Christchurch', 'South Island', 172.64, -43.53, 'idle', null, '心愿单', 'Wishlist', '雅芳河垂柳泛舟、纸板大教堂与通往特卡波湖之路。', 'Avon River punting and gateway to Lake Tekapo’s starry skies.')
    ]),

    // 15. Russia (643) — 4 cities
    '643': makeCountryCatalog({
      status: 'idle',
      period: { zh: '西伯利亚铁路心愿单', en: 'Trans-Siberian Wishlist' },
      note: { zh: '圣彼得堡白夜运河、贝加尔湖蓝冰与符拉迪沃斯托克灯塔。', en: 'St. Petersburg White Nights, Lake Baikal blue ice & Pacific terminus.' }
    }, [
      city('莫斯科市', 'Moscow', 'Central', 37.62, 55.75, 'idle', null, '心愿单', 'Wishlist', '红场彩色洋葱顶、地下宫殿地铁站与麻雀山暮色。', 'St. Basil’s domes, palatial metro halls & Moscow River dusk.'),
      city('圣彼得堡市', 'Saint Petersburg', 'Northwest', 30.33, 59.93, 'idle', null, '心愿单', 'Wishlist', '冬宫艾尔米塔什艺术宝库、涅瓦河白夜开桥仪式。', 'Hermitage galleries & midnight Neva drawbridges during White Nights.'),
      city('伊尔库茨克', 'Irkutsk', 'Siberia', 104.28, 52.29, 'idle', null, '心愿单', 'Wishlist', '木雕老屋与冬日贝加尔湖气泡蓝冰奇观起点。', 'Carved timber houses and gateway to Lake Baikal’s crystal blue ice.'),
      city('符拉迪沃斯托克', 'Vladivostok', 'Far East', 131.89, 43.12, 'idle', null, '心愿单', 'Wishlist', '西伯利亚大铁路9288公里终点纪念碑与托卡内夫灯塔。', 'Trans-Siberian Railway 9,288km terminus & Tokarevsky Lighthouse.')
    ]),

    // 16. Brazil (076) — 4 cities
    '076': makeCountryCatalog({
      status: 'idle',
      period: { zh: '南美热带心愿单', en: 'South America Wishlist' },
      note: { zh: '里约海湾山峰、现代主义巴西利亚与圣保罗波萨诺瓦。', en: 'Rio’s dramatic peaks, modernist Brasília & São Paulo bossa nova.' }
    }, [
      city('里约热内卢市', 'Rio de Janeiro', 'Rio', -43.17, -22.91, 'idle', null, '心愿单', 'Wishlist', '甜面包山缆车俯瞰科帕卡巴纳弧形海岸与基督山云海。', 'Sugarloaf cable car overlooking Copacabana arcs & mountain mist.'),
      city('圣保罗市', 'São Paulo', 'SP', -46.63, -23.55, 'idle', null, '心愿单', 'Wishlist', '保利斯塔大道艺术馆、蝙蝠侠胡同涂鸦与精品咖啡烘焙。', 'MASP suspended glass museum & vibrant Paulista arts avenue.'),
      city('巴西利亚市', 'Brasília', 'DF', -47.88, -15.79, 'idle', null, '心愿单', 'Wishlist', '奥斯卡·尼迈耶的白色混凝土曲线大教堂与现代规划奇观。', 'Oscar Niemeyer’s sculptural modernist cathedral & planned avenues.'),
      city('萨尔瓦多市', 'Salvador', 'Bahia', -38.50, -12.97, 'idle', null, '心愿单', 'Wishlist', '佩洛里尼奥彩色殖民老城与大西洋暖风鼓点。', 'Pastel Pelourinho cobbles and Atlantic sunset rhythms.')
    ]),

    // 17. Egypt (818) — 4 cities
    '818': makeCountryCatalog({
      status: 'idle',
      period: { zh: '尼罗河文明心愿单', en: 'Nile Wishlist' },
      note: { zh: '吉萨金字塔黄昏、卢克索神庙石柱与阿斯旺三角帆船。', en: 'Giza pyramid dusk, Luxor colonnades & Aswan felucca sails.' }
    }, [
      city('开罗市', 'Cairo', 'Cairo', 31.24, 30.04, 'idle', null, '心愿单', 'Wishlist', '吉萨金字塔群、大埃及博物馆与哈利利铜灯市集。', 'Giza Pyramids, Grand Egyptian Museum & Khan el-Khalili lanterns.'),
      city('卢克索市', 'Luxor', 'Luxor', 32.64, 25.69, 'idle', null, '心愿单', 'Wishlist', '卡尔纳克神庙巨型莲花石柱与帝王谷热气球日出。', 'Karnak Temple giant columns & sunrise balloons over Valley of the Kings.'),
      city('亚历山大市', 'Alexandria', 'Alexandria', 29.92, 31.20, 'idle', null, '心愿单', 'Wishlist', '地中海海滨新亚历山大图书馆的倾斜日光圆盘建筑。', 'Sun-disk architecture of the modern Bibliotheca Alexandrina.'),
      city('阿斯旺市', 'Aswan', 'Aswan', 32.90, 24.09, 'idle', null, '心愿单', 'Wishlist', '乘白色三角帆船在花岗岩巨石间静静漂过尼罗河日落。', 'Gliding by white felucca past granite boulders at Nile sunset.')
    ]),

    // 18. Turkey (792) — 4 cities
    '792': makeCountryCatalog({
      status: 'idle',
      period: { zh: '欧亚十字路口心愿单', en: 'Anatolia Wishlist' },
      note: { zh: '博斯普鲁斯海峡渡轮、卡帕多奇亚热气球与爱琴海遗址。', en: 'Bosphorus ferries, Cappadocia dawn balloons & Aegean ruins.' }
    }, [
      city('伊斯坦布尔市', 'Istanbul', 'Marmara', 28.98, 41.01, 'idle', null, '心愿单', 'Wishlist', '圣索菲亚穹顶光束、博斯普鲁斯海峡渡轮与加拉太塔暮色。', 'Hagia Sophia dome light, Bosphorus ferries & Galata twilight.'),
      city('格雷梅', 'Göreme', 'Cappadocia', 34.83, 38.64, 'idle', null, '心愿单', 'Wishlist', '卡帕多奇亚黎明百只热气球升起在精灵烟囱岩谷上方。', 'Dawn hot-air balloons drifting over Cappadocia fairy chimneys.'),
      city('安卡拉市', 'Ankara', 'Central', 32.86, 39.93, 'idle', null, '心愿单', 'Wishlist', '安纳托利亚文明博物馆与高原古城城堡夕阳。', 'Museum of Anatolian Civilizations & hilltop citadel dusk.'),
      city('伊兹密尔市', 'Izmir', 'Aegean', 27.14, 38.42, 'idle', null, '心愿单', 'Wishlist', '爱琴海滨大道晚风与通往以弗所古城大理石街道之路。', 'Aegean waterfront promenade and gateway to ancient Ephesus.')
    ]),

    // 19. India (356) — 4 cities
    '356': makeCountryCatalog({
      status: 'idle',
      period: { zh: '南亚色彩心愿单', en: 'South Asia Wishlist' },
      note: { zh: '粉红之城斋浦尔天文台、德里古迹与班加罗尔科技林荫。', en: 'Jaipur’s sandstone observatories, Delhi monuments & Bengaluru gardens.' }
    }, [
      city('新德里市', 'New Delhi', 'Delhi', 77.21, 28.61, 'idle', null, '心愿单', 'Wishlist', '胡马雍陵红砂岩对称几何、洛迪花园与清晨香料茶。', 'Humayun’s Tomb sandstone symmetry & quiet Lodi Gardens.'),
      city('孟买市', 'Mumbai', 'Maharashtra', 72.88, 19.08, 'idle', null, '心愿单', 'Wishlist', '维多利亚装饰艺术海滨大道与印度门海湾暮色。', 'Marine Drive Art Deco curve & Gateway of India harbor dusk.'),
      city('斋浦尔市', 'Jaipur', 'Rajasthan', 75.79, 26.91, 'idle', null, '心愿单', 'Wishlist', '风之宫蜂巢花窗、简塔·曼塔巨型石制日晷与粉红旧城。', 'Hawa Mahal lattice windows & Jantar Mantar stone sundials.'),
      city('班加罗尔市', 'Bengaluru', 'Karnataka', 77.59, 12.97, 'idle', null, '心愿单', 'Wishlist', '雨树林荫大道、独立书店与南印手冲过滤咖啡馆。', 'Rain-tree boulevards, indie bookshops & South Indian filter coffee.')
    ]),

    // 20. Greece (300) — 4 cities
    '300': makeCountryCatalog({
      status: 'idle',
      period: { zh: '爱琴海蓝白心愿单', en: 'Aegean Wishlist' },
      note: { zh: '雅典卫城大理石柱、圣托里尼悬崖日落与克里特古海。', en: 'Acropolis marble light, Santorini caldera dusk & Cretan seas.' }
    }, [
      city('雅典市', 'Athens', 'Attica', 23.73, 37.98, 'idle', null, '心愿单', 'Wishlist', '卫城帕特农神庙大理石柱廊与普拉卡九重葛石阶。', 'Parthenon marble columns above sunlit Plaka stone stairways.'),
      city('圣托里尼', 'Santorini', 'Cyclades', 25.46, 36.39, 'idle', null, '心愿单', 'Wishlist', '伊亚白色火山悬崖阶梯、蓝顶教堂与爱琴海落日。', 'Oia whitewashed caldera steps, cobalt domes & Aegean sunsets.'),
      city('塞萨洛尼基市', 'Thessaloniki', 'Macedonia', 22.94, 40.64, 'idle', null, '心愿单', 'Wishlist', '白塔海滨长廊、拜占庭红砖教堂与温暖晚风咖啡馆。', 'White Tower waterfront, Byzantine brickwork & coastal cafes.'),
      city('伊拉克利翁', 'Heraklion', 'Crete', 25.14, 35.34, 'idle', null, '心愿单', 'Wishlist', '克诺索斯米诺斯王宫壁画与克里特岛威尼斯海港。', 'Minoan Knossos frescoes and Venetian harbor fortress on Crete.')
    ]),

    // 21. Norway (578) — 4 cities
    '578': makeCountryCatalog({
      status: 'idle',
      period: { zh: '北欧峡湾极光心愿单', en: 'Nordic Fjord Wishlist' },
      note: { zh: '奥斯陆白色歌剧院、卑尔根木屋雨巷与特罗姆瑟绿光极夜。', en: 'Oslo marble opera roof, Bergen fjords & Tromsø northern lights.' }
    }, [
      city('奥斯陆市', 'Oslo', 'East', 10.75, 59.91, 'idle', null, '心愿单', 'Wishlist', '可步行登顶的白色大理石歌剧院、蒙克美术馆与峡湾桑拿。', 'Walkable white marble Opera House roof, MUNCH museum & fjord saunas.'),
      city('卑尔根市', 'Bergen', 'Vestland', 5.32, 60.39, 'idle', null, '心愿单', 'Wishlist', '布吕根彩色汉萨木屋与松恩峡湾高山观景铁路起点。', 'Colorful Bryggen timber wharf & gateway to Sognefjord railways.'),
      city('特罗姆瑟市', 'Tromsø', 'Troms', 18.96, 69.65, 'idle', null, '心愿单', 'Wishlist', '北极圈内的极光之都与三角形北极大教堂雪景。', 'Arctic Circle northern lights chase & triangular Arctic Cathedral.'),
      city('斯塔万格市', 'Stavanger', 'Rogaland', 5.73, 58.97, 'idle', null, '心愿单', 'Wishlist', '吕瑟峡湾六百米悬崖布道石徒步与洁白老木屋街。', 'Preikestolen 604m fjord cliff hike and white wooden old town.')
    ]),

    // 22. Netherlands (528) — 4 cities
    '528': makeCountryCatalog({
      status: 'idle',
      period: { zh: '低地骑行与艺术心愿单', en: 'Lowlands Wishlist' },
      note: { zh: '阿姆斯特丹运河骑行、鹿特丹先锋建筑与海牙维米尔光影。', en: 'Canal cycling in Amsterdam, bold Rotterdam forms & Vermeer’s light.' }
    }, [
      city('阿姆斯特丹市', 'Amsterdam', 'North Holland', 4.90, 52.37, 'idle', null, '心愿单', 'Wishlist', '十七世纪环状运河桥骑行、国家博物馆与梵高画作。', '17th-century canal bridges by bike, Rijksmuseum & Van Gogh.'),
      city('鹿特丹市', 'Rotterdam', 'South Holland', 4.48, 51.92, 'idle', null, '心愿单', 'Wishlist', '立体方块屋、博伊曼斯镜面艺术仓库与伊拉斯谟大桥。', 'Cube Houses, mirrored Depot Boijmans & contemporary design.'),
      city('乌得勒支市', 'Utrecht', 'Utrecht', 5.12, 52.09, 'idle', null, '心愿单', 'Wishlist', '双层码头运河咖啡馆与里特维尔德红蓝风格派故居。', 'Sunken wharf-cellar cafes & Rietveld Schröder De Stijl house.'),
      city('海牙市', 'The Hague', 'South Holland', 4.30, 52.07, 'idle', null, '心愿单', 'Wishlist', '莫瑞泰斯皇家美术馆《戴珍珠耳环的少女》与北海沙滩。', 'Mauritshuis gallery home to Vermeer’s Girl with a Pearl Earring.')
    ]),

    // 23. Mexico (484) — 4 cities
    '484': makeCountryCatalog({
      status: 'idle',
      period: { zh: '拉美彩色山城心愿单', en: 'Mexico Wishlist' },
      note: { zh: '墨西哥城蓝房子与巴拉甘色彩建筑、瓜纳华托山城夜灯。', en: 'Luis Barragán architecture, Frida’s Blue House & Guanajuato alleys.' }
    }, [
      city('墨西哥城', 'Mexico City', 'CDMX', -99.13, 19.43, 'idle', null, '心愿单', 'Wishlist', '路易斯·巴拉甘几何粉墙建筑、弗里达蓝房子与人类学博物馆。', 'Luis Barragán color planes, Casa Azul & Anthropology Museum.'),
      city('瓜纳华托市', 'Guanajuato', 'Guanajuato', -101.26, 21.02, 'idle', null, '心愿单', 'Wishlist', '铺满山谷的糖果色山城阶梯与皮皮拉山顶夜景。', 'Candy-colored hillside alleys glowing beneath El Pípila dusk.'),
      city('坎昆市', 'Cancún', 'Quintana Roo', -86.85, 21.16, 'idle', null, '心愿单', 'Wishlist', '加勒比海果冻蓝海岸、玛雅天然井与奇琴伊察金字塔。', 'Caribbean turquoise waters, limestone cenotes & Mayan pyramids.'),
      city('瓦哈卡市', 'Oaxaca', 'Oaxaca', -96.73, 17.07, 'idle', null, '心愿单', 'Wishlist', '手工纺织印染工坊、石板广场与古老阿尔班山遗址。', 'Artisan weaving studios, stone plazas & Monte Albán ridges.')
    ]),

    // 24. Argentina (032) — 4 cities
    '032': makeCountryCatalog({
      status: 'idle',
      period: { zh: '世界尽头心愿单', en: 'Patagonia Wishlist' },
      note: { zh: '布宜诺斯艾利斯剧院书店、巴塔哥尼亚雪峰与乌斯怀亚灯塔。', en: 'Buenos Aires bookshops, Patagonia peaks & Ushuaia’s End of the World.' }
    }, [
      city('布宜诺斯艾利斯', 'Buenos Aires', 'CABA', -58.38, -34.60, 'idle', null, '心愿单', 'Wishlist', '雅典人剧场书店、博卡彩色街区与街头探戈音乐。', 'El Ateneo theater bookshop, La Boca colors & street tango.'),
      city('乌斯怀亚市', 'Ushuaia', 'Tierra del Fuego', -68.30, -54.80, 'idle', null, '心愿单', 'Wishlist', '火地岛世界尽头灯塔与开往南极半岛的科考航线起点。', 'End-of-the-World lighthouse & departure port for Antarctica.'),
      city('门多萨市', 'Mendoza', 'Mendoza', -68.84, -32.89, 'idle', null, '心愿单', 'Wishlist', '安第斯山麓高海拔葡萄园与阿空加瓜雪峰天际线。', 'Andean foothill vineyards beneath snow-capped Aconcagua.'),
      city('巴里洛切', 'Bariloche', 'Río Negro', -71.31, -41.13, 'idle', null, '心愿单', 'Wishlist', '巴塔哥尼亚冰川湖群、松林木屋与湖区七湖公路。', 'Patagonian glacial lakes, timber lodges & Seven Lakes drive.')
    ]),

    // 25. South Africa (710) — 4 cities
    '710': makeCountryCatalog({
      status: 'idle',
      period: { zh: '好望角双洋心愿单', en: 'Cape Wishlist' },
      note: { zh: '桌山云毯、好望角印度洋大西洋交汇与企鹅海滩。', en: 'Table Mountain cloud cloth, Cape of Good Hope & coastal penguins.' }
    }, [
      city('开普敦市', 'Cape Town', 'Western Cape', 18.42, -33.92, 'idle', null, '心愿单', 'Wishlist', '桌山白色云毯、查普曼悬崖海景公路与好望角灯塔。', 'Table Mountain cloud cloth, Chapman’s Peak drive & Cape Point.'),
      city('约翰内斯堡市', 'Johannesburg', 'Gauteng', 28.05, -26.20, 'idle', null, '心愿单', 'Wishlist', '马博嫩当代艺术街区、蓝花楹大道与非洲历史博物馆。', 'Maboneng arts district & spring jacaranda-lined streets.'),
      city('德班市', 'Durban', 'KwaZulu-Natal', 31.02, -29.86, 'idle', null, '心愿单', 'Wishlist', '印度洋金色冲浪海岸与温暖热带植物园。', 'Warm Indian Ocean surf beaches & lush botanic gardens.'),
      city('比勒陀利亚市', 'Pretoria', 'Gauteng', 28.23, -25.75, 'idle', null, '心愿单', 'Wishlist', '十月满城盛放的紫色蓝花楹大道与联合大厦花园。', 'October purple jacaranda avenues and Union Buildings gardens.')
    ]),

    // 26. UAE (784) — 3 cities
    '784': makeCountryCatalog({
      status: 'idle',
      period: { zh: '沙漠未来建筑心愿单', en: 'Gulf Architecture Wishlist' },
      note: { zh: '阿布扎比海上光雨卢浮宫与迪拜沙漠日落星辰。', en: 'Abu Dhabi’s light-rain Louvre dome & Dubai’s desert twilight.' }
    }, [
      city('迪拜市', 'Dubai', 'Dubai', 55.27, 25.20, 'idle', null, '心愿单', 'Wishlist', '未来博物馆环形书法立面、阿法迪老城风塔与红沙日落。', 'Museum of the Future calligraphy ring, wind towers & red dunes.'),
      city('阿布扎比市', 'Abu Dhabi', 'Abu Dhabi', 54.37, 24.45, 'idle', null, '心愿单', 'Wishlist', '让·努维尔海上卢浮宫镂空穹顶的“光雨”奇观。', 'Jean Nouvel’s Louvre Abu Dhabi dome filtering sunlit “rain of light”.'),
      city('沙迦市', 'Sharjah', 'Sharjah', 55.42, 25.34, 'idle', null, '心愿单', 'Wishlist', '雨屋艺术装置、伊斯兰文明博物馆与阿联酋艺术双年展。', 'Rain Room installation & acclaimed Sharjah Art Biennial.')
    ]),

    // 27. Antarctica (010) — 4 Scientific Stations!
    '010': makeCountryCatalog({
      status: 'idle',
      period: { zh: '极地终极梦想', en: 'Polar Horizon Dream' },
      note: { zh: '穿越德雷克海峡，亲眼见证蓝色冰山与第七大陆的极地科考站。', en: 'Crossing the Drake Passage to witness cobalt icebergs and Antarctic research stations.' }
    }, [
      city('长城站', 'Great Wall Station', 'King George Island', -58.96, -62.22, 'idle', null, '极地心愿', 'Polar Dream', '中国首座南极科考站，坐落于乔治王岛菲尔德斯半岛冰湾。', 'China’s first Antarctic station on Fildes Peninsula, King George Island.'),
      city('中山站', 'Zhongshan Station', 'Larsemann Hills', 76.37, -69.37, 'idle', null, '极地心愿', 'Polar Dream', '东南极普里兹湾畔的极光观测重镇，与极夜冰原相伴。', 'East Antarctic coastal station on Prydz Bay famed for southern auroras.'),
      city('麦克默多站', 'McMurdo Station', 'Ross Island', 166.67, -77.85, 'idle', null, '极地心愿', 'Polar Dream', '罗斯岛埃里伯斯火山脚下规模最大的南极科研社区。', 'Antarctica’s largest research hub beneath Mt. Erebus on Ross Island.'),
      city('昆仑站', 'Kunlun Station', 'Dome A', 77.12, -80.42, 'idle', null, '极地心愿', 'Polar Dream', '矗立在海拔四千米冰穹A之巅的地球最纯净天文观测点。', 'Perched atop 4,087m Dome A — one of Earth’s clearest stargazing sites.')
    ])
  };

export const LIFE_COUNTRY_FOOTPRINTS: Record<string, LifeCountryFootprint> = {};
for (const [isoId, arr] of Object.entries(LIFE_FAMOUS_CITIES)) {
  LIFE_COUNTRY_FOOTPRINTS[isoId] = {
    status: arr.status,
    tripId: arr.tripId,
    period: arr.period,
    note: arr.note,
    litSubs: arr.litSubs,
    cities: arr,
  };
}

/* --------------------------------------------------------------------------
 * 4. CHINA 11 LIT/RESIDENCE PROVINCES & PREFECTURE-CITY FOOTPRINTS
 * -------------------------------------------------------------------------- */
export const LIFE_CHINA_FOOTPRINTS: Record<string, LifeChinaProvinceFootprint> = {
    '310000': {
      status: 'current',
      tripId: 'trip-shanghai',
      period: { zh: '2024.03 — 至今（现居地）', en: '2024.03 — Present (Current Home)' },
      note: {
        zh: '现居梧桐树荫下。白天写分布式存储与系统架构，傍晚沿外滩滨江漫步或拍 35mm 胶片。',
        en: 'Living beneath Shanghai’s plane trees — architecting cloud storage by day and shooting 35mm along the Bund by dusk.'
      },
      cities: {
        '上海市': {
          status: 'current',
          tripId: 'trip-shanghai',
          period: { zh: '2024.03 — 至今', en: '2024.03 — Present' },
          note: {
            zh: '现居城市 · 梧桐树影与晨间手冲、外滩黄浦江落日、35mm 暗房与黑胶爵士日常。',
            en: 'Current home · morning plane-tree walks, golden Bund sunsets, 35mm film darkroom & quiet jazz vinyl.'
          }
        }
      }
    },
    '110000': {
      status: 'past',
      tripId: 'trip-beijing',
      period: { zh: '2021.07 — 2024.02（曾居 2 年 8 个月）', en: '2021.07 — 2024.02 (Lived 2.7 yrs)' },
      note: {
        zh: '从初入职场到深耕 Linux eBPF 内核剖析的近三年时光，见证了无数次秋日银杏与初雪红墙。',
        en: 'Nearly three formative years building Linux eBPF kernel profilers amid autumn ginkgo avenues and snowy courtyards.'
      },
      cities: {
        '北京市': {
          status: 'past',
          tripId: 'trip-beijing',
          period: { zh: '2021.07 — 2024.02', en: '2021.07 — 2024.02' },
          note: {
            zh: '曾居城市 · 深夜调试 TraceLens 与 Multi-Raft 内核引擎，也在亮马河夜跑、红墙银杏与初雪胡同里留下青春注脚。',
            en: 'Past home · late-night TraceLens & Multi-Raft engineering alongside Liangma River runs, ginkgo walls & snowy hutongs.'
          }
        }
      }
    },
    '510000': {
      status: 'past',
      tripId: 'trip-chengdu',
      period: { zh: '2017.09 — 2021.06（曾居 4 年 · 成都）', en: '2017.09 — 2021.06 (Lived 4 yrs · Chengdu)' },
      note: {
        zh: '大学四年长居成都，在锦江茶馆、开源社团与川西雪山胶片中打下系统工程根基。',
        en: 'Four university years in Chengdu — writing micro-kernels, co-founding the OSS guild, and hiking western Sichuan peaks.'
      },
      cities: {
        '成都市': { status: 'past', tripId: 'trip-chengdu', period: { zh: '2017.09 — 2021.06', en: '2017.09 — 2021.06' }, note: { zh: '本科四年常驻城市 · 写下第一版微内核调度器与 3D 软光栅器。', en: 'Four-year university home · first micro-kernel & 3D rasterizer.' } },
        '甘孜藏族自治州': { status: 'visited', tripId: 'trip-chengdu', period: { zh: '2020.10', en: '2020.10' }, note: { zh: '子梅垭口守候贡嘎雪山日照金山，拍下最珍爱的一卷胶片。', en: 'Minya Konka golden sunrise on 35mm film from Zimei Pass.' } },
        '阿坝藏族羌族自治州': { status: 'visited', tripId: 'trip-chengdu', period: { zh: '2019.08', en: '2019.08' }, note: { zh: '四姑娘山双桥沟徒步露营与零点高原银河。', en: 'Mt. Siguniang alpine valley trek under crisp midnight Milky Way.' } },
        '乐山市': { status: 'visited', tripId: 'trip-chengdu', period: { zh: '2018.11', en: '2018.11' }, note: { zh: '周末高铁奔赴钵钵鸡与三江汇流江风。', en: 'Weekend HSR escape for river trails and street cuisine.' } }
      }
    },
    '330000': {
      status: 'visited',
      tripId: 'trip-jiangnan',
      period: { zh: '2024.05 · 烟雨江南', en: '2024.05 · Misty Jiangnan' },
      note: { zh: '杭州西湖六点晨雾、绍兴乌篷船青石巷与舟山东极岛白塔日出。', en: '6 AM West Lake mist in Hangzhou, Shaoxing canals & Zhoushan lighthouse.' },
      cities: {
        '杭州市': { status: 'visited', tripId: 'trip-jiangnan', period: { zh: '2024.05', en: '2024.05' }, note: { zh: '清晨六点的杨公堤垂柳薄雾与满觉陇龙井茶山。', en: '6 AM willow mist along Yanggong Causeway & Longjing hills.' } },
        '绍兴市': { status: 'visited', tripId: 'trip-jiangnan', period: { zh: '2024.05', en: '2024.05' }, note: { zh: '乌篷船摇过青石老桥与黄酒书屋。', en: 'Wooden awning boats gliding beneath mossy stone bridges.' } },
        '舟山市': { status: 'visited', tripId: 'trip-jiangnan', period: { zh: '2024.09', en: '2024.09' }, note: { zh: '东极岛湛蓝海面与悬崖白色灯塔日出。', en: 'East Sea cliff sunrise beside the crimson-and-white lighthouse.' } }
      }
    },
    '320000': {
      status: 'visited',
      tripId: 'trip-jiangnan',
      period: { zh: '2024.08 · 盛夏江南', en: '2024.08 · Summer Gardens' },
      note: { zh: '苏州沧浪亭月洞门竹影漏窗，以及南京紫金山梧桐大道。', en: 'Framed courtyard shadows in Suzhou gardens & Nanjing plane-tree boulevards.' },
      cities: {
        '苏州市': { status: 'visited', tripId: 'trip-jiangnan', period: { zh: '2024.08', en: '2024.08' }, note: { zh: '沧浪亭粉墙竹影、月洞门框景与平江路傍晚评弹。', en: 'Moon-gate bamboo framing at Canglang Pavilion & Pingjiang dusk.' } },
        '南京市': { status: 'visited', tripId: 'trip-jiangnan', period: { zh: '2023.11', en: '2023.11' }, note: { zh: '玄武湖深秋落叶与先锋书店十字架长廊。', en: 'Xuanwu Lake autumn foliage & Librairie Avant-Garde.' } }
      }
    },
    '530000': {
      status: 'visited',
      tripId: 'trip-yunnan',
      period: { zh: '2023.10 · 环洱海骑行', en: '2023.10 · Erhai Cycling' },
      note: { zh: '与好友环洱海骑行 120 公里，北上穿过丽江雪山直抵香格里拉。', en: '120km road-bike loop around Erhai Lake north through Lijiang to Shangri-La.' },
      cities: {
        '大理白族自治州': { status: 'visited', tripId: 'trip-yunnan', period: { zh: '2023.10', en: '2023.10' }, note: { zh: '苍山玉带云与才村码头清晨海鸥，120公里环湖骑行。', en: 'Cangshan cloud belt, dawn piers & 120km cycling loop.' } },
        '丽江市': { status: 'visited', tripId: 'trip-yunnan', period: { zh: '2023.10', en: '2023.10' }, note: { zh: '玉龙雪山蓝月谷蒂芙尼蓝湖水与白沙手冲咖啡。', en: 'Jade Dragon Snow Mountain & Baisha village coffee.' } },
        '迪庆藏族自治州': { status: 'visited', tripId: 'trip-yunnan', period: { zh: '2023.10', en: '2023.10' }, note: { zh: '松赞林寺晨雾金顶与独克宗古城转经筒。', en: 'Golden morning mist over Songzanlin Monastery in Shangri-La.' } },
        '昆明市': { status: 'visited', tripId: 'trip-yunnan', period: { zh: '2023.10', en: '2023.10' }, note: { zh: '翠湖微风与春城中转站。', en: 'Green Lake breeze & spring-city stopover.' } }
      }
    },
    '440000': {
      status: 'visited',
      tripId: 'trip-guangzhou',
      period: { zh: '2023.04 · 岭南春行', en: '2023.04 · Lingnan Spring' },
      note: { zh: '广州东山口红砖骑楼早茶、珠江夜航与深圳湾开源老友重逢。', en: 'Dim sum mornings in Guangzhou and open-source reunions along Shenzhen Bay.' },
      cities: {
        '广州市': { status: 'visited', tripId: 'trip-guangzhou', period: { zh: '2023.04', en: '2023.04' }, note: { zh: '东山口百年红砖洋楼、老榕树影与珠江夜航流光。', en: 'Dongshankou red-brick villas & Pearl River twilight cruise.' } },
        '深圳市': { status: 'visited', tripId: 'trip-guangzhou', period: { zh: '2023.04', en: '2023.04' }, note: { zh: '华强北硬件零件奇观与深圳湾海风骑行道。', en: 'Huaqiangbei electronics markets & bayfront cycling path.' } }
      }
    },
    '610000': {
      status: 'visited',
      tripId: 'trip-xian',
      period: { zh: '2022.10 · 长安秋雨', en: '2022.10 · Chang’an Rain' },
      note: { zh: '西安古城墙十四公里夜骑听雨，碑林博物馆品千年刻石书法。', en: 'Cycling atop Xi’an’s lantern-lit city wall through autumn rain.' },
      cities: {
        '西安市': { status: 'visited', tripId: 'trip-xian', period: { zh: '2022.10', en: '2022.10' }, note: { zh: '永宁门古城墙夜骑、大雁塔秋雨涟漪与碑林书法拓片。', en: 'Lantern-lit city wall ride, rain-washed pagoda & Stone Steles.' } }
      }
    },
    '650000': {
      status: 'visited',
      tripId: 'trip-xinjiang',
      period: { zh: '2023.07 · 北疆盛夏自驾', en: '2023.07 · Xinjiang 4x4' },
      note: { zh: '六人越野车队穿越独库公路，在赛里木湖与伊犁看晚上十点落日。', en: 'Six-person road-trip crew across the Duku Highway, Sayram Lake & Ili meadows.' },
      cities: {
        '伊犁哈萨克自治州': { status: 'visited', tripId: 'trip-xinjiang', period: { zh: '2023.07', en: '2023.07' }, note: { zh: '独库公路雪墙云杉与琼库什台十点落日星河篝火。', en: 'Duku Highway switchbacks & Jongkushitai starry campfire.' } },
        '博尔塔拉蒙古自治州': { status: 'visited', tripId: 'trip-xinjiang', period: { zh: '2023.07', en: '2023.07' }, note: { zh: '赛里木湖大西洋最后一滴眼泪的透亮湛蓝与野花岸。', en: 'Crystal turquoise waters and wildflower shores of Sayram Lake.' } },
        '乌鲁木齐市': { status: 'visited', tripId: 'trip-xinjiang', period: { zh: '2023.07', en: '2023.07' }, note: { zh: '大巴扎香料市集与北疆自驾小队集结起点。', en: 'Grand Bazaar spices & starting hub of our 4x4 expedition.' } }
      }
    },
    '540000': {
      status: 'visited',
      tripId: 'trip-tibet',
      period: { zh: '2022.08 · 青藏铁路雪域行', en: '2022.08 · Tibet Railway' },
      note: { zh: '乘 Z21 次天路列车抵达海拔四千米纯净日光，俯瞰宝石蓝羊卓雍措。', en: 'Forty hours aboard the Z21 railway into Himalayan sunlight and sapphire Yamdrok Lake.' },
      cities: {
        '拉萨市': { status: 'visited', tripId: 'trip-tibet', period: { zh: '2022.08', en: '2022.08' }, note: { zh: '八廓街清晨甜茶与布达拉宫广场第一缕红山日光。', en: 'Barkhor Street sweet tea & Potala Palace dawn light.' } },
        '山南市': { status: 'visited', tripId: 'trip-tibet', period: { zh: '2022.08', en: '2022.08' }, note: { zh: '岗巴拉山口四千九百米俯瞰羊卓雍措宝石蓝湖湾。', en: 'Sapphire bends of Yamdrok Lake from 4,900m Gampala Pass.' } },
        '林芝市': { status: 'visited', tripId: 'trip-tibet', period: { zh: '2022.08', en: '2022.08' }, note: { zh: '南迦巴瓦峰云开雾散的珍贵十分钟。', en: 'Namcha Barwa emerging dramatically through alpine mist.' } }
      }
    },
    '350000': {
      status: 'visited',
      tripId: 'trip-xiamen',
      period: { zh: '2024.01 · 闽南暖冬看海', en: '2024.01 · Warm Winter Sea' },
      note: { zh: '坐鹭江渡轮登鼓浪屿听海风琴声，去泉州西街看开元双塔暮色。', en: 'Winter ferry to Gulangyu Island & sunset kung-fu tea in Quanzhou.' },
      cities: {
        '厦门市': { status: 'visited', tripId: 'trip-xiamen', period: { zh: '2024.01', en: '2024.01' }, note: { zh: '鼓浪屿红砖三角梅小巷与鹭江橘色落日渡轮。', en: 'Gulangyu red-brick lanes & molten tangerine sunset ferry.' } },
        '泉州市': { status: 'visited', tripId: 'trip-xiamen', period: { zh: '2024.01', en: '2024.01' }, note: { zh: '开元寺东西宋塔晚霞与闽南功夫茶。', en: 'Song-dynasty Kaiyuan twin pagodas & kung-fu tea.' } }
      }
    }
  };

/* --------------------------------------------------------------------------
 * 5. EXTRA WORLD CITIES & ANTARCTIC STATIONS
 * -------------------------------------------------------------------------- */
export const EXTRA_COUNTRY_CITIES: Record<string, ExtraCountryCity[]> = {
    '010': [
      { name: '长城站', en: 'Great Wall Station', lon: -58.96, lat: -62.22, note: { zh: '中国首座南极科考站，位于西南极乔治王岛菲尔德斯半岛。', en: 'China’s first Antarctic research station on King George Island.' } },
      { name: '中山站', en: 'Zhongshan Station', lon: 76.37, lat: -69.37, note: { zh: '位于东南极拉斯曼丘陵，极光与冰盖观测重镇。', en: 'East Antarctic research base in the Larsemann Hills, famed for auroras.' } },
      { name: '麦克默多站', en: 'McMurdo Station', lon: 166.67, lat: -77.85, note: { zh: '南极洲规模最大的科研与后勤枢纽，坐落于罗斯岛南端。', en: 'Antarctica’s largest scientific hub on Ross Island.' } }
    ],
    '826': [{ name: '伦敦市', en: 'London', lon: -0.12, lat: 51.51 }, { name: '爱丁堡市', en: 'Edinburgh', lon: -3.19, lat: 55.95 }, { name: '牛津市', en: 'Oxford', lon: -1.25, lat: 51.75 }, { name: '曼彻斯特市', en: 'Manchester', lon: -2.24, lat: 53.48 }],
    '276': [{ name: '柏林市', en: 'Berlin', lon: 13.40, lat: 52.52 }, { name: '慕尼黑市', en: 'Munich', lon: 11.58, lat: 48.14 }, { name: '汉堡市', en: 'Hamburg', lon: 9.99, lat: 53.55 }, { name: '法兰克福市', en: 'Frankfurt', lon: 8.68, lat: 50.11 }],
    '036': [{ name: '悉尼市', en: 'Sydney', lon: 151.21, lat: -33.87 }, { name: '墨尔本市', en: 'Melbourne', lon: 144.96, lat: -37.81 }, { name: '布里斯班市', en: 'Brisbane', lon: 153.02, lat: -27.47 }, { name: '珀斯市', en: 'Perth', lon: 115.86, lat: -31.95 }],
    '124': [{ name: '温哥华市', en: 'Vancouver', lon: -123.12, lat: 49.28 }, { name: '多伦多市', en: 'Toronto', lon: -79.38, lat: 43.65 }, { name: '蒙特利尔市', en: 'Montreal', lon: -73.57, lat: 45.50 }, { name: '班夫镇', en: 'Banff', lon: -115.57, lat: 51.18 }],
    '410': [{ name: '首尔市', en: 'Seoul', lon: 126.98, lat: 37.56 }, { name: '釜山市', en: 'Busan', lon: 129.07, lat: 35.18 }, { name: '庆州市', en: 'Gyeongju', lon: 129.22, lat: 35.85 }],
    '724': [{ name: '巴塞罗那市', en: 'Barcelona', lon: 2.17, lat: 41.39 }, { name: '马德里市', en: 'Madrid', lon: -3.70, lat: 40.42 }, { name: '塞维利亚市', en: 'Seville', lon: -5.98, lat: 37.39 }],
    '554': [{ name: '奥克兰市', en: 'Auckland', lon: 174.76, lat: -36.85 }, { name: '皇后镇', en: 'Queenstown', lon: 168.66, lat: -45.03 }, { name: '惠灵顿市', en: 'Wellington', lon: 174.77, lat: -41.29 }],
    '643': [{ name: '莫斯科市', en: 'Moscow', lon: 37.62, lat: 55.75 }, { name: '圣彼得堡市', en: 'Saint Petersburg', lon: 30.33, lat: 59.93 }, { name: '符拉迪沃斯托克', en: 'Vladivostok', lon: 131.89, lat: 43.12 }],
    '076': [{ name: '里约热内卢市', en: 'Rio de Janeiro', lon: -43.17, lat: -22.91 }, { name: '圣保罗市', en: 'São Paulo', lon: -46.63, lat: -23.55 }],
    '352': [{ name: '雷克雅未克市', en: 'Reykjavik', lon: -21.94, lat: 64.15 }, { name: '维克镇', en: 'Vik', lon: -19.01, lat: 63.42 }],
    '578': [{ name: '奥斯陆市', en: 'Oslo', lon: 10.75, lat: 59.91 }, { name: '卑尔根市', en: 'Bergen', lon: 5.32, lat: 60.39 }, { name: '特罗姆瑟市', en: 'Tromsø', lon: 18.96, lat: 69.65 }]
  };
