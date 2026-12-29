/**
 * ACT 05: Mountain Long-Take Scroll & 2.35:1 Film Credits Data
 * - Pure bilingual ZH / EN copy (zero Chinese residue in EN mode)
 * - Compact mobile EN labels for QA-01 (<=480px zero horizontal overflow)
 * - Exact calibrated spline, bridge, landmark focusBox, waterZone & lantern geometry
 * - Zero inline base64; static WebP assets are loaded lazily via ASSET_MANIFEST.journey
 */

export interface BilingualText {
  zh: string;
  en: string;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface TrailControlPoint {
  x: number;
  y: number;
  landmarkId?: string;
  bridge?: string;
  elevation?: number;
}

export interface BridgeConfig {
  id: string;
  name: string;
  startPointIndex: number;
  apexPointIndex: number;
  endPointIndex: number;
  apex: Point2D;
  rushVaultLiftPx: number;
}

export interface LandmarkFocusBox {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

export interface LandmarkConfig {
  id: string;
  pathPointIndex: number;
  triggerRadius: number;
  flagAnchor: Point2D;
  focusBox: LandmarkFocusBox;
  cameraZoom: number;
  cardDock: 'left' | 'right';
  accent: string;
  biome: string;
}

export interface WaterZoneConfig {
  name: string;
  points: [number, number][];
  flowDir: [number, number];
  shimmerTint: string;
  hasWaterfall: boolean;
  waterfallRect?: { x: number; y: number; w: number; h: number };
  hasKoi: boolean;
  hasSteam: boolean;
}

export interface LanternGlowConfig {
  x: number;
  y: number;
  radius: number;
  color: string;
  flickerSpeed: number;
}

export interface SpriteAnchorConfig {
  width: number;
  height: number;
  footAnchor: Point2D;
  snoutAnchor: Point2D;
  naturalFacing: 'left' | 'right';
  nostrilLeft: Point2D;
  nostrilRight: Point2D;
}

export type JourneyPillarId =
  | 'systems'
  | 'distributed'
  | 'craft'
  | 'SDE'
  | 'Embedded'
  | 'Embedded Engineer'
  | 'TBD'
  | (string & {});

export interface JourneyStage {
  id: string;
  code: string;
  actZh: string;
  actEn: string;
  years: string;
  pillarId: JourneyPillarId;
  accent: string;
  landmark: BilingualText;
  title: BilingualText;
  role: BilingualText;
  summary: BilingualText;
  creditsOneLiner: BilingualText[];
  metrics: BilingualText[];
}

export interface JourneyPillar {
  id: JourneyPillarId;
  stripeColor: string;
  title: BilingualText;
  subtitle: BilingualText;
  stats: Array<{ zh: string; en: string; value: number }>;
}

export interface FinaleHighlight {
  value: string;
  enValue: string;
  zhLabel: string;
  enLabel: string;
  accent: string;
}

export const JOURNEY_CONFIG = {
  meta: {
    version: '2.0.0-final',
    theme: 'kimetsu-cinema-4k-v2',
    isPlaceholder: false,
  },
  panoramaWidth: 4184,
  panoramaHeight: 1259,
  runner: {
    width: 182,
    height: 182,
    footAnchor: { x: 0.6748, y: 0.9442 },
    snoutAnchor: { x: 0.68641, y: 0.47803 },
    naturalFacing: 'right' as 'left' | 'right',
    nostrilLeft: { x: 0.6723, y: 0.48416 },
    nostrilRight: { x: 0.70052, y: 0.47189 },
  } as SpriteAnchorConfig,
  senseSprite: {
    width: 186,
    height: 186,
    footAnchor: { x: 0.47803, y: 0.78274 },
    snoutAnchor: { x: 0.68701, y: 0.45193 },
    naturalFacing: 'right' as 'left' | 'right',
    nostrilLeft: { x: 0.67307, y: 0.45727 },
    nostrilRight: { x: 0.70096, y: 0.44659 },
  } as SpriteAnchorConfig,
  camera: {
    cruiseZoom: 1.02,
    landmarkZoomDefault: 1.15,
    parallaxPxX: 14,
    parallaxPxY: 7,
    bokehBlurPx: 1.65,
    bokehBrightness: 0.975,
    bokehSaturate: 1.015,
    cruiseFocusRx: 370,
    cruiseFocusRy: 290,
  },
  pathControlPoints: [
    { x: 248, y: 603, landmarkId: 'w1-1' },
    { x: 362, y: 648 },
    { x: 399, y: 685 },
    { x: 355, y: 735 },
    { x: 393, y: 789 },
    { x: 513, y: 856 },
    { x: 565, y: 881 },
    { x: 683, y: 848, landmarkId: 'w1-2' },
    { x: 795, y: 814, bridge: 'left' },
    { x: 910, y: 777, bridge: 'left' },
    { x: 1035, y: 765, bridge: 'left', elevation: 10 },
    { x: 1162, y: 778, bridge: 'left' },
    { x: 1282, y: 814, bridge: 'left' },
    { x: 1351, y: 844 },
    { x: 1411, y: 900 },
    { x: 1532, y: 952, landmarkId: 'w2-1' },
    { x: 1713, y: 1006 },
    { x: 1908, y: 1032 },
    { x: 2139, y: 1021 },
    { x: 2367, y: 992 },
    { x: 2564, y: 970, landmarkId: 'w2-2' },
    { x: 2716, y: 931 },
    { x: 2828, y: 866 },
    { x: 2960, y: 852 },
    { x: 3110, y: 849, landmarkId: 'w3-1' },
    { x: 3287, y: 880 },
    { x: 3375, y: 879 },
    { x: 3464, y: 870, bridge: 'right' },
    { x: 3560, y: 844, bridge: 'right' },
    { x: 3656, y: 836, bridge: 'right', elevation: 10 },
    { x: 3751, y: 844, bridge: 'right' },
    { x: 3843, y: 870, bridge: 'right' },
    { x: 3908, y: 869 },
    { x: 3943, y: 839 },
    { x: 3969, y: 779 },
    { x: 4039, y: 724 },
    { x: 4052, y: 664 },
    { x: 4015, y: 617 },
    { x: 3904, y: 562 },
    { x: 3927, y: 533, landmarkId: 'boss' },
  ] satisfies TrailControlPoint[],
  bridges: [
    {
      id: 'left',
      name: 'Left Vermilion Taiko Bridge',
      startPointIndex: 8,
      apexPointIndex: 10,
      endPointIndex: 12,
      apex: { x: 1035, y: 765 },
      rushVaultLiftPx: 34,
    },
    {
      id: 'right',
      name: 'Right Vermilion Taiko Bridge',
      startPointIndex: 27,
      apexPointIndex: 29,
      endPointIndex: 31,
      apex: { x: 3656, y: 836 },
      rushVaultLiftPx: 36,
    },
  ] satisfies BridgeConfig[],
  landmarks: [
    {
      id: 'w1-1',
      pathPointIndex: 0,
      triggerRadius: 0.048,
      flagAnchor: { x: 222, y: 311 },
      focusBox: { cx: 257, cy: 474, rx: 354, ry: 416 },
      cameraZoom: 1.14,
      cardDock: 'right',
      accent: '#b892ff',
      biome: 'wisteria',
    },
    {
      id: 'w1-2',
      pathPointIndex: 7,
      triggerRadius: 0.045,
      flagAnchor: { x: 684, y: 321 },
      focusBox: { cx: 775, cy: 607, rx: 460, ry: 400 },
      cameraZoom: 1.15,
      cardDock: 'left',
      accent: '#2ebfa5',
      biome: 'cedar',
    },
    {
      id: 'w2-1',
      pathPointIndex: 15,
      triggerRadius: 0.056,
      flagAnchor: { x: 1595, y: 293 },
      focusBox: { cx: 1620, cy: 617, rx: 493, ry: 455 },
      cameraZoom: 1.16,
      cardDock: 'left',
      accent: '#f2a65a',
      biome: 'asakusa',
    },
    {
      id: 'w2-2',
      pathPointIndex: 20,
      triggerRadius: 0.054,
      flagAnchor: { x: 2505, y: 302 },
      focusBox: { cx: 2540, cy: 636, rx: 495, ry: 462 },
      cameraZoom: 1.15,
      cardDock: 'left',
      accent: '#c79dff',
      biome: 'butterfly',
    },
    {
      id: 'w3-1',
      pathPointIndex: 24,
      triggerRadius: 0.05,
      flagAnchor: { x: 3187, y: 378 },
      focusBox: { cx: 3178, cy: 724, rx: 452, ry: 478 },
      cameraZoom: 1.16,
      cardDock: 'left',
      accent: '#d94638',
      biome: 'forge',
    },
    {
      id: 'boss',
      pathPointIndex: 39,
      triggerRadius: 0.052,
      flagAnchor: { x: 3745, y: 178 },
      focusBox: { cx: 3861, cy: 393, rx: 425, ry: 410 },
      cameraZoom: 1.16,
      cardDock: 'left',
      accent: '#dfb468',
      biome: 'infinity',
    },
  ] satisfies LandmarkConfig[],
  waterZones: [
    {
      name: 'sagiri-waterfall-stream',
      points: [
        [920, 835],
        [1185, 840],
        [1215, 960],
        [1080, 1135],
        [995, 1230],
        [745, 1225],
        [785, 1075],
        [880, 965],
      ],
      flowDir: [-0.35, 0.55],
      shimmerTint: 'rgba(155, 250, 244, 0.28)',
      hasWaterfall: true,
      waterfallRect: { x: 1020, y: 425, w: 145, h: 300 },
      hasKoi: false,
      hasSteam: false,
    },
    {
      name: 'central-jade-koi-lake',
      points: [
        [1560, 725],
        [1880, 685],
        [2260, 665],
        [2575, 685],
        [2730, 745],
        [2685, 865],
        [2485, 935],
        [2160, 975],
        [1835, 980],
        [1620, 910],
        [1515, 825],
      ],
      flowDir: [0.35, 0.06],
      shimmerTint: 'rgba(166, 246, 238, 0.26)',
      hasWaterfall: true,
      waterfallRect: { x: 2095, y: 395, w: 135, h: 265 },
      hasKoi: false,
      hasSteam: false,
    },
    {
      name: 'swordsmith-hot-spring',
      points: [
        [2925, 955],
        [3230, 975],
        [3410, 1060],
        [3510, 1155],
        [3465, 1225],
        [3095, 1225],
        [2945, 1125],
        [2895, 1025],
      ],
      flowDir: [0.22, 0.16],
      shimmerTint: 'rgba(182, 248, 242, 0.24)',
      hasWaterfall: false,
      hasKoi: false,
      hasSteam: true,
    },
    {
      name: 'right-bridge-rapids',
      points: [
        [3510, 895],
        [3790, 915],
        [3915, 1035],
        [3935, 1220],
        [3640, 1220],
        [3520, 1045],
      ],
      flowDir: [0.32, 0.58],
      shimmerTint: 'rgba(170, 248, 250, 0.28)',
      hasWaterfall: true,
      waterfallRect: { x: 3448, y: 555, w: 105, h: 245 },
      hasKoi: false,
      hasSteam: false,
    },
  ] satisfies WaterZoneConfig[],
  lanternGlows: [
    { x: 198, y: 555, radius: 72, color: '#ffcf78', flickerSpeed: 1.4 },
    { x: 396, y: 512, radius: 72, color: '#ffcf78', flickerSpeed: 1.6 },
    { x: 266, y: 690, radius: 78, color: '#ffd07a', flickerSpeed: 1.5 },
    { x: 586, y: 748, radius: 74, color: '#ffd07a', flickerSpeed: 1.7 },
    { x: 365, y: 952, radius: 88, color: '#ffca70', flickerSpeed: 1.8 },
    { x: 755, y: 538, radius: 106, color: '#ffb95e', flickerSpeed: 1.9 },
    { x: 878, y: 555, radius: 78, color: '#ffba62', flickerSpeed: 1.7 },
    { x: 1565, y: 382, radius: 110, color: '#ff6c3e', flickerSpeed: 2.3 },
    { x: 1795, y: 392, radius: 105, color: '#ff6c3e', flickerSpeed: 2.1 },
    { x: 1585, y: 492, radius: 116, color: '#ff7842', flickerSpeed: 2.4 },
    { x: 1795, y: 492, radius: 108, color: '#ff7842', flickerSpeed: 2 },
    { x: 1625, y: 605, radius: 112, color: '#ffa64a', flickerSpeed: 1.9 },
    { x: 1660, y: 745, radius: 100, color: '#ff9644', flickerSpeed: 1.4 },
    { x: 2102, y: 720, radius: 74, color: '#ffd68a', flickerSpeed: 1.5 },
    { x: 2515, y: 445, radius: 96, color: '#ffd082', flickerSpeed: 1.6 },
    { x: 2510, y: 575, radius: 108, color: '#ffc676', flickerSpeed: 1.5 },
    { x: 3118, y: 652, radius: 144, color: '#ff6e26', flickerSpeed: 3.1 },
    { x: 3205, y: 585, radius: 92, color: '#ffaa4a', flickerSpeed: 2.4 },
    { x: 2912, y: 642, radius: 82, color: '#ffb85a', flickerSpeed: 2 },
    { x: 3948, y: 490, radius: 134, color: '#ffd470', flickerSpeed: 2.1 },
    { x: 3955, y: 380, radius: 126, color: '#ffc65c', flickerSpeed: 2.3 },
    { x: 3942, y: 272, radius: 112, color: '#ffcb68', flickerSpeed: 1.9 },
    { x: 3755, y: 425, radius: 110, color: '#ffc258', flickerSpeed: 2.2 },
    { x: 3630, y: 462, radius: 98, color: '#ffbe52', flickerSpeed: 2 },
  ] satisfies LanternGlowConfig[],
};

export const JOURNEY_STORY_DATA = {
  brand: {
    pageTitle: {
      zh: 'Chenyu Wang · 05 经历 · 山野长卷',
      en: 'Chenyu Wang · 05 EXPERIENCE · MOUNTAIN CINEMA SCROLL',
    },
    kamon: {
      zh: '零伍',
      en: '05',
    },
    eyebrow: {
      zh: 'Chenyu Wang · 05 经历 · 山野长卷',
      en: 'Chenyu Wang · 05 EXPERIENCE · MOUNTAIN SCROLL',
    },
    subline: {
      zh: '学习-工作 · 2016 — NOW',
      en: 'STUDY-WORK · 2016 — NOW',
    },
    email: 'chenyuw514@gmail.com',
  },

  ui: {
    langToggle: { zh: 'EN', en: '中' },
    rackFocus: { zh: '景深对焦', en: 'Rack Focus' },
    rackFocusCompact: { zh: '景深', en: 'Focus' },
    boarRush: { zh: '猪突猛进', en: 'Boar Rush' },
    boarRushCompact: { zh: '疾驰', en: 'Rush' },
    spatialSense: { zh: '柒之型 · 空间识觉', en: 'Spatial Awareness' },
    spatialSenseCompact: { zh: '空间识觉', en: 'Sense' },
    creditsBtn: { zh: '电影谢幕', en: 'Film Credits' },
    creditsBtnCompact: { zh: '谢幕', en: 'Credits' },
    resetBtn: { zh: '重置', en: 'Reset' },

    prevStage: { zh: '上一站', en: 'Prev' },
    nextStage: { zh: '下一站', en: 'Next' },
    enterFinale: { zh: '进入电影谢幕 ✦', en: 'Enter Film Credits ✦' },
    cardCollapse: { zh: '收起', en: 'Fold' },
    cardExpand: { zh: '展开经历', en: 'Expand' },
    cardPeek: { zh: '查看当前幕', en: 'View Chapter' },

    scrollHint: {
      zh: '上下滚轮驱动山野奔跑 · Space 空间识觉 · 点击地标疾驰',
      en: 'Scroll to run the mountain trail · Space for Spatial Awareness · Click landmarks to rush',
    },
    scrollTransit: {
      zh: '林间过桥巡航中 · 抵达下一处地标自动聚焦展开',
      en: 'Cruising mountain bridge · Auto-focuses at the next landmark',
    },
    scrollFinale: {
      zh: '已登临无限城之巅 · 继续下滑开启 2.35:1 电影谢幕 ↓',
      en: 'Infinity Castle reached · Scroll down for 2.35:1 Film Credits ↓',
    },
    senseActiveCue: {
      zh: '柒之型 · 空间识觉展开中 — 点击任意感知地标发动疾驰',
      en: 'Seventh Form: Spatial Awareness active — Click any sensed landmark to rush',
    },
    rushCue: {
      zh: '兽之呼吸 · 猪突猛进！！冲向 {landmark}',
      en: 'Beast Breathing · Boar Rush! Charging toward {landmark}',
    },
    snortEasterEgg: {
      zh: '哼哧！！兽之呼吸 · 双刀锋鸣',
      en: 'Hmph!! Beast Breathing · Twin Fang Flash',
    },
    focusOnToast: {
      zh: '光学浅景深对焦已开启',
      en: 'Optical Rack-Focus Bokeh enabled',
    },
    focusOffToast: {
      zh: '景深对焦已关闭（全幅超清原画）',
      en: 'Rack-Focus Bokeh off (full-frame sharp)',
    },
    hereTag: { zh: '当前所在', en: 'HERE' },
    distMeters: { zh: '{m} 米', en: '{m}m' },

    statsDrawer: { zh: '能力面板', en: 'Skill Pillars' },
    closeStats: { zh: '收起', en: 'Close' },
    trailProgress: { zh: '山道进度 {pct}%', en: 'Trail {pct}%' },

    cinemaBrand: {
      zh: 'CHENYU WANG · 05 经历',
      en: 'CHENYU WANG · 05 EXPERIENCE',
    },
    creditsKicker: { zh: 'FIN · 旅途终章', en: 'FIN · THE JOURNEY SO FAR' },
    creditsTitle: { zh: '大正山野长卷 · 全经历谢幕', en: 'THE JOURNEY SO FAR' },
    creditsMeta: {
      zh: 'CHENYU WANG · 2016 — NOW · 六幕工程纪行',
      en: 'CHENYU WANG · 2016 — NOW · SIX CHAPTERS OF SYSTEMS CRAFT',
    },
    creditsJump: { zh: '奔赴此地标', en: 'Visit Landmark' },
    endCardKicker: { zh: 'THE END · 终幕落版', en: 'THE END · CREDITS FINALE' },
    endCardTitle: {
      zh: '以匠心锻造系统，旅途仍在继续',
      en: 'Forging Systems with Craft — The Journey Continues',
    },
    endCardSub: {
      zh: '从校园微内核与软光栅，到生产级 eBPF、确定性仿真与云原生存储内核。',
      en: 'From scratch microkernels & rasterizers to production eBPF, deterministic simulation, and cloud-native storage.',
    },
    ctaRestart: {
      zh: '重走山野旅途（返回藤袭山）',
      en: 'Restart Journey (Mt. Fujikasane)',
    },
    ctaReturnBoss: { zh: '回到无限城之巅', en: 'Return to Infinity Castle' },
    ctaCopyEmail: { zh: '复制联系邮箱', en: 'Copy Email' },
    copiedEmail: {
      zh: '已复制 chenyuw514@gmail.com',
      en: 'Copied chenyuw514@gmail.com',
    },
  },

  stages: [
    {
      id: 'w1-1',
      code: 'W1-1',
      actZh: '第一幕',
      actEn: 'ACT I',
      years: '2016 — 2023',
      pillarId: 'SDE',
      accent: '#b892ff',
      landmark: {
        zh: '大学',
        en: 'College',
      },
      title: {
        zh: '重庆邮电大学(2016-2020)--计算机\n' +
            '西安交通大学(2020-2023)--计算机',
        en: 'CQUPT(2016-2020)--CS\n' +
            'XJTU(2020-2023)--CS',
      },
      role: {
        zh: '学生',
        en: 'Student',
      },
      summary: {
        zh: '学习专业课：数据结构、操作系统、计算机网络、计算机系统结构',
        en: 'Study Major: Data Struct, Operation System, Computer Network, Computer Architecture',
      },
      creditsOneLiner: [
        {
          zh: '二等学业奖学金 2 次',
          en: 'Second-Level Academic Scholarship (2x)',
        },
        {
          zh: '一等学业奖学金 3 次',
          en: 'First-Level Academic Scholarship (3x)',
        },
        {
          zh: '企业奖学金 2 次',
          en: 'Company Scholarship (2x)',
        },
        {
          zh: '国家级比赛 2 次',
          en: 'National Technology Competition(2x)',
        },
      ],
      metrics: [],
    },
    {
      id: 'w1-2',
      code: 'W1-2',
      actZh: '第二幕',
      actEn: 'ACT II',
      years: '2022 — 2022',
      pillarId: 'SDE',
      accent: '#2ebfa5',
      landmark: {
        zh: '实习',
        en: 'Intern',
      },
      title: {
        zh: '美团',
        en: 'MeiTuan',
      },
      role: {
        zh: '后端开发工程师',
        en: 'Software Development Engineer',
      },
      summary: {
        zh: '到店事业部餐饮 saas 后端开发',
        en: 'In-store Business Unit Catering SaaS Backend Development',
      },
      creditsOneLiner: [
        {
          zh: '参与餐饮 saas 下的营销 saas 功能开发。负责商家私域的营销引流，并维护私域社群。',
          en: "Participate in the development of the catering SaaS - marketing SaaS, responsible for the marketing drainage of the merchant's private domain, and maintain the private domain community.",
        },
      ],
      metrics: [],
    },
    {
      id: 'w2-1',
      code: 'W2-1',
      actZh: '第三幕',
      actEn: 'ACT III',
      years: '2023 — 2025',
      pillarId: 'Embedded',
      accent: '#f2a65a',
      landmark: {
        zh: '工作 1',
        en: 'Career 1',
      },
      title: {
        zh: '比亚迪半导体',
        en: 'BYD Semiconductor',
      },
      role: {
        zh: '高级应用工程师 · 首款自研 ADAS 芯片核心软件开发',
        en: 'Senior Applications Engineer · Core Software Engineer of First Self-Developed ADAS Chip',
      },
      summary: {
        zh: '从 0 到 1 完成比亚迪首款自研 ADAS SoC 芯片 “璇玑A3” 软件开发',
        en: "Completed the software development for BYD's first self-developed ADAS SoC chip, 'Xuanji A3' from 0 to 1.",
      },
      creditsOneLiner: [
        {
          zh: '主导完成 IPU Linux Kernel 驱动开发。专注于 IPU 在 Linux Kernel 平台下的驱动开发, 完成并维护了10万行规模的核心代码库, 并基于 分层架构 进行实现',
          en: 'Authored IPU(Image Process Unit) Linux Kernel Driver Development. Focused on developing IPU drivers for the Linux Kernel platform. I completed and maintained the core code repository, implementing a layered architecture.',
        },
        {
          zh: '核间通信系统 (IPC) 设计与实现。独立设计并完成了 ADAS 芯片间的 核间通信系统 (IPC)，该系统成功部署于 Baremetal、RTOS 和 Linux Kernel 等多异构运行环境。',
          en: 'Inter-Processor Communication (IPC) System Design and Implementation. Independently designed and completed the inter-processor communication (IPC) system for ADAS chips. This system was successfully deployed across multiple heterogeneous environments, including Baremetal, RTOS, and Linux Kernel. ',
        },
        {
          zh: 'Secure Boot 安全启动系统开发。设计并完成了关键的 Secure Boot (安全启动) 系统开发，为系统加载镜像的可靠性与安全性提供了坚实保障。',
          en: 'Secure Boot System Development. Designed and completed the critical Secure Boot system development, providing robust security and reliability for system image loading.',
        },
        {
          zh: 'BSP开发及 CV 验证工作。专注于 SoC BSP 开发及 CPU 和 Debug sub-system CV 验证，确保底层硬件功能与处理器核心的稳定性和调试能力。',
          en: ' BSP Development and CV Verification.  Focused on SoC BSP development and CPU, Debug sub-system CV (Chip Verification) to ensure the stability and debugging capabilities of the underlying hardware functions and processor cores.',
        },
      ],
      metrics: [],
    },
    {
      id: 'w2-2',
      code: 'W2-2',
      actZh: '第四幕',
      actEn: 'ACT IV',
      years: '2025-now',
      pillarId: 'Embedded',
      accent: '#c79dff',
      landmark: {
        zh: '工作 2',
        en: 'Career 2',
      },
      title: {
        zh: '字节跳动',
        en: 'ByteDance',
      },
      role: {
        zh: 'BSP 工程师 · AI 芯片核心软件开发',
        en: 'BSP Engineer · Core Software Engineer of AI Chip',
      },
      summary: {
        zh: 'AI 芯片软件开发。主要负责 AI 芯片的 RAS、CPU、验证等工作',
        en: 'AI chip software development. Primarily responsible for RAS, CPU, and verification tasks for AI chips.',
      },
      creditsOneLiner: [
        {
          zh: 'RAS 功能开发。负责 RAS 异常上报及 Dump 诊断',
          en: 'RAS Funtion Development. Focus on RAS Exception Report and Dump Diagnosis',
        },
        {
          zh: 'CPU Sub-System 验证',
          en: 'CPU Sub-System Verification',
        },
      ],
      metrics: [],
    },
    {
      id: 'w3-1',
      code: 'W3-1',
      actZh: '第五幕',
      actEn: 'ACT V',
      years: 'TBD',
      pillarId: 'TBD',
      accent: '#d94638',
      landmark: {
        zh: 'TBD',
        en: 'TBD',
      },
      title: {
        zh: 'TBD',
        en: 'TBD',
      },
      role: {
        zh: 'TBD',
        en: 'TBD',
      },
      summary: {
        zh: 'TBD',
        en: 'TBD',
      },
      creditsOneLiner: [],
      metrics: [],
    },
    {
      id: 'boss',
      code: 'BOSS',
      actZh: '终幕',
      actEn: 'FINALE',
      years: 'TBD',
      pillarId: 'TBD',
      accent: '#dfb468',
      landmark: {
        zh: 'TBD',
        en: 'TBD',
      },
      title: {
        zh: 'TBD',
        en: 'TBD',
      },
      role: {
        zh: 'TBD',
        en: 'TBD',
      },
      summary: {
        zh: 'TBD',
        en: 'TBD',
      },
      creditsOneLiner: [],
      metrics: [],
    },
  ] satisfies JourneyStage[],

  pillars: [
    {
      id: 'SDE',
      stripeColor: '#2ebfa5',
      title: { zh: '软件开发工程师', en: 'Software Development Engineer' },
      subtitle: { zh: 'Java 后端', en: 'Java · Spring · Database' },
      stats: [
        { zh: 'Java', en: 'Java', value: 96 },
        { zh: 'Spring 全家桶', en: 'Spring Family', value: 90 },
        { zh: 'Hadoop', en: 'Hadoop', value: 80},
        { zh: '数据库', en: 'Database', value: 85 },
        { zh: '数据结构', en: 'Data Struct', value: 95 },
        { zh: '分布式', en: 'distributed', value: 80},
      ],
    },
    {
      id: 'Embedded',
      stripeColor: '#dfb468',
      title: { zh: '嵌入式工程师', en: 'Embedded Engineer' },
      subtitle: { zh: '嵌入式', en: 'C · RTOS · Linux' },
      stats: [
        { zh: 'C', en: 'C', value: 85 },
        { zh: 'RTOS', en: 'RTOS', value: 90 },
        { zh: 'Linux', en: 'Linux', value: 93 },
        { zh: 'RAS', en: 'RAS', value: 91 },
        { zh: '硬件特性', en: 'Hardware', value: 75 },
        { zh: '仿真平台', en: 'Emulation', value: 70 },
      ],
    },
  ] satisfies JourneyPillar[],

  finaleHighlights: [
    { value: '24 期', enValue: '24×', zhLabel: '系统底层研读', enLabel: 'Systems Seminars', accent: '#b892ff' },
    { value: '2,400+', enValue: '2,400+', zhLabel: '开源 ★ Stars', enLabel: 'GitHub ★ Stars', accent: '#f2a65a' },
    { value: '10,000+', enValue: '10k+', zhLabel: '混沌故障仿真', enLabel: 'Chaos Simulations', accent: '#c79dff' },
    { value: '2.3×', enValue: '2.3×', zhLabel: '存储写入吞吐', enLabel: 'WAL Throughput', accent: '#d94638' },
    { value: '-41%', enValue: '-41%', zhLabel: 'P99 尾延迟', enLabel: 'P99 Tail Latency', accent: '#2ebfa5' },
  ] satisfies FinaleHighlight[],
};
