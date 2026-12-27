---
title: "Why I Built a Minimalist Bilingual Blog From Scratch (Standalone Post)"
date: 2026-12-14
summary: "An example of a standalone essay without a column: returning to local folders, Markdown, and frictionless git push publishing."
tags: ["Essay", "Minimalism", "Workflow"]
linkedProject: "kinetic-blog"
---

## 1. Just Local Folders, Markdown, and `git push`

Heavy CMS dashboards and external image-hosting chores kill writing momentum. With this architecture, starting a new article takes one command:

```bash
npm run new -- my-new-essay
```

Drop any screenshots or SVG diagrams directly into `src/content/blog/my-new-essay/` and reference `./pic.png`—both Chinese and English versions share the asset automatically.

## 2. Optional Columns & Optional Translation

- **Standalone Essays**: Omit `column` (just like this post), and all series chrome disappears cleanly.
- **Curated Columns**: Add `column: "series-slug"` and `columnOrder: 1` whenever a topic grows into a multi-part series.
- **Single-Language Friendly**: Only have time for `zh.md` today? Delete `en.md` and publish right away—the reader degrades gracefully without errors.
