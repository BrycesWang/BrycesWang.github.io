export interface Bilingual {
  zh: string;
  en: string;
}

export interface CareerStage {
  code: string;
  period: string;
  shortLabel: Bilingual;
  roleTitle: Bilingual;
  organization: Bilingual;
  summary: Bilingual;
  highlights: { zh: string[]; en: string[] };
  stats: Array<{ label: string; value: number }>;
}

export interface ProjectSpec {
  id: string;
  code: string;
  rank: string;
  name: string;
  stars: string;
  repoUrl: string;
  demoUrl?: string;
  stack: string[];
  linkedPostSlug?: string;
  linkedColumnSlug?: string;
  tagline: Bilingual;
  description: Bilingual;
  metrics: Array<{ label: string; value: string }>;
}

export interface LanyardSkill {
  name: string;
  rank: string;
  serial: string;
  strapClass: string;
  headerClass: string;
  detail: Bilingual;
}

export interface MarqueeCard {
  badge: string;
  title: Bilingual;
  subtitle: Bilingual;
  href: string;
  gradient: string;
}

export const profile = {
  brand: 'Alex.dev',
  initials: 'AC',
  levelTag: 'LV.99',
  name: {
    zh: '陈默',
    en: 'Alex Chen',
  },
  subName: {
    zh: 'Alex Chen',
    en: 'Systems & Web Builder',
  },
  statusBadge: {
    zh: '中国 · 系统架构研发 / 开源创作者',
    en: 'China · Systems Architect & Open-Source Builder',
  },
  bioLead: {
    zh: '专注于分布式存储、云原生基础设施与有温度的前端交互工程。喜欢把硬核底层原理拆解为',
    en: 'Focused on distributed storage, cloud-native systems, and tactile web engineering — distilling complex internals into',
  },
  bioHighlight: {
    zh: '直觉清晰的双语图解专栏',
    en: 'illustrated bilingual technical columns',
  },
  bioTail: {
    zh: '，构建干净且富有生命力的数字作品。',
    en: ' and timeless software tools.',
  },
  socials: {
    github: 'https://github.com/',
    email: 'mailto:hello@example.com',
  },
  orbitBadges: {
    outer: [
      { label: 'Rust', dotClass: 'bg-orange-500', href: '/columns/distributed-notes/' },
      { label: 'Astro', dotClass: 'bg-emerald-400', dark: true, href: '/columns/web-craft/' },
      { label: 'Go', dotClass: 'bg-amber-400', href: '/#project-workbench' },
    ],
    inner: [
      { label: 'Raft', bgClass: 'bg-emerald-500 text-slate-950', href: '/blog/raft-consensus-1/' },
      { label: 'eBPF', bgClass: 'bg-orange-500 text-white', href: '/#project-workbench' },
    ],
  },
  marquee: [
    {
      badge: 'SERIES · 专栏连载',
      title: {
        zh: '《分布式共识算法图解》系列连载中',
        en: 'Illustrated Distributed Consensus Series Live',
      },
      subtitle: {
        zh: '从逻辑时钟到日志复制，点击进入完整有序专栏',
        en: 'From logical terms to log replication — explore the full series',
      },
      href: '/columns/distributed-notes/',
      gradient: 'from-orange-600 to-amber-700',
    },
    {
      badge: 'PROJECT ⇄ BLOG',
      title: {
        zh: 'MiniRaft-RS 开源状态机引擎 · 1.4k+ Stars',
        en: 'MiniRaft-RS Consensus Engine · 1.4k+ Stars',
      },
      subtitle: {
        zh: '主页项目终端与架构深度长文双向丝滑穿梭',
        en: 'Connected directly with our deep-dive architecture essays',
      },
      href: '/blog/raft-consensus-1/',
      gradient: 'from-slate-800 to-slate-950',
    },
    {
      badge: 'BILINGUAL · 双语切换',
      title: {
        zh: '文章内一键 0ms 切换「中文版本 / English」',
        en: 'Instant 0ms In-Article Chinese / English Toggle',
      },
      subtitle: {
        zh: '同文件夹就近放图，git push 自动构建部署上线',
        en: 'Co-located Markdown images & automated GitHub Pages CI/CD',
      },
      href: '/blog/why-minimal-kinetic-blog/',
      gradient: 'from-emerald-800 to-teal-950',
    },
  ] as MarqueeCard[],

  careerStages: [
    {
      code: 'W1-1',
      period: '2018 — 2021',
      shortLabel: { zh: '高校与分布式科研', en: 'CS Master & Research' },
      roleTitle: { zh: '计算机科学与技术 硕士', en: 'M.S. in Computer Science' },
      organization: { zh: '分布式容错存储实验室', en: 'Distributed Storage & Systems Lab' },
      summary: {
        zh: '深入研究状态机复制（SMR）、确定性仿真测试（DST）与低延迟网络协议栈。',
        en: 'Researched State Machine Replication, Deterministic Simulation Testing, and low-latency RPC stacks.',
      },
      highlights: {
        zh: ['实现支持混沌故障注入的教学级 Paxos/Raft 框架', '发表分布式存储方向学术论文并获校级优秀毕设'],
        en: ['Built fault-injecting Paxos/Raft simulation harness', 'Published systems research on storage tail-latency'],
      },
      stats: [
        { label: 'DISTRIBUTED SYSTEMS', value: 84 },
        { label: 'SYSTEMS & CLOUD', value: 80 },
        { label: 'DESIGN & WRITING', value: 76 },
      ],
    },
    {
      code: 'W1-2',
      period: '2021 — 2023',
      shortLabel: { zh: '云原生核心研发', en: 'Cloud-Native Infra' },
      roleTitle: { zh: '后端基础设施工程师', en: 'Infrastructure Software Engineer' },
      organization: { zh: 'ByteScale 云原生团队', en: 'ByteScale Cloud Platform' },
      summary: {
        zh: '负责高并发微服务网关与基于 Linux eBPF 的零侵入全链路性能观测平台研发。',
        en: 'Engineered high-concurrency API gateways and zero-instrumentation Linux eBPF tracing pipelines.',
      },
      highlights: {
        zh: ['基于 eBPF Socket 探针将线上毛刺排障耗时从小时级缩至分钟级', '支撑日均百亿级网关请求转发'],
        en: ['Cut tail-latency root-cause diagnosis from hours to minutes via eBPF', 'Scaled gateway cluster to 10B+ daily requests'],
      },
      stats: [
        { label: 'DISTRIBUTED SYSTEMS', value: 89 },
        { label: 'SYSTEMS & CLOUD', value: 91 },
        { label: 'DESIGN & WRITING', value: 84 },
      ],
    },
    {
      code: 'W2-1',
      period: '2023 — 2025',
      shortLabel: { zh: '百万QPS共识存储', en: '1M+ QPS Storage' },
      roleTitle: { zh: '高级系统研发工程师', en: 'Senior Systems Engineer' },
      organization: { zh: 'CloudInfra 核心存储组', en: 'CloudInfra Storage Core' },
      summary: {
        zh: '主导分布式元数据存储引擎与 Multi-Raft 共识层演进，攻克无锁 ReadIndex 与秒级快照恢复。',
        en: 'Led Multi-Raft metadata storage architecture featuring lock-free ReadIndex leases and fast snapshots.',
      },
      highlights: {
        zh: ['通过 Batch Pipeline 与异步刷盘优化将 P99 写延迟降低 42%', '维护核心开源客户端组件'],
        en: ['Reduced P99 commit latency by 42% via batch pipelining', 'Maintained core open-source cluster SDKs'],
      },
      stats: [
        { label: 'DISTRIBUTED SYSTEMS', value: 95 },
        { label: 'SYSTEMS & CLOUD', value: 94 },
        { label: 'DESIGN & WRITING', value: 90 },
      ],
    },
    {
      code: 'NOW',
      period: '2026 · ACTIVE',
      shortLabel: { zh: '开源创作者与双语专栏', en: 'Open Source & Columns' },
      roleTitle: { zh: '系统架构师 · 开源作者 & 双语专栏创作者', en: 'Systems Architect & Bilingual Essayist' },
      organization: { zh: '独立开源 & 技术写作', en: 'Independent Builder & Writer' },
      summary: {
        zh: '持续打磨 MiniRaft-RS、TraceLens 等开源工具，并在本博客连载中英双语图解技术专栏。',
        en: 'Crafting open-source systems tools and authoring illustrated bilingual engineering series on this site.',
      },
      highlights: {
        zh: ['开源项目累计收获 2,400+ GitHub Stars', '坚持“一文一文件夹 + 图解直觉”的双语长文创作'],
        en: ['2,400+ GitHub Stars across open-source repositories', 'Authoring visual bilingual columns on consensus & web craft'],
      },
      stats: [
        { label: 'DISTRIBUTED SYSTEMS', value: 97 },
        { label: 'FULL-STACK & MOTION', value: 92 },
        { label: 'BILINGUAL WRITING', value: 96 },
      ],
    },
  ] as CareerStage[],

  projects: [
    {
      id: 'miniraft',
      code: 'CASE 01',
      rank: 'RANK S',
      name: 'MiniRaft-RS',
      stars: '★ 1.4k',
      repoUrl: 'https://github.com/',
      stack: ['Rust', 'Tokio', 'Consensus', 'DST'],
      linkedPostSlug: 'raft-consensus-1',
      linkedColumnSlug: 'distributed-notes',
      tagline: {
        zh: '附带时间旅行状态回放的零依赖 Raft 共识引擎',
        en: 'Zero-dependency Rust Raft engine with deterministic time-travel replay',
      },
      description: {
        zh: '内置确定性网络分区、丢包与时钟漂移混沌模拟器。其核心选举与日志复制安全边界均在本站《分布式共识算法图解》专栏中有逐行图解剖析。',
        en: 'Includes a deterministic network-partition & packet-loss simulator. Paired directly with our Illustrated Distributed Consensus column.',
      },
      metrics: [
        { label: 'P99 Commit', value: '1.8 ms' },
        { label: 'Chaos Runs', value: '10,000+' },
        { label: 'Runtime Deps', value: 'Zero' },
      ],
    },
    {
      id: 'tracelens',
      code: 'CASE 02',
      rank: 'RANK A+',
      name: 'TraceLens eBPF',
      stars: '★ 680',
      repoUrl: 'https://github.com/',
      stack: ['Go', 'Linux eBPF', 'Observability'],
      linkedPostSlug: 'raft-consensus-2',
      linkedColumnSlug: 'distributed-notes',
      tagline: {
        zh: '零代码侵入的内核态微服务长尾延迟诊断工具',
        en: 'Zero-instrumentation Linux eBPF tail-latency profiler',
      },
      description: {
        zh: '直接挂载内核调度与 Socket 探针，自动识别锁竞争、GC 停顿与磁盘 fsync 抖动，实时输出交互式火焰图。',
        en: 'Attaches kernel scheduler and socket probes to pinpoint lock contention, GC pauses, and fsync stalls.',
      },
      metrics: [
        { label: 'CPU Overhead', value: '< 0.7%' },
        { label: 'Kernel Req', value: '5.15+' },
        { label: 'Setup Time', value: '8 sec' },
      ],
    },
    {
      id: 'kinetic-blog',
      code: 'CASE 03',
      rank: 'RANK S',
      name: 'Kinetic BentoBlog',
      stars: '★ 360',
      repoUrl: 'https://github.com/',
      stack: ['Astro 5', 'Tailwind v4', 'View Transitions'],
      linkedPostSlug: 'why-minimal-kinetic-blog',
      linkedColumnSlug: 'web-craft',
      tagline: {
        zh: '你正在浏览的双语专栏与交互机关个人主页',
        en: 'This bilingual kinetic portfolio & Markdown column blog',
      },
      description: {
        zh: '从 0 设计，100% 纯静态输出。兼具纸张般清爽的长文阅读体验、0ms 双语无缝切换、同目录粘贴插图与 60fps 硬件加速交互动效。',
        en: 'Designed from scratch with 100% static output, 0ms clip-path bilingual toggle, co-located Markdown images, and 60fps tactile mechanics.',
      },
      metrics: [
        { label: 'Lang Toggle', value: '0 ms' },
        { label: 'Motion FPS', value: '60 fps' },
        { label: 'Deploy Flow', value: 'git push' },
      ],
    },
  ] as ProjectSpec[],

  lanyardSkills: [
    {
      name: 'Rust Systems',
      rank: 'VIP · CORE',
      serial: 'RS-2026',
      strapClass: 'bg-orange-500',
      headerClass: 'bg-orange-500',
      detail: {
        zh: '3 年生产级异步网络运行时、LSM/WAL 存储引擎与零拷贝内存安全调优经验。',
        en: '3+ yrs production async runtimes, WAL/LSM storage engines, and zero-copy networking.',
      },
    },
    {
      name: 'Raft & Paxos',
      rank: 'VIP · CORE',
      serial: 'CS-9981',
      strapClass: 'bg-emerald-500',
      headerClass: 'bg-emerald-500',
      detail: {
        zh: '深入掌握选主安全性、日志复制提交边界、快照压缩、ReadIndex 与动态成员变更。',
        en: 'Deep practice in election safety, log replication, snapshot compaction, and ReadIndex.',
      },
    },
    {
      name: 'Go & eBPF',
      rank: 'VIP · INFRA',
      serial: 'GO-7742',
      strapClass: 'bg-slate-700',
      headerClass: 'bg-slate-700',
      detail: {
        zh: '构建高并发云原生网关、Kubernetes 控制器与内核态低开销可观测性工具链。',
        en: 'High-concurrency gateways, Kubernetes Operators, and low-overhead eBPF observability.',
      },
    },
    {
      name: 'Astro & Motion',
      rank: 'VIP · WEB',
      serial: 'UI-60HZ',
      strapClass: 'bg-orange-500',
      headerClass: 'bg-orange-500',
      detail: {
        zh: '零运行时负担静态内容架构、跨页面 View Transitions 与 60fps GPU 合成层微交互。',
        en: 'Zero-runtime static web architecture, View Transitions morphing, and 60fps GPU motion.',
      },
    },
  ] as LanyardSkill[],
};
