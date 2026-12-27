import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
  console.log(`
用法 / Usage:
  npm run new -- <post-slug> [--column <column-slug>] [--order <number>]

示例 / Examples:
  npm run new -- my-first-thought
  npm run new -- raft-snapshot --column distributed-notes --order 3
`);
  process.exit(0);
}

const rawSlug = args[0].trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-');
const colIdx = args.indexOf('--column');
const orderIdx = args.indexOf('--order');
const column = colIdx !== -1 && args[colIdx + 1] ? args[colIdx + 1].trim() : '';
const order = orderIdx !== -1 && args[orderIdx + 1] ? Number(args[orderIdx + 1]) : undefined;

const today = new Date().toISOString().slice(0, 10);
const postDir = path.resolve('src/content/blog', rawSlug);

if (fs.existsSync(postDir)) {
  console.error(`❌ 目录已存在 / Folder already exists: ${postDir}`);
  process.exit(1);
}

fs.mkdirSync(postDir, { recursive: true });

const extraMeta = [
  column ? `column: "${column}"` : '# column: "optional-column-slug"',
  order !== undefined && !Number.isNaN(order) ? `columnOrder: ${order}` : '# columnOrder: 1',
].join('\n');

const zhTemplate = `---
title: "${rawSlug}（中文标题）"
date: ${today}
summary: "在这里写一两句文章核心摘要，会显示在博客卡片与专栏目录中。"
tags: ["Tech", "Notes"]
${extraMeta}
---

## 1. 引言

在这里开始使用 Markdown 写作。

> 💡 **插图提示**：直接将截图或图片（如 \`demo.png\`）拖入当前文件夹 \`src/content/blog/${rawSlug}/\`，然后写 \`![图片说明](./demo.png)\` 即可，中英文文章会自动共用图片并支持点击灯箱放大。

## 2. 核心内容

\`\`\`ts
export function hello(name: string) {
  return \`Hello, \${name}!\`;
}
\`\`\`
`;

const enTemplate = `---
title: "${rawSlug} (English Title)"
date: ${today}
summary: "Write a concise 1-2 sentence summary here for blog cards and column series lists."
tags: ["Tech", "Notes"]
${extraMeta}
---

## 1. Introduction

Start writing in Markdown here. If you temporarily only want a Chinese version, you can delete \`en.md\` — the blog reader will gracefully degrade to single-language mode.

## 2. Core Ideas

\`\`\`ts
export function hello(name: string) {
  return \`Hello, \${name}!\`;
}
\`\`\`
`;

fs.writeFileSync(path.join(postDir, 'zh.md'), zhTemplate, 'utf8');
fs.writeFileSync(path.join(postDir, 'en.md'), enTemplate, 'utf8');

console.log(`✅ 已创建双语文章目录 / Created bilingual post folder:`);
console.log(`   - ${path.join('src/content/blog', rawSlug, 'zh.md')}`);
console.log(`   - ${path.join('src/content/blog', rawSlug, 'en.md')}`);
console.log(`📸 插图只需直接放入该文件夹并用 ./文件名.png 引用！`);
