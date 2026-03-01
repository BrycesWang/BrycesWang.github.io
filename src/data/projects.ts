export type Project = {
  title: string;
  slug: string;
  thumbnail: string;
  description: string;
  tags: string[];
  href?: string;
  highlight?: boolean;
};

// 先使用占位数据，后续你可以按真实项目替换
export const projects: Project[] = [
  {
    title: 'AI 边缘计算监控平台',
    slug: 'edge-ai-monitor',
    thumbnail:
      'https://images.pexels.com/photos/546819/pexels-photo-546819.jpeg?auto=compress&cs=tinysrgb&w=1200',
    description: '基于嵌入式 Linux 与自研推理引擎的边缘 AI 监控平台。',
    tags: ['C++', 'Linux', 'AI 推理'],
    href: 'https://github.com/yourname/edge-ai-monitor',
    highlight: true,
  },
  {
    title: '嵌入式 SoC 调试工具链',
    slug: 'soc-debug-toolchain',
    thumbnail:
      'https://images.pexels.com/photos/163125/board-electronics-computer-data-processing-163125.jpeg?auto=compress&cs=tinysrgb&w=1200',
    description: '为 AI 芯片定制的调试与 profiling 工具链。',
    tags: ['嵌入式', '调试工具', 'SoC'],
    href: 'https://github.com/yourname/soc-debug-toolchain',
    highlight: true,
  },
  {
    title: 'Linux 内核模块实验集',
    slug: 'linux-kernel-lab',
    thumbnail:
      'https://images.pexels.com/photos/160107/pexels-photo-160107.jpeg?auto=compress&cs=tinysrgb&w=1200',
    description: '针对驱动 / 调度 / 内存管理的 Linux 内核模块实验仓库。',
    tags: ['Linux Kernel', 'Driver', 'C'],
    href: 'https://github.com/yourname/linux-kernel-lab',
    highlight: true,
  },
  {
    title: '个人知识库与笔记系统',
    slug: 'personal-knowledge-base',
    thumbnail:
      'https://images.pexels.com/photos/1181671/pexels-photo-1181671.jpeg?auto=compress&cs=tinysrgb&w=1200',
    description: '围绕开发、读书与随想构建的 Markdown 知识库。',
    tags: ['Markdown', '知识管理'],
  },
  {
    title: '终端风格的个人主页 v1',
    slug: 'terminal-style-homepage',
    thumbnail:
      'https://images.pexels.com/photos/5380664/pexels-photo-5380664.jpeg?auto=compress&cs=tinysrgb&w=1200',
    description: '以命令行交互为核心的极客风个人主页。',
    tags: ['前端', '极客风'],
  },
  {
    title: '嵌入式开发实验板项目集',
    slug: 'embedded-lab-board',
    thumbnail:
      'https://images.pexels.com/photos/1438081/pexels-photo-1438081.jpeg?auto=compress&cs=tinysrgb&w=1200',
    description: '涵盖 RTOS、驱动与通信协议的实验项目集合。',
    tags: ['RTOS', '嵌入式'],
  },
];