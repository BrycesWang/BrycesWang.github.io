/**
 * Shared TypeScript types for the 03 Gallery runtime and minimal typed facade
 * for the lazily-loaded `public/vendor/three-r150.min.js` UMD bundle.
 */

import type { GalleryProject } from '../../../data/projects';

export type ShowcaseMode = 'atelier' | 'swiss';
export type GalleryLightMood = 'day' | 'dusk' | 'night';

export interface ThreeVector2Like {
  x: number;
  y: number;
}

export interface ThreeVector3Like {
  x: number;
  y: number;
  z: number;
  set(x: number, y: number, z: number): ThreeVector3Like;
  clone(): ThreeVector3Like;
  copy(v: ThreeVector3Like): ThreeVector3Like;
  sub(v: ThreeVector3Like): ThreeVector3Like;
  lerp(v: ThreeVector3Like, alpha: number): ThreeVector3Like;
  length(): number;
  normalize(): ThreeVector3Like;
  toArray(): [number, number, number];
  fromBufferAttribute(attr: ThreeBufferAttributeLike, index: number): ThreeVector3Like;
  applyMatrix4(m: unknown): ThreeVector3Like;
  applyMatrix3(m: unknown): ThreeVector3Like;
  project(camera: ThreeCameraLike): ThreeVector3Like;
}

export interface ThreeMatrix3Like {
  getNormalMatrix(m: unknown): ThreeMatrix3Like;
}

export interface ThreeColorLike {
  setHex(hex: number): ThreeColorLike;
  lerp(color: ThreeColorLike, alpha: number): ThreeColorLike;
}

export interface ThreeBufferAttributeLike {
  count: number;
  array: ArrayLike<number>;
  getX(index: number): number;
  getY(index: number): number;
}

export interface ThreeGeometryLike {
  attributes: {
    position: ThreeBufferAttributeLike;
    normal?: ThreeBufferAttributeLike;
    uv?: ThreeBufferAttributeLike;
  };
  index: ThreeBufferAttributeLike | null;
  setAttribute(name: string, attr: ThreeBufferAttributeLike): void;
  setIndex(attr: ThreeBufferAttributeLike | number[]): void;
  computeVertexNormals(): void;
  rotateX(angle: number): ThreeGeometryLike;
  rotateY(angle: number): ThreeGeometryLike;
  rotateZ(angle: number): ThreeGeometryLike;
  translate(x: number, y: number, z: number): ThreeGeometryLike;
  dispose?(): void;
}

export interface ThreeMaterialLike {
  transparent?: boolean;
  opacity?: number;
  uniforms?: Record<string, { value: unknown }>;
  dispose?(): void;
}

export interface ThreeObject3DLike {
  position: { x: number; y: number; z: number; set(x: number, y: number, z: number): void };
  rotation: { x: number; y: number; z: number; [axis: string]: number };
  scale: {
    x: number;
    y: number;
    z: number;
    set(x: number, y: number, z: number): void;
    setScalar(s: number): void;
  };
  quaternion: { setFromUnitVectors(from: ThreeVector3Like, to: ThreeVector3Like): void };
  visible: boolean;
  children: ThreeObject3DLike[];
  matrix: unknown;
  isMesh?: boolean;
  renderOrder?: number;
  geometry: ThreeGeometryLike;
  material: ThreeMaterialLike;
  add(...objects: ThreeObject3DLike[]): void;
  remove(object: ThreeObject3DLike): void;
  updateMatrix(): void;
  updateMatrixWorld(force?: boolean): void;
  getWorldPosition(target: ThreeVector3Like): ThreeVector3Like;
  computeLineDistances?(): ThreeObject3DLike;
}

export interface ThreeLightLike extends ThreeObject3DLike {
  color: ThreeColorLike;
  groundColor?: ThreeColorLike;
  intensity: number;
}

export interface ThreeTextureLike {
  colorSpace: unknown;
  mapping: unknown;
  wrapS: unknown;
  wrapT: unknown;
  repeat: { set(x: number, y: number): void };
  anisotropy?: number;
  needsUpdate: boolean;
  dispose?(): void;
}

export interface ThreeRenderTargetLike {
  texture: ThreeTextureLike;
  dispose(): void;
}

export interface ThreePMREMGeneratorLike {
  compileEquirectangularShader(): void;
  fromScene(scene: ThreeSceneLike, sigma?: number, near?: number, far?: number): ThreeRenderTargetLike;
  fromEquirectangular(tex: ThreeTextureLike): ThreeRenderTargetLike;
  dispose(): void;
}

export interface ThreeCameraLike extends ThreeObject3DLike {
  aspect: number;
  setViewOffset(
    fullWidth: number,
    fullHeight: number,
    x: number,
    y: number,
    width: number,
    height: number
  ): void;
  updateProjectionMatrix(): void;
}

export interface ThreeRendererLike {
  toneMapping: unknown;
  toneMappingExposure: number;
  outputColorSpace?: unknown;
  info: { render: { triangles: number } };
  setPixelRatio(ratio: number): void;
  setSize(width: number, height: number, updateStyle?: boolean): void;
  render(scene: ThreeSceneLike, camera: ThreeCameraLike): void;
}

export interface ThreeSceneLike extends ThreeObject3DLike {
  environment: ThreeTextureLike | null;
  background?: ThreeColorLike | ThreeTextureLike | null;
}

export interface ThreeShapeLike {
  absarc(x: number, y: number, r: number, startAngle: number, endAngle: number, clockwise: boolean): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  closePath(): void;
}

export interface ThreeCurveLike {
  getPoint(t: number, optionalTarget?: ThreeVector3Like): ThreeVector3Like;
  getPoints(divisions?: number): ThreeVector3Like[];
}

export interface ThreeNamespace {
  SRGBColorSpace: unknown;
  NoColorSpace: unknown;
  RepeatWrapping: unknown;
  EquirectangularReflectionMapping: unknown;
  ACESFilmicToneMapping: unknown;
  DoubleSide: unknown;
  FrontSide: unknown;
  BackSide: unknown;
  AdditiveBlending: unknown;
  NormalBlending: unknown;
  Vector2: new (x?: number, y?: number) => ThreeVector2Like;
  Vector3: new (x?: number, y?: number, z?: number) => ThreeVector3Like;
  Matrix3: new () => ThreeMatrix3Like;
  Color: new (hex?: number) => ThreeColorLike;
  Scene: new () => ThreeSceneLike;
  Group: new () => ThreeObject3DLike;
  Mesh: new (geometry: ThreeGeometryLike, material: ThreeMaterialLike) => ThreeObject3DLike;
  Points: new (geometry: ThreeGeometryLike, material: ThreeMaterialLike) => ThreeObject3DLike;
  Line: new (geometry: ThreeGeometryLike, material: ThreeMaterialLike) => ThreeObject3DLike;
  LineLoop: new (geometry: ThreeGeometryLike, material: ThreeMaterialLike) => ThreeObject3DLike;
  LineSegments: new (geometry: ThreeGeometryLike, material: ThreeMaterialLike) => ThreeObject3DLike;
  CanvasTexture: new (canvas: HTMLCanvasElement) => ThreeTextureLike;
  PMREMGenerator: new (renderer: ThreeRendererLike) => ThreePMREMGeneratorLike;
  MeshStandardMaterial: new (params?: Record<string, unknown>) => ThreeMaterialLike;
  MeshPhysicalMaterial: new (params?: Record<string, unknown>) => ThreeMaterialLike;
  MeshBasicMaterial: new (params?: Record<string, unknown>) => ThreeMaterialLike;
  ShaderMaterial: new (params?: Record<string, unknown>) => ThreeMaterialLike;
  LineBasicMaterial: new (params?: Record<string, unknown>) => ThreeMaterialLike;
  LineDashedMaterial: new (params?: Record<string, unknown>) => ThreeMaterialLike;
  BufferGeometry: new () => ThreeGeometryLike;
  BufferAttribute: new (
    array: Float32Array | Uint16Array | Uint32Array,
    itemSize: number
  ) => ThreeBufferAttributeLike;
  Float32BufferAttribute: new (array: number[] | Float32Array, itemSize: number) => ThreeBufferAttributeLike;
  Shape: new () => ThreeShapeLike;
  ExtrudeGeometry: new (shapes: ThreeShapeLike, options?: Record<string, unknown>) => ThreeGeometryLike;
  LatheGeometry: new (
    points: ThreeVector2Like[],
    segments?: number,
    phiStart?: number,
    phiLength?: number
  ) => ThreeGeometryLike;
  OctahedronGeometry: new (radius?: number, detail?: number) => ThreeGeometryLike;
  EdgesGeometry: new (geometry: ThreeGeometryLike, thresholdAngle?: number) => ThreeGeometryLike;
  RingGeometry: new (
    innerRadius?: number,
    outerRadius?: number,
    thetaSegments?: number,
    phiSegments?: number,
    thetaStart?: number,
    thetaLength?: number
  ) => ThreeGeometryLike;
  PlaneGeometry: new (w?: number, h?: number) => ThreeGeometryLike;
  CircleGeometry: new (radius?: number, segments?: number) => ThreeGeometryLike;
  BoxGeometry: new (w?: number, h?: number, d?: number) => ThreeGeometryLike;
  SphereGeometry: new (
    radius?: number,
    widthSegments?: number,
    heightSegments?: number,
    phiStart?: number,
    phiLength?: number,
    thetaStart?: number,
    thetaLength?: number
  ) => ThreeGeometryLike;
  CylinderGeometry: new (
    radiusTop?: number,
    radiusBottom?: number,
    height?: number,
    radialSegments?: number,
    heightSegments?: number,
    openEnded?: boolean
  ) => ThreeGeometryLike;
  TorusGeometry: new (
    radius?: number,
    tube?: number,
    radialSegments?: number,
    tubularSegments?: number,
    arc?: number
  ) => ThreeGeometryLike;
  CatmullRomCurve3: new (points: ThreeVector3Like[]) => ThreeCurveLike;
  TubeGeometry: new (
    path: ThreeCurveLike,
    tubularSegments?: number,
    radius?: number,
    radialSegments?: number,
    closed?: boolean
  ) => ThreeGeometryLike;
  PerspectiveCamera: new (
    fov?: number,
    aspect?: number,
    near?: number,
    far?: number
  ) => ThreeCameraLike;
  DirectionalLight: new (color?: number, intensity?: number) => ThreeLightLike;
  HemisphereLight: new (
    skyColor?: number,
    groundColor?: number,
    intensity?: number
  ) => ThreeLightLike;
  PointLight: new (color?: number, intensity?: number, distance?: number, decay?: number) => ThreeLightLike;
  WebGLRenderer: new (params?: Record<string, unknown>) => ThreeRendererLike;
}

export interface ExplodedLayerAnchor {
  id: 'L1' | 'L2' | 'L3' | 'L4';
  node: ThreeObject3DLike;
  localOffset: [number, number, number];
}

export interface ProjectedLayerAnchor {
  id: 'L1' | 'L2' | 'L3' | 'L4';
  xPct: number;
  yPct: number;
}

export interface ExhibitHandle {
  root: ThreeObject3DLike;
  anchors: readonly ExplodedLayerAnchor[];
  pose(timeSec: number, explode: number): void;
}

export interface GalleryViewStats {
  renders?: number;
  index: number;
  split: boolean;
  turn?: number;
  ex?: number;
  mood?: string;
  triangles?: number;
  fallback?: boolean;
}

export interface GalleryView {
  c: HTMLCanvasElement | HTMLImageElement;
  live: boolean;
  period(): number;
  draw(t?: number, dt?: number): void;
  stats(): GalleryViewStats;
}

declare global {
  interface Window {
    instrumentCatalog?: readonly GalleryProject[];
    selectShopProject?: (idx: number, source?: string) => void;
    selectProject?: (idx: number, source?: string) => void;
    openShopProjectDetail?: (idx?: number) => void;
    triggerShopModalAction?: (actionId: string) => void;
    triggerProjectAction?: (actionId: string) => void;
    setProjectsShowcaseMode?: (mode: ShowcaseMode) => void;
    getProjectsShowcaseMode?: () => ShowcaseMode;
    initProjectsVfx?: () => void;
  }
}
