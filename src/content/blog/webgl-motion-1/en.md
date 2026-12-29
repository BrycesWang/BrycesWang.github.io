---
title: "Why Good Motion Feels Mechanical: Spring Damping & 60fps Compositor Boundaries"
date: 2026-04-11
summary: "From tactile mechanical switch feedback to browser compositor threads, plus the GLSL curl-noise shader core driving 98,304 particles at a locked 60fps."
tags: ["WebGL2", "GLSL", "Spring Physics", "60fps"]
column: "webgl-motion"
columnOrder: 1
linkedProject: "crystal-particle"
badge:
  zh: "专栏 · 动效工程 #01"
  en: "Column · Motion #01"
plate: "assets/journal/motion.webp"
---

Press a well-tuned mechanical keyswitch or turn a damped manual focus ring, and your brain judges it as trustworthy within 50 milliseconds. Web interfaces obey the same physics: motion feels cheap not because it lacks spectacle, but because it starts sluggishly, drifts aimlessly, or drops frames on the main thread.

## 1. Three Tactile Engineering Rules

- **Never open UI with ease-in**: starting slowly feels like lag. Entering and responding elements belong on decisive `ease-out` curves like `cubic-bezier(0.22, 1, 0.36, 1)`.
- **Animate only transform and opacity**: keep layout and paint untouched so the GPU compositor holds 60fps under load.
- **Confirm every press**: even a gentle `scale(0.98)` or subtle elevation shift makes digital surfaces feel physically responsive.

## 2. Pushing 98,304 Particles Off the Main Thread (GLSL)

In `Crystal-Particle 98K`, updating nearly a hundred thousand coordinates in JavaScript destroys frame pacing immediately. Moving advection and rim shading into a WebGL2 vertex shader with instanced attributes keeps CPU overhead near zero:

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

> True motion restraint means full craft on the showcase stage, and complete stillness on the reading desk.
