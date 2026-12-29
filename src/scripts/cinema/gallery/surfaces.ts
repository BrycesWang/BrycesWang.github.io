/**
 * Apple Minimalist Space-Gray & Optical Glass Surface System:
 * - Procedural Studio Softbox IBL via `PMREMGenerator` (dark studio + crisp linear strip reflections + subtle warm desk bounce)
 * - Bead-blasted anodized space-gray aluminum, brushed CNC titanium & diamond-cut 0.5mm chamfer materials
 * - High-transmission optical glass & low-saturation Apple financial asset-class prism glass
 * - Laser micro-etched silicon wafer (L1) & CNC cross-market / dual-FX vernier ruler (L2) textures
 * - Custom GLSL Shaders: Hardware Enclave breathing seal, Additive FX micro-stream particles,
 *   Volumetric NAV Ribbon Fresnel light curtain, and unidirectional outbound sync pulse arcs.
 */

import type {
  ThreeMaterialLike,
  ThreeNamespace,
  ThreeRendererLike,
  ThreeTextureLike,
} from './types';

export interface GallerySurfaces {
  envDay: ThreeTextureLike;
  envNight: ThreeTextureLike;
  env: ThreeTextureLike;
  canvas(
    w: number,
    h: number,
    fn: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
  ): ThreeTextureLike;
  materials: {
    spaceGrayAlu: ThreeMaterialLike;
    spaceGrayDeep: ThreeMaterialLike;
    titaniumBrushed: ThreeMaterialLike;
    diamondChamfer: ThreeMaterialLike;
    obsidianSilicon: ThreeMaterialLike;
    waferTop: ThreeMaterialLike;
    fxRulerBand: ThreeMaterialLike;
    opticalGlassClear: ThreeMaterialLike;
    opticalGlassSmoked: ThreeMaterialLike;
    glassCash: ThreeMaterialLike;
    glassEquity: ThreeMaterialLike;
    glassBond: ThreeMaterialLike;
    glassFixed: ThreeMaterialLike;
    syncNodeGlass: ThreeMaterialLike;
    crystalGlow: ThreeMaterialLike;
    iceFilament: ThreeMaterialLike;
    silverFilament: ThreeMaterialLike;
    hairlineGrid: ThreeMaterialLike;
    orbitDash: ThreeMaterialLike;
    axisDash: ThreeMaterialLike;
    edgeCage: ThreeMaterialLike;
    enclaveSealShader: ThreeMaterialLike;
    navRibbonShader: ThreeMaterialLike;
    fxParticlesShader: ThreeMaterialLike;
    syncPulseShader: ThreeMaterialLike;
  };
  makeContactShadowTex(): ThreeTextureLike;
}

const PI = Math.PI;
const TAU = 2 * PI;
const { sin, cos } = Math;

export function createGallerySurfaces(
  T: ThreeNamespace,
  renderer?: ThreeRendererLike
): GallerySurfaces {
  function canvas(
    w: number,
    h: number,
    fn: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
    isLinear = false
  ): ThreeTextureLike {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (ctx) fn(ctx, w, h);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = isLinear ? T.NoColorSpace : T.SRGBColorSpace;
    return tex;
  }

  /**
   * Apple Hardware Keynote Style Studio Softbox IBL via PMREMGenerator:
   * Deep obsidian studio room with high-contrast elongated strip softboxes so
   * space-gray aluminum chamfers and optical glass facets get silky linear roll-off.
   */
  function makeStudioEnv(night: boolean): ThreeTextureLike {
    if (renderer && typeof T.PMREMGenerator === 'function') {
      const studio = new T.Scene();
      studio.background = new T.Color(night ? 0x070a10 : 0x0d1016);

      const addSoftbox = (
        w: number,
        h: number,
        x: number,
        y: number,
        z: number,
        rx: number,
        ry: number,
        rz: number,
        hex: number
      ) => {
        const mat = new T.MeshBasicMaterial({
          color: hex,
          side: T.DoubleSide,
          toneMapped: false,
        });
        const panel = new T.Mesh(new T.PlaneGeometry(w, h), mat);
        panel.position.set(x, y, z);
        panel.rotation.x = rx;
        panel.rotation.y = ry;
        panel.rotation.z = rz;
        studio.add(panel);
      };

      // 1. Wide overhead Apple key softbox strip (creates silky horizontal specular ribbon across top chamfers)
      addSoftbox(14, 3.2, -1.6, 8.2, 2.2, PI / 2, 0, -0.18, night ? 0xe4f0ff : 0xffffff);
      // 2. Crisp secondary overhead fill bar
      addSoftbox(10, 1.4, 3.4, 7.6, -2.8, PI / 2 + 0.16, 0, 0.24, night ? 0x9fc2e6 : 0xdfe8f5);
      // 3. Tall left vertical studio strip (carves crisp cylindrical reflections along CNC titanium rings)
      addSoftbox(1.9, 10.5, -8.4, 1.4, 3.2, 0, PI / 2 - 0.36, 0, night ? 0xc2daf4 : 0xf2f7ff);
      // 4. Razor right vertical cool-silver rim strip
      addSoftbox(1.5, 9.8, 8.6, 1.8, -2.4, 0, -PI / 2 - 0.28, 0, night ? 0x99c6ec : 0xd6e6f8);
      // 5. Rear hairline edge-separation strip
      addSoftbox(12.5, 1.35, 0, 3.2, -8.8, 0, 0, 0, night ? 0x8cb8e0 : 0xcde0f4);
      // 6. Subtle front-left micro catch-light for glass facets
      addSoftbox(3.2, 1.1, -4.4, 2.8, 7.8, 0, PI - 0.45, 0, night ? 0x7b96b8 : 0xd4dfec);
      // 7. Restrained warm walnut-desk bounce strictly on the lower studio floor
      addSoftbox(18, 18, 0, -6.4, 0, -PI / 2, 0, 0, night ? 0x2f1d11 : 0x4b311e);

      const pmrem = new T.PMREMGenerator(renderer);
      const rt = pmrem.fromScene(studio, 0.032);
      pmrem.dispose();
      return rt.texture;
    }

    // Equirectangular fallback
    const fallbackTex = canvas(512, 256, (c, w, h) => {
      c.fillStyle = night ? '#080b12' : '#0f131a';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffffff';
      c.fillRect(96, 18, 320, 26);
      c.fillStyle = '#cfe2f5';
      c.fillRect(36, 48, 22, 140);
      c.fillRect(442, 54, 18, 132);
      c.fillStyle = night ? '#2c1b10' : '#4a311e';
      c.fillRect(0, 204, w, 52);
    });
    fallbackTex.mapping = T.EquirectangularReflectionMapping;
    return fallbackTex;
  }

  const envDay = makeStudioEnv(false);
  const envNight = makeStudioEnv(true);
  const env = envDay;

  /**
   * Fine isotropic bead-blasted anodized aluminum micro-grain (Apple Space Gray finish).
   */
  const beadBlastedMap = canvas(
    256,
    256,
    (c, w, h) => {
      const d = c.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const hash = ((x * 374761393 + y * 668265263) ^ (x * y * 1274126177)) >>> 0;
          const micro = (hash % 38) - 19;
          const v = Math.max(132, Math.min(224, 178 + micro));
          const i = (x + y * w) * 4;
          d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
          d.data[i + 3] = 255;
        }
      }
      c.putImageData(d, 0, 0);
    },
    true
  );
  beadBlastedMap.wrapS = beadBlastedMap.wrapT = T.RepeatWrapping;
  beadBlastedMap.repeat.set(4, 4);

  /**
   * Ultra-fine CNC linear brushed titanium micro-grain.
   */
  const brushedTitaniumMap = canvas(
    256,
    256,
    (c, w, h) => {
      const d = c.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        const streak = ((y * 53 + ((y * y) % 23)) % 24) - 12;
        for (let x = 0; x < w; x++) {
          const fine = (((x * 17 + y * 11) ^ (x * 7)) & 15) - 7;
          const v = Math.max(124, Math.min(238, 176 + streak + fine * 0.45));
          const i = (x + y * w) * 4;
          d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
          d.data[i + 3] = 255;
        }
      }
      c.putImageData(d, 0, 0);
    },
    true
  );
  brushedTitaniumMap.wrapS = brushedTitaniumMap.wrapT = T.RepeatWrapping;
  brushedTitaniumMap.repeat.set(3, 3);

  /**
   * L1 Local-First Cryptographic Silicon Wafer Laser Micro-Etching Texture (512×512).
   * Represents SQLite daily snapshots + 6-Sheet local ledger + OS Keyring hardware enclave.
   */
  const waferEtchTex = canvas(512, 512, (c, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const bg = c.createRadialGradient(cx, cy, 12, cx, cy, 250);
    bg.addColorStop(0, '#1d222c');
    bg.addColorStop(0.55, '#151922');
    bg.addColorStop(1, '#0f1218');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // Concentric SQLite snapshot tracks
    for (const r of [234, 212, 186, 152, 118, 84]) {
      c.strokeStyle = r === 234 || r === 152 ? 'rgba(196,214,234,0.34)' : 'rgba(138,162,190,0.16)';
      c.lineWidth = r === 234 ? 1.8 : 1;
      c.beginPath();
      c.arc(cx, cy, r, 0, TAU);
      c.stroke();
    }

    // 6-Sheet Ledger radial precision sector dividers
    for (let s = 0; s < 6; s++) {
      const a = (s * TAU) / 6 - PI / 2;
      c.strokeStyle = 'rgba(192,212,235,0.22)';
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(cx + cos(a) * 86, cy + sin(a) * 86);
      c.lineTo(cx + cos(a) * 232, cy + sin(a) * 232);
      c.stroke();
    }

    // Fine 72-tick vernier cryptographic ring
    for (let i = 0; i < 72; i++) {
      const a = (i * TAU) / 72;
      const major = i % 6 === 0;
      const r0 = major ? 214 : 222;
      c.strokeStyle = major ? 'rgba(216,232,248,0.52)' : 'rgba(154,174,198,0.22)';
      c.lineWidth = major ? 1.6 : 0.9;
      c.beginPath();
      c.moveTo(cx + cos(a) * r0, cy + sin(a) * r0);
      c.lineTo(cx + cos(a) * 232, cy + sin(a) * 232);
      c.stroke();
    }

    // Etched silicon die blocks along inner track
    for (let k = 0; k < 24; k++) {
      const a = (k * TAU) / 24 + 0.06;
      c.save();
      c.translate(cx + cos(a) * 168, cy + sin(a) * 168);
      c.rotate(a + PI / 2);
      c.fillStyle = k % 4 === 0 ? 'rgba(142,202,230,0.24)' : 'rgba(180,196,216,0.11)';
      c.fillRect(-10, -5, 20, 10);
      c.restore();
    }

    c.fillStyle = 'rgba(210,226,242,0.58)';
    c.font = '600 13px Consolas, monospace';
    c.textAlign = 'center';
    c.fillText('LOCAL ENCLAVE · SQLITE', cx, cy - 126);
    c.fillText('6-SHEET LEDGER · KEYRING', cx, cy + 136);
  });

  /**
   * L2 CNC Laser-Etched Precision Ruler Texture (1024×128) for Cross-Market & Dual-FX Rings.
   */
  const fxRulerTex = canvas(1024, 128, (c, w, h) => {
    const bg = c.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#2c313b');
    bg.addColorStop(0.5, '#22262f');
    bg.addColorStop(1, '#1b1f27');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // Top & bottom diamond chamfer hairlines
    c.fillStyle = 'rgba(220,232,245,0.45)';
    c.fillRect(0, 2, w, 2);
    c.fillRect(0, h - 4, w, 2);

    // 144 graduated CNC laser ticks
    for (let i = 0; i < 144; i++) {
      const x = (i / 144) * w;
      const major = i % 12 === 0;
      const mid = i % 4 === 0;
      const len = major ? 30 : mid ? 19 : 11;
      c.fillStyle = major
        ? 'rgba(224,238,252,0.72)'
        : mid
          ? 'rgba(164,186,208,0.42)'
          : 'rgba(140,158,178,0.24)';
      c.fillRect(x, 8, major ? 1.8 : 1, len);
      c.fillRect(x, h - 8 - len * 0.65, major ? 1.5 : 0.9, len * 0.65);
    }

    // Crisp laser-etched cross-market & FX notation repeated cleanly around the band
    const labels = [
      'A-SHARE · SSE / SZSE',
      'CNY ⇄ USD · TWR',
      'HKEX · HKD',
      'DIETZ · FX ENGINE',
      'US · NYSE / NASDAQ',
      'LOCAL-FIRST · ZERO-CLOUD',
    ];
    c.fillStyle = 'rgba(218,232,248,0.74)';
    c.font = '600 17px Consolas, monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    labels.forEach((txt, i) => {
      const x = ((i + 0.5) / labels.length) * w;
      c.fillText(txt, x, h * 0.54);
    });
  });
  fxRulerTex.wrapS = T.RepeatWrapping;
  fxRulerTex.wrapT = T.RepeatWrapping;

  // ------------------------------------------------------------------------
  // APPLE SPACE-GRAY ANODIZED ALUMINUM & TITANIUM PBR MATERIALS
  // ------------------------------------------------------------------------
  const spaceGrayAlu = new T.MeshPhysicalMaterial({
    color: 0x262a32,
    metalness: 0.9,
    roughness: 0.31,
    roughnessMap: beadBlastedMap,
    bumpMap: beadBlastedMap,
    bumpScale: 0.0012,
    clearcoat: 0.14,
    clearcoatRoughness: 0.32,
    envMapIntensity: 1.55,
  });

  const spaceGrayDeep = new T.MeshPhysicalMaterial({
    color: 0x1a1d24,
    metalness: 0.88,
    roughness: 0.35,
    roughnessMap: beadBlastedMap,
    bumpMap: beadBlastedMap,
    bumpScale: 0.001,
    clearcoat: 0.1,
    clearcoatRoughness: 0.36,
    envMapIntensity: 1.35,
  });

  const titaniumBrushed = new T.MeshPhysicalMaterial({
    color: 0x3b414e,
    metalness: 0.93,
    roughness: 0.24,
    roughnessMap: brushedTitaniumMap,
    bumpMap: brushedTitaniumMap,
    bumpScale: 0.0014,
    clearcoat: 0.18,
    clearcoatRoughness: 0.24,
    envMapIntensity: 1.75,
  });

  // 0.5mm Diamond-Cut Titanium Chamfer Highlight
  const diamondChamfer = new T.MeshPhysicalMaterial({
    color: 0xd0dae6,
    metalness: 0.96,
    roughness: 0.14,
    clearcoat: 0.4,
    clearcoatRoughness: 0.1,
    envMapIntensity: 2.2,
  });

  const obsidianSilicon = new T.MeshPhysicalMaterial({
    color: 0x141820,
    metalness: 0.78,
    roughness: 0.16,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.8,
  });

  const waferTop = new T.MeshPhysicalMaterial({
    map: waferEtchTex,
    metalness: 0.72,
    roughness: 0.24,
    roughnessMap: beadBlastedMap,
    clearcoat: 0.65,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.65,
  });

  const fxRulerBand = new T.MeshPhysicalMaterial({
    map: fxRulerTex,
    metalness: 0.86,
    roughness: 0.26,
    roughnessMap: brushedTitaniumMap,
    clearcoat: 0.28,
    clearcoatRoughness: 0.2,
    envMapIntensity: 1.65,
    side: T.DoubleSide,
  });

  // ------------------------------------------------------------------------
  // APPLE HIGH-TRANSMISSION CRYSTAL OPTICAL & FINANCIAL ALLOCATION GLASS
  // Engineered for alpha-transparent WebGL canvas over studio photography:
  // true physical clearcoat + studio softbox IBL speculars + crystal transparency
  // without opaque-buffer transmission occlusion across 360° rotation.
  // ------------------------------------------------------------------------
  const opticalGlassClear = new T.MeshPhysicalMaterial({
    color: 0xdcebf8,
    emissive: new T.Color(0x526e8a),
    emissiveIntensity: 0.1,
    metalness: 0.12,
    roughness: 0.05,
    ior: 1.5,
    reflectivity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    envMapIntensity: 2.5,
  });

  const opticalGlassSmoked = new T.MeshPhysicalMaterial({
    color: 0x6f849c,
    emissive: new T.Color(0x28384a),
    emissiveIntensity: 0.12,
    metalness: 0.18,
    roughness: 0.07,
    ior: 1.51,
    reflectivity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    envMapIntensity: 2.35,
  });

  const makeAllocationGlass = (
    colorHex: number,
    emissiveHex: number,
    opacityVal: number
  ) =>
    new T.MeshPhysicalMaterial({
      color: colorHex,
      emissive: new T.Color(emissiveHex),
      emissiveIntensity: 0.24,
      metalness: 0.14,
      roughness: 0.06,
      ior: 1.5,
      reflectivity: 1.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: opacityVal,
      depthWrite: false,
      envMapIntensity: 2.45,
      side: T.DoubleSide,
    });

  // Apple financial low-saturation palette:
  // Cash: Ice Titanium Silver (#cfd8e3)
  // Equity: Deep Ocean Blue (#4d88c8)
  // Bond: Calm Cyan-Slate (#5ea9b8)
  // Fixed-Term: Muted Champagne Silver (#c8b89a)
  const glassCash = makeAllocationGlass(0xcfd8e3, 0x6d7d90, 0.56);
  const glassEquity = makeAllocationGlass(0x4d88c8, 0x26548a, 0.62);
  const glassBond = makeAllocationGlass(0x5ea9b8, 0x286775, 0.58);
  const glassFixed = makeAllocationGlass(0xc8b89a, 0x6e6049, 0.56);

  const syncNodeGlass = new T.MeshPhysicalMaterial({
    color: 0xd6ecfc,
    emissive: new T.Color(0x5fa8c6),
    emissiveIntensity: 0.34,
    metalness: 0.1,
    roughness: 0.04,
    ior: 1.52,
    reflectivity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
    envMapIntensity: 2.6,
  });

  // Crisp luminous highlights & architectural hairlines
  const crystalGlow = new T.MeshBasicMaterial({ color: 0xe6f4ff, toneMapped: false });
  const iceFilament = new T.MeshBasicMaterial({
    color: 0xbce6f7,
    transparent: true,
    opacity: 0.92,
    toneMapped: false,
  });
  const silverFilament = new T.MeshBasicMaterial({
    color: 0xdce6f2,
    transparent: true,
    opacity: 0.72,
    toneMapped: false,
  });

  const hairlineGrid = new T.LineBasicMaterial({
    color: 0xaec4dc,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });

  const orbitDash = new T.LineDashedMaterial({
    color: 0xaec6de,
    dashSize: 0.095,
    gapSize: 0.075,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
  });

  const axisDash = new T.LineDashedMaterial({
    color: 0xc8daec,
    dashSize: 0.055,
    gapSize: 0.045,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });

  const edgeCage = new T.LineBasicMaterial({
    color: 0xd8e8f8,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });

  // ------------------------------------------------------------------------
  // CUSTOM GLSL SHADERS (OPTICAL & RESTRAINED — ZERO NEON)
  // ------------------------------------------------------------------------

  /**
   * L1 Hardware Enclave Breathing Seal: cool-white / ice-silver micro-glow halo.
   */
  const enclaveSealShader = new T.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new T.Color(0xd8e8f8) },
      uColorB: { value: new T.Color(0x8ecae6) },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      void main() {
        float breath = 0.62 + 0.38 * sin(uTime * 1.45);
        float sweep = 0.72 + 0.28 * sin(vUv.x * 6.2831853 * 2.0 - uTime * 0.9);
        float fresnel = pow(1.0 - abs(dot(normalize(vNormalW), normalize(vViewDir))), 1.5);
        vec3 col = mix(uColorB, uColorA, 0.55 + 0.45 * fresnel);
        float alpha = (0.36 + 0.44 * fresnel) * breath * sweep;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
  });

  /**
   * L3 Volumetric NAV Ribbon Terrain Curtain:
   * Vertical translucent glass-light gradient + Fresnel rim glow + subtle moving timeline sheen.
   */
  const navRibbonShader = new T.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTopColor: { value: new T.Color(0xdff1ff) },
      uMidColor: { value: new T.Color(0x5b9bd5) },
      uBotColor: { value: new T.Color(0x3a647e) },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uBotColor;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      void main() {
        float h = clamp(vUv.y, 0.0, 1.0);
        float fresnel = pow(1.0 - abs(dot(normalize(vNormalW), normalize(vViewDir))), 2.1);

        // Subtle horizontal optical scan gliding cleanly across the NAV timeline
        float scanPos = fract(uTime * 0.14);
        float scan = exp(-pow((vUv.x - scanPos) * 8.5, 2.0)) * 0.34;

        // Top crest luminous glass edge
        float crest = smoothstep(0.86, 1.0, h);
        // Subtle architectural micro-contour lines
        float contours = smoothstep(0.95, 0.99, abs(sin(h * 18.8495))) * 0.12;

        vec3 baseCol = mix(uBotColor, uMidColor, smoothstep(0.0, 0.72, h));
        baseCol = mix(baseCol, uTopColor, crest * 0.85 + fresnel * 0.45 + scan);

        float verticalFade = smoothstep(0.0, 0.16, h) * (0.14 + 0.52 * pow(h, 1.45));
        float alpha = clamp(verticalFade + fresnel * 0.28 * h + crest * 0.32 + scan * h * 0.45 + contours * h, 0.0, 0.84);
        gl_FragColor = vec4(baseCol, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  });

  /**
   * L2 Cross-Market & Dual-FX Optical Particle Micro-Streams (Additive Blending):
   * Particles glide smoothly inward along multi-market arcs into the central core axis.
   */
  const fxParticlesShader = new T.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertexShader: `
      attribute float aPhase;
      attribute float aAngle;
      attribute float aSpeed;
      attribute float aLift;
      attribute float aSize;
      attribute float aTint;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vAlpha;
      varying float vTint;
      void main() {
        float u = fract(aPhase + uTime * aSpeed);
        // Smooth radial convergence from outer multi-market ring (1.16) to core axis (0.18)
        float radius = mix(1.16, 0.18, pow(u, 0.82));
        float theta = aAngle + u * 2.35;
        float y = aLift * (1.0 - u) + sin(u * 3.14159265) * 0.085;
        vec3 pos = vec3(cos(theta) * radius, y, sin(theta) * radius);

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        float fadeIn = smoothstep(0.0, 0.16, u);
        float fadeOut = 1.0 - smoothstep(0.76, 1.0, u);
        vAlpha = fadeIn * fadeOut;
        vTint = aTint;
        gl_PointSize = aSize * uPixelRatio * (18.0 / max(1.0, -mvPosition.z));
      }
    `,
    fragmentShader: `
      varying float vAlpha;
      varying float vTint;
      void main() {
        vec2 c = gl_PointCoord - vec2(0.5);
        float d = length(c);
        if (d > 0.5) discard;
        float core = exp(-d * d * 18.0);
        vec3 colIce = vec3(0.557, 0.792, 0.902);
        vec3 colSilver = vec3(0.847, 0.902, 0.949);
        vec3 col = mix(colIce, colSilver, vTint);
        gl_FragColor = vec4(col, core * vAlpha * 0.82);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });

  /**
   * L4 Unidirectional Outbound Feishu Sync Pulse Arc Shader:
   * Strictly travels outward from core (uv.x = 0) to outer glass octahedron node (uv.x = 1).
   */
  const syncPulseShader = new T.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uBaseColor: { value: new T.Color(0x6e9ab5) },
      uPulseColor: { value: new T.Color(0xdcf4ff) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uBaseColor;
      uniform vec3 uPulseColor;
      varying vec2 vUv;
      void main() {
        // Periodic calm outbound pulse (every ~3.2s) moving strictly 0 -> 1
        float cycle = fract(uTime * 0.31);
        float pulsePos = cycle * 1.35 - 0.12;
        float dist = vUv.x - pulsePos;
        float head = exp(-pow(dist * 11.0, 2.0));
        float tail = smoothstep(-0.34, 0.0, dist) * (1.0 - smoothstep(0.0, 0.06, dist)) * 0.55;
        float pulse = clamp(head + tail, 0.0, 1.0);

        float endFade = smoothstep(0.0, 0.08, vUv.x) * (1.0 - smoothstep(0.92, 1.0, vUv.x));
        vec3 col = mix(uBaseColor, uPulseColor, pulse);
        float alpha = (0.16 + 0.78 * pulse) * endFade;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
  });

  function makeContactShadowTex(): ThreeTextureLike {
    return canvas(256, 256, (c, w, h) => {
      const gr = c.createRadialGradient(w / 2, h / 2, 18, w / 2, h / 2, w / 2);
      gr.addColorStop(0, 'rgba(6, 5, 4, 0.88)');
      gr.addColorStop(0.54, 'rgba(10, 8, 6, 0.56)');
      gr.addColorStop(0.78, 'rgba(12, 9, 7, 0.22)');
      gr.addColorStop(1, 'rgba(12, 9, 7, 0)');
      c.fillStyle = gr;
      c.fillRect(0, 0, w, h);
    });
  }

  return {
    envDay,
    envNight,
    env,
    canvas,
    materials: {
      spaceGrayAlu,
      spaceGrayDeep,
      titaniumBrushed,
      diamondChamfer,
      obsidianSilicon,
      waferTop,
      fxRulerBand,
      opticalGlassClear,
      opticalGlassSmoked,
      glassCash,
      glassEquity,
      glassBond,
      glassFixed,
      syncNodeGlass,
      crystalGlow,
      iceFilament,
      silverFilament,
      hairlineGrid,
      orbitDash,
      axisDash,
      edgeCage,
      enclaveSealShader,
      navRibbonShader,
      fxParticlesShader,
      syncPulseShader,
    },
    makeContactShadowTex,
  };
}
