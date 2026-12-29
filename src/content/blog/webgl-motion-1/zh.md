---
title: "为什么好的动效像实体机械：弹簧阻尼与 60fps 合成层边界"
date: 2026-04-11
summary: "从机械按键的回弹阻尼聊到浏览器合成线程，并拆解 Crystal-Particle 98K 里让近十万粒子保持 60fps 的 GLSL 着色器核心。"
tags: ["WebGL2", "GLSL", "Spring Physics", "60fps"]
column: "webgl-motion"
columnOrder: 1
linkedProject: "crystal-particle"
badge:
  zh: "专栏 · 动效工程 #01"
  en: "Column · Motion #01"
plate: "assets/journal/motion.webp"
---

当你按下一个做工精良的实体机械键盘轴体，或者推开一扇阻尼调校精准的相机镜头对焦环，大脑会在 50 毫秒内判断它“有分量、可信赖”。网页里的交互也是如此——绝大多数显得廉价的网页动效，并不是因为“动得不够花哨”，而是因为**响应迟钝、曲线发飘或掉帧卡顿**。

## 一、三条黄金交互工程原则

- **绝不在入口使用 ease-in**：`ease-in` 起步慢，会让用户觉得界面反应慢半拍；进入与反馈永远优先强 `ease-out`（例如 `cubic-bezier(0.22, 1, 0.36, 1)`）。
- **只动画化 transform 与 opacity**：避开触发 Layout/Paint 的属性，把工作交给 GPU 合成线程。
- **按压必有回响**：哪怕只是 `scale(0.98)` 或微妙阴影收敛，都能让界面产生真实的触觉确认感。

## 二、98,304 颗粒子的 GPU 边界（GLSL 片段）

在 `Crystal-Particle 98K` 实验中，如果用 JavaScript 在主线程逐帧更新近十万个粒子坐标，浏览器瞬间就会掉到个位数帧率。解法是把整个速度场与折射高光全部下沉到 WebGL2 Vertex Shader 与 Instanced Buffer 中计算：

```glsl title="glsl · crystal-particle-98k/shaders/field.vert" badge="WebGL2 Curl Advection"
#version 300 es
precision highp float;

in vec3 aOrigin;
in float aPhase;
uniform float uTime;
uniform vec2 uPointer;
out float vRimLight;

vec3 curlOffset(vec3 p, float t) {
  float s = sin(p.y * 1.6 + t * 0.7) + cos(p.z * 1.4 - t * 0.5);
  float c = cos(p.x * 1.5 + t * 0.6) - sin(p.y * 1.3 + t * 0.4);
  return vec3(s * 0.18, c * 0.16, sin(p.x + p.z + t) * 0.14);
}

void main() {
  vec3 pos = aOrigin + curlOffset(aOrigin, uTime + aPhase);
  float pointerPull = exp(-length(pos.xy - uPointer) * 1.8);
  pos.z += pointerPull * 0.42;
  vRimLight = clamp(0.25 + pointerPull * 0.75, 0.0, 1.0);
  gl_Position = vec4(pos, 1.0);
  gl_PointSize = mix(1.6, 4.2, vRimLight);
}
```

> 真正的动效克制在于：舞台上全力以赴，书桌前鸦雀无声。
