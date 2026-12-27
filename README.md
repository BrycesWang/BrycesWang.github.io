# MyBlog · 个人主页与中英双语专栏博客

从 0 构建的纯静态个人主页与双语技术博客（基于 **Astro 5 + Tailwind CSS v4**），可直接部署于 `https://<username>.github.io`。

## ✨ 核心特性

1. **炫酷交互个人主页**：多层 Z 轴 3D 视差名片、双反向彗星星轨、交互式闯关履历地图（`W1-1 → NOW` + RPG 能力条）、交互式项目陈列终端（CRT 微扫描线 + 关联博客穿梭）、金属横杆悬挂 180° 3D 翻转工牌墙、底部灵动岛与 `⌘K` 全站任意门。
2. **全站 & 文章内 0ms 中/英文切换**：基于 `clip-path` 双层无缝变色胶囊切换器，支持 `?lang=en` 分享链接与本地记忆；若某篇文章仅写了单语（只有 `zh.md`），会自动优雅降级，无强制翻译负担。
3. **可选系列专栏（Columns）**：文章 Frontmatter 填写 `column` 即自动聚合成有序系列专栏页（带 3D 档案袋扇形叠卡预览与文章内上下章导航）；不填即为干净的独立文章。
4. **同文件夹就近插图**：每篇文章一个独立文件夹，图片直接放同级目录写 `![说明](./demo.png)`，中英文共用同一份图片，自动优化并支持点击灯箱放大。
5. **`git push` 自动发布**：内置 `.github/workflows/deploy.yml` 官方 GitHub Pages 自动构建流水线。

---

## 🚀 日常写作与维护指南（3 步上手）

### 1. 本地预览与打包

```bash
npm run dev     # 启动本地热更新预览 (http://localhost:4321)
npm run build   # 生产环境静态构建校验 (输出至 dist/)
```

### 2. 修改你的个人主页（履历 / 经历 / 项目 / 技能工牌）

只需编辑 **`src/data/profile.ts`** 一个文件，按中文/英文双语字段替换为你自己的姓名、工作/教育阶段、开源项目及社交链接即可；站点的根域名可在 `astro.config.mjs` 的 `site` 字段更新为 `https://<你的用户名>.github.io`。

### 3. 写新博客 & 插图 & 设置专栏

```bash
# 方式 A：新建一篇【无专栏的独立文章】
npm run new -- my-idea

# 方式 B：新建一篇【归属于指定专栏的连载文章】
npm run new -- raft-part-3 --column distributed-notes --order 3
```

- 命令会自动生成 `src/content/blog/<slug>/zh.md` 与 `en.md`。
- **插图**：把图片（如 `arch.png`）直接拖进 `src/content/blog/<slug>/` 文件夹，在 Markdown 里写 `![架构图](./arch.png)` 即可！
- **专栏信息（可选）**：如需自定义新专栏的中英文标题与简介，可在 `src/content/columns/<column-slug>.json` 中新建一个 JSON 文件（参考 `distributed-notes.json`）；即使不建 JSON，系统也会自动按 `column` 字段兜底聚合生成专栏页。

### 4. 发布到 GitHub Pages（`<username>.github.io`）

1. 在 GitHub 上创建名为 `<username>.github.io` 的公开仓库；
2. 进入仓库 **Settings → Pages → Build and deployment**，将 **Source** 选择为 **`GitHub Actions`**；
3. 本地推送代码即自动构建上线：

```bash
git init
git add .
git commit -m "feat: initial personal homepage and bilingual blog"
git branch -M main
git remote add origin https://github.com/<username>/<username>.github.io.git
git push -u origin main
```

以后每次写完新 Markdown 或贴完图片，只需 `git add . && git commit -m "post: xxx" && git push`，约 40 秒自动发布全球生效！
