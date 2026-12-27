---
title: "60fps Micro-Interactions & View Transitions on Static Sites"
date: 2026-12-10
summary: "Building duplicated-layer clip-path toggles, 3D Z-axis cards, and shared-element View Transitions with zero runtime bloat."
tags: ["Astro", "Motion", "CSS"]
column: "web-craft"
columnOrder: 1
linkedProject: "kinetic-blog"
---

## 1. Stay Strictly on the GPU Compositor

Layout-triggering properties (`width`, `height`, `top`, `left`) drop frames whenever the main thread parses scripts or decodes images. Every motion primitive on this site—from the top `scaleX()` progress laser to `clip-path` capsule switches—runs off the main thread.

## 2. Duplicated-Layer `clip-path` Language Toggle

Animating text color and background pill separately often creates awkward mid-transition contrast. Duplicating the active pill layer and animating `clip-path: inset(...)` reveals the inverted text and warm-orange capsule along the exact same pixel boundary:

```css
.clip-switch-overlay {
  transition: clip-path 240ms cubic-bezier(0.23, 1, 0.32, 1);
  clip-path: inset(0 50% 0 0 round 9999px);
}
html[data-lang="en"] .clip-switch-overlay {
  clip-path: inset(0 0 0 50% round 9999px);
}
```
