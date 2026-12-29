/**
 * Apple Minimalist Space-Gray & Optical Glass Financial Data Monolith
 * (Personal Asset Manager — 03 Gallery 3D Display Sculpture)
 *
 * Strictly sculptural data & architecture — zero consumer monitors, phones, tablets,
 * chunky multi-tier cake pedestals, or reflective plastic bell domes:
 * - Ultra-Thin Micro-Chamfered Space-Gray Anodized Aluminum Plinth + 0.5mm Diamond-Cut Titanium Rim
 * - L1 Local-First Cryptographic Core (CNC Titanium Cradle + Dual Micro-Etched Silicon Wafers + 6-Sheet Fins + Breathing Enclave Seal)
 * - L2 Multi-Market & Dual-FX Precision Rings (Laser-Etched CNC Rings + Additive GLSL Particle Micro-Streams)
 * - L3 Volumetric Portfolio & NAV Sculpture (3D Optical Glass Allocation Arcs + Custom GLSL Volumetric NAV Light-Ribbon + Hairline Grid)
 * - L4 Opt-in Multi-Endpoint Sync Orbit (Tilted Dashed Orbit + 3 Faceted Glass Octahedron Nodes + One-Way Outbound Pulse Arcs)
 */

import { createGallerySurfaces } from './surfaces';
import type {
  ExhibitHandle,
  ExplodedLayerAnchor,
  ThreeGeometryLike,
  ThreeMaterialLike,
  ThreeNamespace,
  ThreeObject3DLike,
  ThreeRendererLike,
  ThreeTextureLike,
} from './types';

export interface GalleryWorkshop {
  envDay: ThreeTextureLike;
  envNight: ThreeTextureLike;
  env: ThreeTextureLike;
  exhibit(scene: ThreeObject3DLike, idx: number): ExhibitHandle;
  base(parent: ThreeObject3DLike): ThreeObject3DLike;
  group(parent: ThreeObject3DLike, x?: number, y?: number, z?: number): ThreeObject3DLike;
}

const PI = Math.PI;
const TAU = 2 * PI;
const { sin, cos } = Math;

export function createGalleryWorkshop(
  T: ThreeNamespace,
  renderer?: ThreeRendererLike
): GalleryWorkshop {
  const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
  const V2 = (x: number, y: number) => new T.Vector2(x, y);
  const surfaces = createGallerySurfaces(T, renderer);
  const { envDay, envNight, env, makeContactShadowTex } = surfaces;
  const {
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
  } = surfaces.materials;

  function add<O extends ThreeObject3DLike>(
    g: ThreeObject3DLike,
    m: O,
    x = 0,
    y = 0,
    z = 0
  ): O {
    g.add(m);
    m.position.set(x, y, z);
    return m;
  }

  const group = (g: ThreeObject3DLike, x = 0, y = 0, z = 0): ThreeObject3DLike =>
    add(g, new T.Group(), x, y, z);

  function mesh(
    g: ThreeObject3DLike,
    geom: ThreeGeometryLike,
    mat: ThreeMaterialLike,
    x = 0,
    y = 0,
    z = 0
  ): ThreeObject3DLike {
    return add(g, new T.Mesh(geom, mat), x, y, z);
  }

  /**
   * Builds an extruded bevelled thick-cut optical glass annular sector (3D Allocation Arc).
   */
  function makeAllocationArcGeometry(
    innerR: number,
    outerR: number,
    startA: number,
    endA: number,
    depth: number
  ): ThreeGeometryLike {
    const shape = new T.Shape();
    shape.absarc(0, 0, outerR, startA, endA, false);
    shape.absarc(0, 0, innerR, endA, startA, true);
    shape.closePath();

    const geom = new T.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.011,
      bevelSize: 0.009,
      bevelSegments: 3,
      curveSegments: 36,
    });
    // Lay extruded arc flat in XZ plane, extending upward along +Y
    geom.rotateX(-PI / 2);
    return geom;
  }

  /**
   * Builds a thin metallic perimeter arc trim hugging the top outer edge of an allocation glass sector.
   */
  function makeArcEdgeLine(
    radius: number,
    startA: number,
    endA: number,
    y: number,
    segments = 40
  ): ThreeObject3DLike {
    const pts: number[] = [];
    for (let i = 0; i <= segments; i++) {
      const a = startA + (i / segments) * (endA - startA);
      // Match rotated shape coordinates: rotateX(-PI/2) maps (x, y, 0) -> (x, 0, -y)
      pts.push(cos(a) * radius, y, -sin(a) * radius);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    return new T.Line(g, edgeCage);
  }

  /**
   * Builds a custom vertical ribbon BufferGeometry hanging from a 3D Catmull-Rom NAV spline
   * down to a flat datum plane, with clean UVs (u = timeline progress, v = height 0..1).
   */
  function makeNavRibbonGeometry(
    curvePts: Array<{ x: number; y: number; z: number }>,
    baseY: number
  ): ThreeGeometryLike {
    const count = curvePts.length;
    const positions = new Float32Array(count * 2 * 3);
    const uvs = new Float32Array(count * 2 * 2);
    const indices: number[] = [];

    for (let i = 0; i < count; i++) {
      const p = curvePts[i];
      const u = i / Math.max(1, count - 1);

      const bi = i * 2;
      positions[bi * 3] = p.x;
      positions[bi * 3 + 1] = baseY;
      positions[bi * 3 + 2] = p.z;
      uvs[bi * 2] = u;
      uvs[bi * 2 + 1] = 0;

      const ti = i * 2 + 1;
      positions[ti * 3] = p.x;
      positions[ti * 3 + 1] = p.y;
      positions[ti * 3 + 2] = p.z;
      uvs[ti * 2] = u;
      uvs[ti * 2 + 1] = 1;

      if (i < count - 1) {
        const a = bi;
        const b = ti;
        const c = (i + 1) * 2;
        const d = (i + 1) * 2 + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    const geom = new T.BufferGeometry();
    geom.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geom.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    return geom;
  }

  /**
   * Builds a dashed circular orbit line lying in the XZ plane.
   */
  function makeDashedCircle(
    radius: number,
    segments: number,
    mat: ThreeMaterialLike
  ): ThreeObject3DLike {
    const pts: number[] = [];
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * TAU;
      pts.push(cos(a) * radius, 0, sin(a) * radius);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    const line = new T.Line(g, mat);
    line.computeLineDistances?.();
    return line;
  }

  // ------------------------------------------------------------------------
  // ULTRA-THIN SPACE-GRAY ANODIZED ALUMINUM PLINTH (CNC 45° MICRO-CHAMFER)
  // ------------------------------------------------------------------------
  function base(parent: ThreeObject3DLike): ThreeObject3DLike {
    const p = group(parent, 0, -1.44, 0);

    // Ultra-thin CNC lathe profile: subtle lower shadow reveal + crisp 45° chamfer + recessed core bay
    const plinthProfile = [
      V2(0.0, 0.0),
      V2(1.24, 0.0),
      V2(1.29, 0.018), // recessed shadow foot
      V2(1.36, 0.022),
      V2(1.36, 0.068),
      V2(1.335, 0.094), // 45-degree micro-chamfer edge
      V2(1.09, 0.094),
      V2(1.06, 0.078), // recessed inner precision groove
      V2(0.86, 0.078),
      V2(0.84, 0.088),
      V2(0.0, 0.088),
    ];
    mesh(p, new T.LatheGeometry(plinthProfile, 96), spaceGrayAlu, 0, 0, 0);

    // 0.5mm-scale Diamond-Cut Titanium Chamfer Highlight along outer 45° bevel
    const outerChamfer = mesh(
      p,
      new T.TorusGeometry(1.347, 0.0065, 12, 96),
      diamondChamfer,
      0,
      0.083,
      0
    );
    outerChamfer.rotation.x = PI / 2;

    // Subtle secondary dark titanium accent ring at inner precision recess
    const innerRing = mesh(
      p,
      new T.TorusGeometry(1.075, 0.0045, 10, 80),
      titaniumBrushed,
      0,
      0.082,
      0
    );
    innerRing.rotation.x = PI / 2;

    // Ground Contact Shadow AO seamlessly seating the plinth on the dark walnut desk
    const contactShadow = mesh(
      p,
      new T.PlaneGeometry(3.25, 3.25),
      new T.MeshBasicMaterial({
        map: makeContactShadowTex(),
        transparent: true,
        depthWrite: false,
      }),
      0,
      -0.004,
      0
    );
    contactShadow.rotation.x = -PI / 2;

    return p;
  }

  // ------------------------------------------------------------------------
  // 4-LAYER ARCHITECTURAL DATA MONOLITH (L1 – L4)
  // ------------------------------------------------------------------------
  function exhibit(scene: ThreeObject3DLike, _idx: number): ExhibitHandle {
    const root = group(scene);

    // Layer wrapper helper: smoothly translates along Y axis during exploded view
    interface LayerState {
      node: ThreeObject3DLike;
      baseY: number;
      explodeY: number;
    }
    const layers: LayerState[] = [];
    const makeLayer = (baseY: number, explodeY: number): ThreeObject3DLike => {
      const node = group(root, 0, baseY, 0);
      layers.push({ node, baseY, explodeY });
      return node;
    };

    // ======================================================================
    // L1 · LOCAL-FIRST CRYPTOGRAPHIC CORE (SQLite + 6-Sheet + OS Keyring)
    // ======================================================================
    const l1 = makeLayer(-1.14, -0.04);

    // Precision CNC Space-Gray Titanium Annular Cradle
    const cradleProfile = [
      V2(0.56, 0.0),
      V2(0.79, 0.0),
      V2(0.81, 0.018),
      V2(0.81, 0.056),
      V2(0.79, 0.072),
      V2(0.65, 0.072),
      V2(0.63, 0.052),
      V2(0.56, 0.052),
      V2(0.56, 0.0),
    ];
    mesh(l1, new T.LatheGeometry(cradleProfile, 72), titaniumBrushed, 0, -0.02, 0);

    // Diamond-cut chamfer trim on L1 cradle
    const l1Chamfer = mesh(
      l1,
      new T.TorusGeometry(0.8, 0.0055, 10, 72),
      diamondChamfer,
      0,
      0.048,
      0
    );
    l1Chamfer.rotation.x = PI / 2;

    // Lower Dark Silicon Wafer (SQLite Daily Snapshots)
    mesh(l1, new T.CylinderGeometry(0.63, 0.65, 0.024, 64), obsidianSilicon, 0, 0.022, 0);

    // 6-Sheet Local Ledger Radial Titanium Micro-Fins sandwiched between the two silicon wafers
    const finGroup = group(l1, 0, 0.055, 0);
    for (let s = 0; s < 6; s++) {
      const a = (s * TAU) / 6;
      const fin = mesh(
        finGroup,
        new T.BoxGeometry(0.32, 0.016, 0.022),
        s % 2 === 0 ? titaniumBrushed : diamondChamfer,
        cos(a) * 0.42,
        0,
        sin(a) * 0.42
      );
      fin.rotation.y = -a;
    }

    // Upper Suspended Laser Micro-Etched Silicon Wafer (OS Keyring Enclave)
    const upperWafer = group(l1, 0, 0.09, 0);
    mesh(upperWafer, new T.CylinderGeometry(0.52, 0.54, 0.02, 64), spaceGrayDeep, 0, 0, 0);
    const waferFace = mesh(upperWafer, new T.CircleGeometry(0.515, 64), waferTop, 0, 0.011, 0);
    waferFace.rotation.x = -PI / 2;

    // Central Octagonal Hardware Enclave Die
    mesh(upperWafer, new T.CylinderGeometry(0.145, 0.165, 0.036, 8), obsidianSilicon, 0, 0.024, 0);
    const enclaveTrim = mesh(
      upperWafer,
      new T.TorusGeometry(0.155, 0.005, 8, 8),
      diamondChamfer,
      0,
      0.042,
      0
    );
    enclaveTrim.rotation.x = PI / 2;
    enclaveTrim.rotation.z = PI / 8;

    // Hardware Enclave Breathing Seal (restrained cool-white / ice-silver micro-glow halo)
    const enclaveSeal = mesh(
      l1,
      new T.TorusGeometry(0.68, 0.013, 14, 84),
      enclaveSealShader,
      0,
      0.072,
      0
    );
    enclaveSeal.rotation.x = PI / 2;

    // ======================================================================
    // L2 · MULTI-MARKET & DUAL-FX PRECISION RINGS + OPTICAL PARTICLE STREAMS
    // ======================================================================
    const l2 = makeLayer(-0.56, 0.18);

    // Outer Cross-Market Ring (micro-tilted CNC Titanium + Laser-Etched Vernier Band + Smoked Optical Glass)
    const outerFxGroup = group(l2, 0, 0, 0);
    outerFxGroup.rotation.x = 0.15;
    outerFxGroup.rotation.z = -0.095;

    // Laser-etched outer vernier cylindrical band (A-SHARE · HK · US · CNY ⇄ USD)
    mesh(
      outerFxGroup,
      new T.CylinderGeometry(1.19, 1.19, 0.068, 96, 1, true),
      fxRulerBand,
      0,
      0,
      0
    );
    // Top & bottom diamond-cut titanium bevel flanges on outer ring
    const outerTopLip = mesh(
      outerFxGroup,
      new T.TorusGeometry(1.19, 0.0075, 12, 96),
      diamondChamfer,
      0,
      0.034,
      0
    );
    outerTopLip.rotation.x = PI / 2;
    const outerBotLip = mesh(
      outerFxGroup,
      new T.TorusGeometry(1.19, 0.006, 10, 96),
      titaniumBrushed,
      0,
      -0.034,
      0
    );
    outerBotLip.rotation.x = PI / 2;

    // Smoked low-iron optical glass inner inlay ring
    const smokedGlassRing = mesh(
      outerFxGroup,
      new T.TorusGeometry(1.135, 0.024, 16, 96),
      opticalGlassSmoked,
      0,
      0,
      0
    );
    smokedGlassRing.rotation.x = PI / 2;

    // 3 Market Anchor Vernier Clips (A-SHARE / HK / US at 120° intervals)
    for (let m = 0; m < 3; m++) {
      const a = (m * TAU) / 3 + 0.35;
      const marker = group(outerFxGroup, cos(a) * 1.19, 0, sin(a) * 1.19);
      marker.rotation.y = -a;
      mesh(marker, new T.BoxGeometry(0.05, 0.095, 0.036), diamondChamfer, 0.012, 0, 0);
      mesh(marker, new T.BoxGeometry(0.016, 0.048, 0.016), crystalGlow, 0.036, 0, 0);
    }

    // Inner Dual-FX Ring (counter-tilted Space-Gray Anodized + Optical Glass Rim)
    const innerFxGroup = group(l2, 0, 0.03, 0);
    innerFxGroup.rotation.x = -0.23;
    innerFxGroup.rotation.z = 0.165;

    const innerMetalRing = mesh(
      innerFxGroup,
      new T.TorusGeometry(0.93, 0.018, 16, 88),
      spaceGrayAlu,
      0,
      0,
      0
    );
    innerMetalRing.rotation.x = PI / 2;
    const innerChamferRing = mesh(
      innerFxGroup,
      new T.TorusGeometry(0.946, 0.005, 10, 88),
      diamondChamfer,
      0,
      0.011,
      0
    );
    innerChamferRing.rotation.x = PI / 2;

    const innerGlassRing = mesh(
      innerFxGroup,
      new T.TorusGeometry(0.895, 0.015, 14, 88),
      opticalGlassClear,
      0,
      0,
      0
    );
    innerGlassRing.rotation.x = PI / 2;

    // Custom GLSL Additive Optical Particle Micro-Streams converging inward to center axis
    const particleCount = 156;
    const pPositions = new Float32Array(particleCount * 3);
    const pPhase = new Float32Array(particleCount);
    const pAngle = new Float32Array(particleCount);
    const pSpeed = new Float32Array(particleCount);
    const pLift = new Float32Array(particleCount);
    const pSize = new Float32Array(particleCount);
    const pTint = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      // Cluster streams around 3 market entry sectors (A-Share, HK, US) with organic spread
      const marketSector = (i % 3) * (TAU / 3) + 0.35;
      const spread = (((i * 37) % 100) / 100 - 0.5) * 0.85;
      pPhase[i] = ((i * 73) % 1000) / 1000;
      pAngle[i] = marketSector + spread;
      pSpeed[i] = 0.11 + (((i * 29) % 100) / 100) * 0.09;
      pLift[i] = (((i * 53) % 100) / 100 - 0.5) * 0.14;
      pSize[i] = 1.6 + (((i * 41) % 100) / 100) * 2.1;
      pTint[i] = i % 3 === 0 ? 0.15 : 0.82; // Mix soft ice-blue & crisp silver-white
    }

    const pGeom = new T.BufferGeometry();
    pGeom.setAttribute('position', new T.Float32BufferAttribute(pPositions, 3));
    pGeom.setAttribute('aPhase', new T.Float32BufferAttribute(pPhase, 1));
    pGeom.setAttribute('aAngle', new T.Float32BufferAttribute(pAngle, 1));
    pGeom.setAttribute('aSpeed', new T.Float32BufferAttribute(pSpeed, 1));
    pGeom.setAttribute('aLift', new T.Float32BufferAttribute(pLift, 1));
    pGeom.setAttribute('aSize', new T.Float32BufferAttribute(pSize, 1));
    pGeom.setAttribute('aTint', new T.Float32BufferAttribute(pTint, 1));
    const fxParticles = new T.Points(pGeom, fxParticlesShader);
    fxParticles.renderOrder = 5;
    l2.add(fxParticles);

    // ======================================================================
    // L3 · VOLUMETRIC PORTFOLIO & NAV SCULPTURE (VISUAL FOCAL POINT)
    // Open 360° Transparent Architectural Pavilion — Zero Monitor/Screen Silhouette
    // ======================================================================
    const l3 = makeLayer(0.22, 0.44);

    // 4 Ultra-Slender Brushed Titanium Micro-Columns arranged radially in open 360° space
    const pavilionR = 0.88;
    for (let cIdx = 0; cIdx < 4; cIdx++) {
      const a = (cIdx * PI) / 2 + PI / 4;
      const cx = cos(a) * pavilionR;
      const cz = sin(a) * pavilionR;
      mesh(l3, new T.CylinderGeometry(0.011, 0.011, 0.9, 16), titaniumBrushed, cx, 0.1, cz);
      // Machined diamond-cut micro-collars at top & bottom of each titanium column
      mesh(l3, new T.CylinderGeometry(0.021, 0.021, 0.024, 16), diamondChamfer, cx, -0.34, cz);
      mesh(l3, new T.CylinderGeometry(0.021, 0.021, 0.024, 16), diamondChamfer, cx, 0.54, cz);
    }

    // Whisper-thin CNC Titanium Circular Crown & Base Architectural Halo Rails (360° unobstructed sightlines)
    const topHaloRail = mesh(
      l3,
      new T.TorusGeometry(pavilionR, 0.0085, 12, 96),
      titaniumBrushed,
      0,
      0.54,
      0
    );
    topHaloRail.rotation.x = PI / 2;
    const topHaloChamfer = mesh(
      l3,
      new T.TorusGeometry(pavilionR + 0.007, 0.0038, 10, 96),
      diamondChamfer,
      0,
      0.545,
      0
    );
    topHaloChamfer.rotation.x = PI / 2;

    const botHaloRail = mesh(
      l3,
      new T.TorusGeometry(pavilionR, 0.009, 12, 96),
      spaceGrayAlu,
      0,
      -0.34,
      0
    );
    botHaloRail.rotation.x = PI / 2;

    // Architectural Hairline Coordinate Grid floating cleanly in open space behind/below NAV ribbon
    const gridVerts: number[] = [];
    const gxMin = -0.74;
    const gxMax = 0.74;
    const gyMin = -0.18;
    const gyMax = 0.46;
    const gz = -0.14;
    // 5 horizontal datum hairlines
    for (let r = 0; r <= 4; r++) {
      const gy = gyMin + (r / 4) * (gyMax - gyMin);
      gridVerts.push(gxMin, gy, gz, gxMax, gy, gz);
    }
    // 7 vertical timeline hairlines
    for (let c = 0; c <= 6; c++) {
      const gx = gxMin + (c / 6) * (gxMax - gxMin);
      gridVerts.push(gx, gyMin, gz, gx, gyMax, gz);
    }
    // Radial floor datum crosshairs beneath allocation arcs
    for (let rIdx = 0; rIdx < 8; rIdx++) {
      const ra = (rIdx * PI) / 4;
      gridVerts.push(cos(ra) * 0.28, -0.335, sin(ra) * 0.28, cos(ra) * 0.84, -0.335, sin(ra) * 0.84);
    }
    const gridGeom = new T.BufferGeometry();
    gridGeom.setAttribute('position', new T.Float32BufferAttribute(gridVerts, 3));
    l3.add(new T.LineSegments(gridGeom, hairlineGrid));

    // --- 3A. 3D ARCHITECTURAL OPTICAL GLASS ALLOCATION ARCS ---
    // Four thick-cut optical glass sectors with distinct micro-elevations & Apple financial palette
    interface AllocationArcAnim {
      group: ThreeObject3DLike;
      baseY: number;
      phase: number;
    }
    const allocArcs: AllocationArcAnim[] = [];
    const arcSpecs: Array<{
      innerR: number;
      outerR: number;
      startDeg: number;
      endDeg: number;
      height: number;
      baseY: number;
      mat: ThreeMaterialLike;
      phase: number;
    }> = [
      // Equities (深海蓝 #4d88c8 — primary largest elevation)
      {
        innerR: 0.44,
        outerR: 0.74,
        startDeg: 18,
        endDeg: 162,
        height: 0.135,
        baseY: -0.31,
        mat: glassEquity,
        phase: 0.0,
      },
      // Cash & Deposits (冰钛银 #cfd8e3 — calm secondary elevation)
      {
        innerR: 0.44,
        outerR: 0.72,
        startDeg: 174,
        endDeg: 282,
        height: 0.098,
        baseY: -0.32,
        mat: glassCash,
        phase: 1.45,
      },
      // Fixed-Term Wealth (微暖香槟银 #c8b89a)
      {
        innerR: 0.45,
        outerR: 0.71,
        startDeg: 294,
        endDeg: 336,
        height: 0.08,
        baseY: -0.325,
        mat: glassFixed,
        phase: 2.7,
      },
      // Bonds (冷静青灰 #5ea9b8)
      {
        innerR: 0.46,
        outerR: 0.7,
        startDeg: 348,
        endDeg: 366,
        height: 0.068,
        baseY: -0.328,
        mat: glassBond,
        phase: 3.95,
      },
    ];

    const allocContainer = group(l3, 0, 0, 0.05);
    for (const spec of arcSpecs) {
      const ag = group(allocContainer, 0, spec.baseY, 0);
      const sRad = (spec.startDeg * PI) / 180;
      const eRad = (spec.endDeg * PI) / 180;
      const arcMesh = mesh(
        ag,
        makeAllocationArcGeometry(spec.innerR, spec.outerR, sRad, eRad, spec.height),
        spec.mat,
        0,
        0,
        0
      );
      arcMesh.renderOrder = 3;
      // Crisp titanium/silver hairline framing the upper outer & inner optical edges
      ag.add(makeArcEdgeLine(spec.outerR + 0.004, sRad, eRad, spec.height + 0.013));
      ag.add(makeArcEdgeLine(spec.innerR - 0.004, sRad, eRad, spec.height + 0.013));
      allocArcs.push({ group: ag, baseY: spec.baseY, phase: spec.phase });
    }

    // Center Space-Gray Architectural Axis Hub inside the Allocation Ring
    mesh(allocContainer, new T.CylinderGeometry(0.24, 0.27, 0.055, 48), spaceGrayAlu, 0, -0.31, 0);
    const hubBevel = mesh(
      allocContainer,
      new T.TorusGeometry(0.245, 0.005, 10, 48),
      diamondChamfer,
      0,
      -0.282,
      0
    );
    hubBevel.rotation.x = PI / 2;

    // --- 3B. VOLUMETRIC NAV RIBBON TERRAIN (3D CATMULL-ROM LIGHT-CURTAIN) ---
    const navControlPoints = [
      V(-0.74, -0.02, 0.06),
      V(-0.56, 0.06, 0.1),
      V(-0.38, 0.02, 0.05),
      V(-0.2, 0.16, -0.02),
      V(-0.02, 0.13, -0.06),
      V(0.16, 0.25, -0.02),
      V(0.34, 0.22, 0.05),
      V(0.54, 0.36, 0.03),
      V(0.74, 0.44, -0.03),
    ];
    const navCurve = new T.CatmullRomCurve3(navControlPoints);
    const sampledNavPts = navCurve.getPoints(72);

    // Translucent Fresnel Glass Light-Curtain
    const navCurtain = mesh(
      l3,
      makeNavRibbonGeometry(sampledNavPts, -0.18),
      navRibbonShader,
      0,
      0,
      0
    );
    navCurtain.renderOrder = 4;

    // Refined Luminous Top Highlight Filament along NAV crest
    mesh(l3, new T.TubeGeometry(navCurve, 80, 0.0115, 10, false), iceFilament, 0, 0, 0);

    // Subtle Secondary Benchmark Curve (e.g. TWR Benchmark reference)
    const benchControlPoints = navControlPoints.map((pt, idx) =>
      V(pt.x, pt.y - 0.08 - idx * 0.012 + sin(idx * 1.1) * 0.022, pt.z - 0.09)
    );
    const benchCurve = new T.CatmullRomCurve3(benchControlPoints);
    mesh(l3, new T.TubeGeometry(benchCurve, 64, 0.0048, 8, false), silverFilament, 0, 0, 0);

    // 5 Faceted Crystal Anchor Nodes on Key NAV Milestones
    const milestoneIndices = [0, 3, 5, 7, 8];
    const navCrystals: ThreeObject3DLike[] = [];
    for (const mi of milestoneIndices) {
      const pt = navControlPoints[mi];
      const crystal = mesh(
        l3,
        new T.OctahedronGeometry(mi === 8 ? 0.036 : 0.024, 0),
        crystalGlow,
        pt.x,
        pt.y,
        pt.z
      );
      navCrystals.push(crystal);
      // Hairline vertical drop tick from milestone to datum line
      const dropG = new T.BufferGeometry();
      dropG.setAttribute(
        'position',
        new T.Float32BufferAttribute([pt.x, -0.18, pt.z, pt.x, pt.y, pt.z], 3)
      );
      l3.add(new T.Line(dropG, hairlineGrid));
    }

    // ======================================================================
    // L4 · OPT-IN MULTI-ENDPOINT SYNC ORBIT (FEISHU DESKTOP / PHONE / IPAD)
    // ======================================================================
    const l4 = makeLayer(0.88, 0.72);
    const orbitTilt = group(l4, 0, 0, 0);
    orbitTilt.rotation.x = 0.22;
    orbitTilt.rotation.z = -0.14;

    // Outer ultra-fine dashed optical orbit track
    orbitTilt.add(makeDashedCircle(1.3, 120, orbitDash));
    // Companion hairline solid micro-track
    const fineTrack = makeDashedCircle(1.23, 96, hairlineGrid);
    orbitTilt.add(fineTrack);

    // Central Optical Sync Emitter Crown (strictly opt-in outbound boundary beacon)
    mesh(orbitTilt, new T.CylinderGeometry(0.11, 0.14, 0.032, 32), spaceGrayAlu, 0, -0.02, 0);
    const emitterRim = mesh(
      orbitTilt,
      new T.TorusGeometry(0.125, 0.005, 10, 32),
      diamondChamfer,
      0,
      -0.004,
      0
    );
    emitterRim.rotation.x = PI / 2;

    // 3 Faceted High-Transmission Optical Glass Octahedron Nodes + One-Way Outbound Pulse Arcs
    const syncOrbitSpinner = group(orbitTilt, 0, 0, 0);
    const syncOctaNodes: ThreeObject3DLike[] = [];
    const octGeom = new T.OctahedronGeometry(0.088, 0);
    const octEdgesGeom = new T.EdgesGeometry(octGeom);

    for (let n = 0; n < 3; n++) {
      const a = (n * TAU) / 3 + 0.42;
      const nx = cos(a) * 1.3;
      const nz = sin(a) * 1.3;

      const nodeWrap = group(syncOrbitSpinner, nx, 0, nz);
      const octMesh = mesh(nodeWrap, octGeom, syncNodeGlass, 0, 0, 0);
      octMesh.renderOrder = 5;
      // Razor-sharp titanium wireframe edge highlight on each glass octahedron
      nodeWrap.add(new T.LineSegments(octEdgesGeom, edgeCage));
      // Subtle inner crystal pinpoint
      mesh(nodeWrap, new T.OctahedronGeometry(0.024, 0), crystalGlow, 0, 0, 0);
      syncOctaNodes.push(nodeWrap);

      // Curved One-Way Outbound Sync Light Arc (strictly center -> outer node)
      const midR = 0.68;
      const midA = a - 0.12;
      const arcCurve = new T.CatmullRomCurve3([
        V(cos(a) * 0.14, -0.02, sin(a) * 0.14),
        V(cos(midA) * midR, 0.22, sin(midA) * midR),
        V(nx, 0.01, nz),
      ]);
      const arcTube = mesh(
        syncOrbitSpinner,
        new T.TubeGeometry(arcCurve, 44, 0.0072, 8, false),
        syncPulseShader,
        0,
        0,
        0
      );
      arcTube.renderOrder = 6;
    }

    // ======================================================================
    // EXPLODED AXONOMETRIC ALIGNMENT SPINE (VISIBLE WHEN SPLIT > 0)
    // ======================================================================
    const spineGroup = group(root, 0, 0, 0);
    const spineGeom = new T.BufferGeometry();
    spineGeom.setAttribute('position', new T.Float32BufferAttribute([0, -1.36, 0, 0, 1.85, 0], 3));
    const spineLine = new T.Line(spineGeom, axisDash);
    spineLine.computeLineDistances?.();
    spineGroup.add(spineLine);

    // Subtle concentric datum alignment rings along spine that materialize during explode
    const spineRingYs = [-0.82, -0.06, 0.96];
    for (const sy of spineRingYs) {
      const dr = makeDashedCircle(0.32, 48, axisDash);
      dr.position.set(0, sy, 0);
      spineGroup.add(dr);
    }

    // 3D World Anchors for crisp projected architectural callout labels
    const anchors: ExplodedLayerAnchor[] = [
      { id: 'L1', node: l1, localOffset: [0.84, 0.05, 0.0] },
      { id: 'L2', node: l2, localOffset: [1.22, 0.02, 0.0] },
      { id: 'L3', node: l3, localOffset: [0.96, 0.14, 0.0] },
      { id: 'L4', node: l4, localOffset: [1.26, 0.06, 0.0] },
    ];

    return {
      root,
      anchors,
      pose(t: number, ex: number): void {
        // Smooth Cubic/Expo ease-out on the explode progression
        const easedEx = 1 - Math.pow(1 - Math.max(0, Math.min(1, ex)), 3);

        // 1. Stratified vertical separation across L1–L4
        for (const item of layers) {
          item.node.position.y = item.baseY + item.explodeY * easedEx;
        }

        // 2. Reveal central dashed alignment axis smoothly on explode
        spineGroup.visible = easedEx > 0.02;
        axisDash.opacity = easedEx * 0.52;

        // 3. L1 subtle hardware enclave silicon precession + breathing seal
        upperWafer.rotation.y = t * 0.14;
        finGroup.rotation.y = -t * 0.08;
        if (enclaveSealShader.uniforms?.uTime) {
          enclaveSealShader.uniforms.uTime.value = t;
        }

        // 4. L2 dual-ring slow counter-precession + smooth inward FX particle stream
        outerFxGroup.rotation.y = t * 0.16;
        innerFxGroup.rotation.y = -t * 0.24;
        if (fxParticlesShader.uniforms?.uTime) {
          fxParticlesShader.uniforms.uTime.value = t;
        }

        // 5. L3 allocation glass arcs gentle staggered micro-breathing + NAV ribbon sheen
        for (const item of allocArcs) {
          item.group.position.y =
            item.baseY + sin(t * 1.15 + item.phase) * 0.012 + easedEx * 0.018;
        }
        if (navRibbonShader.uniforms?.uTime) {
          navRibbonShader.uniforms.uTime.value = t;
        }
        for (let i = 0; i < navCrystals.length; i++) {
          navCrystals[i].rotation.y = t * 0.8 + i * 0.9;
        }

        // 6. L4 calm orbital drift + faceted octahedron spin + one-way outbound sync pulse
        syncOrbitSpinner.rotation.y = t * 0.12;
        for (let i = 0; i < syncOctaNodes.length; i++) {
          syncOctaNodes[i].rotation.y = -t * 0.55 + i * 2.1;
          syncOctaNodes[i].rotation.x = sin(t * 0.7 + i) * 0.22;
        }
        if (syncPulseShader.uniforms?.uTime) {
          syncPulseShader.uniforms.uTime.value = t;
        }
      },
    };
  }

  return {
    envDay,
    envNight,
    env,
    exhibit,
    base,
    group,
  };
}
