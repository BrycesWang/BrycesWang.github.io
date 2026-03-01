export const profile = {
  name: '绘梨衣',
  // Astro 中 public 目录会映射到站点根路径，所以这里不需要写 /public
  // 请确保文件名与这里一致（如 /img/avatar.jpg 或 /img/adatar.jpg）
  avatar: 'public/img/adatar.jpg',
  roles: ['AI 芯片软件开发', '嵌入式开发', 'Linux 系统开发'],
  location: '上海 · 中国',
  bio: 'Patience is the key in the life.',
  socialLinks: [
    { name: 'GitHub', href: 'https://github.com/BrycesWang' },
    // 想加其他的（B站、知乎等）直接往里加
  ],
};