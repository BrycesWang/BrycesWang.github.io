/**
 * 03 Gallery — Personal Asset Manager (个人资产管理系统)
 * Single featured showcase project with bilingual product narrative,
 * core value pillars, solved pain points, accurate Local-First architecture,
 * 4-layer exploded sculpture annotations, and Click-to-Load external video embed facade.
 */

import type { BilingualText, SiteLang } from './site';

export interface ProjectMetric {
  val: string;
  label: BilingualText;
}

export interface ProjectValuePillar {
  code: string;
  title: BilingualText;
  desc: BilingualText;
}

export interface ExplodedLayerSpec {
  id: 'L1' | 'L2' | 'L3' | 'L4';
  code: string;
  enTitle: string;
  zhSub: string;
  enSub: string;
}

export interface GalleryProject {
  id: string;
  code: string;
  name: string;
  displayName: BilingualText;
  shortPlaque: string;
  badgeChip: BilingualText;
  plaqueHint: BilingualText;
  menuBrief: BilingualText;
  cat: BilingualText;
  title: BilingualText;
  spotSummary: BilingualText;
  spotSpecs: { zh: readonly string[]; en: readonly string[] };
  blueprint: BilingualText;
  fullDesc: BilingualText;
  valuePillars: readonly ProjectValuePillar[];
  painPoints: { zh: readonly string[]; en: readonly string[] };
  metrics: readonly ProjectMetric[];
  stack: readonly string[];
  videoDuration: string;
  /**
   * 外部视频平台 iframe 内嵌地址（Click-to-Load 按需挂载，默认空字符串占位）。
   * 上传宣传片至抖音 / B站 / YouTube 后填入对应的 iframe src 即可在弹窗内直接播放：
   * - 抖音示例：'https://open.douyin.com/player/video?vid=YOUR_VIDEO_ID&autoplay=1'
   * - B站示例：'https://player.bilibili.com/player.html?bvid=BV1xxxxxxxxx&high_quality=1&danmaku=0'
   * - YouTube 示例：'https://www.youtube-nocookie.com/embed/YOUR_VIDEO_ID?autoplay=1&rel=0'
   */
  videoEmbedUrl: string;
  /**
   * 可选：外部视频平台直达观看页面 URL（当平台限制 iframe 或希望跳转原站观看时提供快捷入口）。
   * - 抖音示例：'https://www.douyin.com/video/YOUR_VIDEO_ID'
   * - B站示例：'https://www.bilibili.com/video/BV1xxxxxxxxx'
   */
  videoPlatformUrl: string;
  /** 轻量静态封面图路径（位于 public/ 下，经 assetUrl() 解析） */
  videoPoster: string;
  /** 外部视频平台展示标签（中英双语） */
  videoPlatformLabel: BilingualText;
}

export interface GalleryI18nDict {
  folioLabel: string;
  watchFilmBtn: string;
  openDossierBtn: string;
  explodeBtn: string;
  assembleBtn: string;
  videoKicker: string;
  videoPlayCta: string;
  videoMeta: string;
  videoWatchExternal: string;
  videoPendingTitle: string;
  videoPendingBody: string;
  videoPendingClose: string;
  valuesLabel: string;
  painPointsLabel: string;
  stackLabel: string;
  blueprintTag: string;
  closeModalLabel: string;
  closeModalTitle: string;
  replayFilmBtn: string;
  staticHint: string;
  liveHint: string;
}

export const EXPLODED_LAYERS: readonly ExplodedLayerSpec[] = [
  {
    id: 'L4',
    code: '04',
    enTitle: 'OPT-IN SYNC',
    zhSub: '可选飞书同步',
    enSub: 'Feishu Multi-Endpoint',
  },
  {
    id: 'L3',
    code: '03',
    enTitle: 'VOLUMETRIC PORTFOLIO',
    zhSub: '立体全景数据',
    enSub: '3D Allocation & NAV',
  },
  {
    id: 'L2',
    code: '02',
    enTitle: 'MULTI-MARKET & FX',
    zhSub: '跨市场汇率环',
    enSub: 'A/HK/US · CNY ⇄ USD',
  },
  {
    id: 'L1',
    code: '01',
    enTitle: 'LOCAL VAULT',
    zhSub: '本地加密底核',
    enSub: 'SQLite & Keyring Core',
  },
] as const;

export const GALLERY_I18N: Record<SiteLang, GalleryI18nDict> = {
  zh: {
    folioLabel: '精选工程作品',
    watchFilmBtn: '▶ 观看产品宣传片',
    openDossierBtn: '查看架构档案　↗',
    explodeBtn: '拆解展柜　＋',
    assembleBtn: '重新组装　−',
    videoKicker: '产品发布短片 · 全虚构演示数据',
    videoPlayCta: '播放宣传片',
    videoMeta: '01:12 · 16:9 HD · 点击按需加载',
    videoWatchExternal: '前往原平台观看 ↗',
    videoPendingTitle: '宣传片待配置外链内嵌地址',
    videoPendingBody:
      '宣传片已制作完成，上传抖音等平台后在 src/data/projects.ts 填入 videoEmbedUrl 即可直接内嵌播放。',
    videoPendingClose: '返回封面',
    valuesLabel: '核心功能与产品价值',
    painPointsLabel: '解决的真实痛点',
    stackLabel: '核心技术栈',
    blueprintTag: '系统架构',
    closeModalLabel: '关闭项目档案',
    closeModalTitle: '关闭 (Esc)',
    replayFilmBtn: '▶ 播放 / 重载宣传片',
    staticHint: '点击切换拆解图',
    liveHint: '拖动旋转 · 点击拆装',
  },
  en: {
    folioLabel: 'Featured Engineering Work',
    watchFilmBtn: '▶ Watch Launch Film',
    openDossierBtn: 'Architecture Dossier　↗',
    explodeBtn: 'Explode　＋',
    assembleBtn: 'Assemble　−',
    videoKicker: 'Product Launch Film · Simulated Demo Data',
    videoPlayCta: 'Play Launch Film',
    videoMeta: '01:12 · 16:9 HD · Click-to-Load Embed',
    videoWatchExternal: 'Watch on Platform ↗',
    videoPendingTitle: 'External Video Embed Ready',
    videoPendingBody:
      'The launch film is produced. After uploading to Douyin, Bilibili, or YouTube, paste the iframe URL into videoEmbedUrl inside src/data/projects.ts to enable inline playback.',
    videoPendingClose: 'Back to Cover',
    valuesLabel: 'Core Capabilities & Value',
    painPointsLabel: 'Pain Points Solved',
    stackLabel: 'Tech Stack',
    blueprintTag: 'ARCHITECTURE',
    closeModalLabel: 'Close project dossier',
    closeModalTitle: 'Close (Esc)',
    replayFilmBtn: '▶ Play / Reload Launch Film',
    staticHint: 'Tap to toggle cutaway',
    liveHint: 'Drag to orbit · Tap to explode',
  },
};

export const PERSONAL_ASSET_MANAGER: GalleryProject = {
  id: 'personal-asset-manager',
  code: '01',
  name: 'Personal Asset Manager',
  displayName: {
    zh: '个人资产管理系统',
    en: 'Personal Asset Manager',
  },
  shortPlaque: 'Asset Manager',
  badgeChip: {
    zh: 'LOCAL-FIRST · 本地私密',
    en: 'LOCAL-FIRST · ZERO-LEAK',
  },
  plaqueHint: {
    zh: '深空灰光学玻璃数据架构雕塑',
    en: 'Space-Gray & Optical Glass Data Monolith',
  },
  menuBrief: {
    zh: 'Local-First 全平台多券商个人资产管理系统',
    en: 'Local-First Multi-Broker & Multi-Currency Asset System',
  },
  cat: {
    zh: 'PYTHON · FASTAPI · LOCAL-FIRST 资产系统',
    en: 'PYTHON · FASTAPI · LOCAL-FIRST WEALTH ENGINE',
  },
  title: {
    zh: 'Personal Asset Manager · 个人资产管理系统',
    en: 'Personal Asset Manager · Local-First Wealth Dashboard',
  },
  spotSummary: {
    zh: '面向跨市场多账户家庭财务的本地优先资产管理系统。自动化聚合多银行存款与 A 股、美港股等全球券商持仓，内置 CNY / USD 双本位金融级收益核算与可选飞书多端实时同步，全部账本与接口凭据 100% 本机加密托管。',
    en: 'A local-first personal wealth platform unifying multi-bank deposits and global brokerage accounts across A-shares, US, and HK markets—pairing dual-currency TWR/Dietz analytics and optional multi-device Feishu sync with 100% on-device encrypted storage.',
  },
  spotSpecs: {
    zh: ['资产全景透视', '飞书多端同步', '100% 本地加密'],
    en: ['Full Asset Panorama', 'Multi-Device Feishu Sync', '100% Local Encrypted'],
  },
  blueprint: {
    zh: 'SQLite 日快照 + 6-Sheet Excel 双向账本 · OS Keyring 硬件加密 · TWR/Dietz 收益引擎 · 可选飞书多维表格同步',
    en: 'SQLite Daily Snapshots + 6-Sheet Excel Ledger · OS Keyring Vault · TWR/Dietz Return Engine · Optional Feishu Bitable Sync',
  },
  fullDesc: {
    zh: '当家庭财富分散在多家银行活期/定期存款、支付宝以及横跨 A 股、美股、港股的多个券商账户中，既难以一眼看清资产全貌，又不愿将敏感财务明细托管给第三方云端 App。Personal Asset Manager 以 Local-First 为设计基石，在个人本机完成多平台数据整合、多币种实时折算与金融级收益分析，并支持按需同步至个人私有飞书多维表格，实现电脑、手机与 iPad 多端随时查看。',
    en: 'When household wealth spans multiple banks, cash wallets, and brokerages across A-share, US, and Hong Kong markets, getting an accurate financial overview without surrendering private records to third-party cloud apps is notoriously hard. Personal Asset Manager keeps every ledger and broker credential encrypted on your own machine while unifying valuation, dual-currency return accounting, and optional private Feishu multi-device dashboards.',
  },
  valuePillars: [
    {
      code: '01',
      title: { zh: '资产全景透视', en: 'Holistic Asset Panorama' },
      desc: {
        zh: '自动化整合分散在多银行与多券商的现金、股票、债券、基金与定期理财，按平台、风险层级与资产类别多维穿透，清晰掌握家庭财务全貌，辅助更科学的资产配置与长期规划。',
        en: 'Automatically consolidates cash, equities, bonds, funds, and term deposits across banks and brokerages, offering risk, platform, and asset-class breakdowns for smarter allocation decisions.',
      },
    },
    {
      code: '02',
      title: { zh: '多端实时同步', en: 'Multi-Device Real-Time Sync' },
      desc: {
        zh: '可选对接个人飞书多维表格与私有交互大盘，一键增量同步当日资产与持仓动态，随时随地通过电脑、手机与 iPad 多终端实时查看，全程直连个人空间、零第三方中转。',
        en: 'Optionally syncs incremental snapshots to your private Feishu Bitable and interactive dashboard so you can track live net worth seamlessly across desktop, phone, and iPad with zero third-party relays.',
      },
    },
    {
      code: '03',
      title: { zh: '数据隐私保障', en: 'Local-First Data Privacy' },
      desc: {
        zh: '采用本地 SQLite 数据库 + 6-Sheet Excel 物理隔离存储，券商接口凭据由系统级硬件密钥库（DPAPI / Keychain）加密保存；私人财务数据全程本地处理，杜绝云端隐私泄露风险。',
        en: 'Stores ledgers locally in physically isolated SQLite and 6-Sheet Excel files with broker tokens sealed in OS hardware keychains (DPAPI / Keychain)—keeping all private financial data strictly on-device.',
      },
    },
  ],
  painPoints: {
    zh: [
      '账户分散难聚合：打通多银行活期/定期存款与 IBKR、长桥、东方财富、同花顺等多券商账户，彻底告别手动跨平台对账。',
      '市场多元管理复杂：原生覆盖 A 股、美股、港股及其他海外市场，统一处理跨市场标的估值与行情自动刷新。',
      '双本位收益核算难：受实时汇率波动与跨币种出入金影响，传统账本极易算歪；内置 TWR 时间加权与 Modified Dietz 引擎，精准核算人民币 / 美元双本位真实收益与基准对比。',
      '多资产穿透与零隐私隐患：现金、证券、债券、定期理财统一归类与逐标的混合风控分层，解决第三方记账 App 无法直连券商且必须上传隐私数据的核心顾虑。',
    ],
    en: [
      'Fragmented Accounts Unified: Bridges multiple bank deposits with IBKR, LongBridge, Eastmoney, and Tonghuashun brokerage holdings without tedious manual spreadsheets.',
      'Cross-Market Coverage: Natively tracks A-shares, US, Hong Kong, and international holdings with automated quote & FX refresh.',
      'Accurate Dual-Currency Returns: Eliminates FX distortion and cash-flow noise via institutional TWR & Modified Dietz engines across CNY and USD base currencies.',
      'Multi-Asset Clarity Without Privacy Trade-offs: Unifies cash, equities, bonds, and fixed-term products with per-holding risk tiering—solving third-party apps’ inability to connect brokers safely.',
    ],
  },
  metrics: [
    { val: '100% Local', label: { zh: '本机加密私密存储', en: 'On-Device Encrypted' } },
    { val: 'CNY / USD', label: { zh: '多币种双本位核算', en: 'Dual-Currency FX' } },
    { val: 'TWR · Dietz', label: { zh: '金融级收益引擎', en: 'Institutional Returns' } },
  ],
  stack: [
    'Python 3.11+',
    'FastAPI',
    'SQLite',
    '6-Sheet Excel',
    'Apache ECharts',
    'OS Keyring',
    'IBKR / LongBridge',
    'Feishu Bitable',
  ],
  videoDuration: '01:12',
  // 上传抖音 / B站 / YouTube 后填入对应的 iframe 嵌入播放地址即可直接内嵌播放
  // 例（抖音）: 'https://open.douyin.com/player/video?vid=7xxxxxxxxxxxxxxx&autoplay=1'
  // 例（B站）: 'https://player.bilibili.com/player.html?bvid=BV1xxxxxxxxx&high_quality=1&danmaku=0'
  videoEmbedUrl: '',
  // 可选：填入视频原平台直达链接，供“前往原平台观看”按钮跳转
  // 例（抖音）: 'https://www.douyin.com/video/7xxxxxxxxxxxxxxx'
  videoPlatformUrl: '',
  videoPoster: 'assets/gallery/personal-asset-manager-poster.webp',
  videoPlatformLabel: {
    zh: '抖音 / 视频平台内嵌',
    en: 'Douyin / External Video Embed',
  },
};

export const PROJECTS: readonly GalleryProject[] = [PERSONAL_ASSET_MANAGER];

/**
 * Custom pure-2D Space-Gray & Optical Glass architectural prism emblem for `#shop-modal-thumb`:
 * Concentric Local Vault Base + Dual-FX Precision Ring + Rising Optical NAV Ribbon.
 */
export const MODAL_THUMB_SVG: readonly string[] = [
  '<svg viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg">' +
    '<rect x="4.5" y="4.5" width="47" height="47" rx="8" fill="#181b22" stroke="#8f9bae" stroke-opacity="0.48" stroke-width="1.2"/>' +
    '<ellipse cx="28" cy="39.5" rx="15" ry="4.2" fill="#23262d" stroke="#c8d3e0" stroke-opacity="0.65" stroke-width="1"/>' +
    '<ellipse cx="28" cy="30.5" rx="16.5" ry="4.8" stroke="#5ea9b8" stroke-opacity="0.72" stroke-width="1" stroke-dasharray="2.5 2"/>' +
    '<path d="M16 29.5 L22.5 24.5 L28 26.8 L38 17.5" stroke="#dceeff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M16 29.5 L22.5 24.5 L28 26.8 L38 17.5 V31.5 H16 Z" fill="#4d88c8" fill-opacity="0.28"/>' +
    '<polygon points="38,14 41,17.5 38,21 35,17.5" fill="#d8e6f2" stroke="#8ecae6" stroke-width="0.9"/>' +
  '</svg>',
];
