/**
 * Shared runtime state & types for ACT 04 (Perspective 3D WebGL2 Travel Atlas).
 */

import type { SiteLang } from '../../../data/site';
import type {
  FootprintStatus,
  GlobeGeoData,
  GlobeSubdivisionGroup,
  GlobeSubdivisionsData,
  LifeChinaProvinceFootprint,
  LifeCountryCatalog,
  LifeCountryFootprint,
  LifeTrip,
  LonLat,
} from '../../../data/footprints';

export type Vec3 = [number, number, number];
export type GlobeAtmosphere = 'day' | 'dusk' | 'night';
export type AtlasView = 'story' | 'index' | 'region';
export type AtlasTab = 'trips' | 'cities' | 'regions';
export type TourPhase = 'idle' | 'travel' | 'arrive' | 'done';
export type TourMode = 'tour' | 'solo';

export interface RingGeom {
  coords: number[];
  pole: boolean;
  a: number;
  b: number;
  c: number;
  d: number;
}

export interface PlaceItem {
  key: string;
  zh: string;
  en: string;
  short?: string;
  sub?: string;
  point: LonLat;
  v: Vec3 | null;
  parent: RegionItem;
  approx: boolean;
  status?: FootprintStatus;
  note?: { zh: string; en: string };
  period?: { zh: string; en: string };
  tripId?: string | null;
  parts?: Vec3[][] | null;
}

export interface RegionItem {
  key: string;
  kind: 'cn' | 'country';
  id: string;
  zh: string;
  en: string;
  short?: string;
  point: LonLat;
  v: Vec3;
  rings: RingGeom[];
  raw: number[][];
  detail?: GlobeSubdivisionGroup;
  cities: PlaceItem[];
  status?: FootprintStatus;
  note?: { zh: string; en: string };
  period?: { zh: string; en: string };
  tripId?: string | null;
  borders?: Vec3[][];
  boundCos?: number;
  lines?: Vec3[][];
}

export type PlaceOrRegion = PlaceItem | RegionItem;

export interface ArcSample {
  v: Vec3;
  h: number;
}

export interface TripRecord {
  t: LifeTrip;
  place?: PlaceOrRegion;
  a?: LonLat;
  b?: LonLat;
  start?: Vec3;
  end?: Vec3;
  arc?: number;
  at?: (u: number) => ArcSample;
  duration: number;
  pts: ArcSample[];
}

export interface ExtraLabel {
  zh: string;
  en: string;
  c: LonLat;
  v: Vec3;
  ocean?: boolean;
}

export interface ProjectedPt {
  x: number;
  y: number;
  fade: number;
}

export interface OverlayPin extends ProjectedPt {
  n: number;
  item: PlaceOrRegion;
  major: boolean;
  group: PlaceOrRegion[];
}

export interface ArcHit {
  item: TripRecord;
  segments: [ProjectedPt, ProjectedPt][];
}

export interface PickLabelBox {
  x: number;
  y: number;
  w: number;
  h: number;
  p: OverlayPin;
}

export type PickResult =
  | { kind: 'place'; item: PlaceOrRegion; group?: PlaceOrRegion[] }
  | { kind: 'trip'; item: TripRecord };

export interface CameraState {
  lon: number;
  lat: number;
  zoom: number;
}

export interface FlyState {
  start: number;
  dur: number;
  fromVec: Vec3;
  toVec: Vec3;
  fromZoom: number;
  toZoom: number;
  targetLon: number;
  targetLat: number;
}

export interface SavedAtlasSnapshot {
  cam: CameraState;
  index: number;
  phase: TourPhase;
  progress: number;
  hold: number;
  mode: TourMode;
  follow: boolean;
  playing: boolean;
  view: AtlasView;
  tab: AtlasTab;
  scroll: number;
  focused: Element | null;
  kind?: string;
  id?: string;
}

export interface StageDims {
  w: number;
  h: number;
  cx: number;
  cy: number;
  r: number;
  scale: number;
}

export interface LifeMemoryEditorContext {
  isNew?: boolean;
  tripId?: string | null;
  kind?: 'cn' | 'country';
  id?: string;
  nameZh?: string;
  nameEn?: string;
  cityZh?: string;
  cityEn?: string;
}

export interface GlobeEntityScaleState {
  zoomRatio: number;
  vehicleBase: number;
  chibiBase: number;
  vehicle: number;
  chibi: number;
  activeKind: 'vehicle' | 'chibi' | null;
  activeScale: number;
  transport: string | null;
  anchor: { x: number; y: number } | null;
}

export interface LifeAnimeArtAPI {
  drawAnimeVehicle(
    ctx: CanvasRenderingContext2D,
    type: string | undefined,
    x: number,
    y: number,
    angle: number,
    time: number,
    scale?: number,
    extras?: unknown
  ): void;
  drawAnimeChibi(
    ctx: CanvasRenderingContext2D,
    variant: number,
    x: number,
    y: number,
    scale: number,
    time: number,
    mood?: string
  ): void;
  drawOnMapChibiGathering(
    ctx: CanvasRenderingContext2D,
    trip: LifeTrip,
    destPt: [number, number],
    time: number,
    arriveElapsed: number,
    mode?: string,
    reducedMotion?: boolean,
    opts?: {
      scale?: number;
      showBanner?: boolean;
      showEmote?: boolean;
      showAmbient?: boolean;
      showRipple?: boolean;
      noClamp?: boolean;
      bounds?: { minX?: number; maxX?: number; minY?: number; maxY?: number };
    }
  ): void;
  getTripPeopleCount(trip: LifeTrip | null | undefined): number;
  normalizeTransport(raw: unknown): 'plane' | 'hsr' | 'train' | 'car' | 'ship' | 'bike';
}

export interface GlobeStateSnapshot {
  render: string;
  ready: boolean;
  lost: boolean;
  visible: boolean;
  active: boolean;
  rendering: boolean;
  frames: number;
  cam: CameraState;
  index: number;
  tripId: string | null;
  view: AtlasView;
  playing: boolean;
  phase: TourPhase;
  mode: TourMode;
  follow: boolean;
  speed: number;
  night: boolean;
  atmosphere: string;
  lang: SiteLang;
  counts: {
    trips: number;
    regions: number;
    places: number;
    hubs: number;
    gallery: number;
    reels: number;
  };
  current: { kind: 'cn' | 'country'; id: string; zh: string } | null;
  city: { zh: string; en: string; point: LonLat } | null;
  hasSaved: boolean;
  entityScale: GlobeEntityScaleState;
}

export interface GlobeRuntime {
  root: HTMLElement;
  stage: HTMLElement;
  canvas: HTMLCanvasElement;
  topcoat: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  geo: GlobeGeoData | null;
  subdivisions: GlobeSubdivisionsData | null;
  hubs: Record<string, LonLat>;
  motion: MediaQueryList;
  home: CameraState;
  cam: CameraState;
  dims: StageDims;
  R: number;
  F: number;
  east: Vec3;
  north: Vec3;
  look: Vec3;
  night: boolean;
  initialized: boolean;
  dataReady: boolean;
  active: boolean;
  visible: boolean;
  ready: boolean;
  lost: boolean;
  rendering: boolean;
  loading: boolean;
  gen: number;
  gl: WebGL2RenderingContext | null;
  uniforms: Record<string, WebGLUniformLocation | null>;
  reliefImg: HTMLImageElement | null;
  cloudImg: HTMLImageElement | null;
  trips: LifeTrip[];
  records: TripRecord[];
  places: PlaceItem[];
  regions: RegionItem[];
  extras: ExtraLabel[];
  overlayPins: OverlayPin[];
  arcHits: ArcHit[];
  pickLabels: PickLabelBox[];
  lang: SiteLang;
  index: number;
  playing: boolean;
  speed: number;
  follow: boolean;
  phase: TourPhase;
  mode: TourMode;
  progress: number;
  hold: number;
  animTime: number;
  view: AtlasView;
  current: RegionItem | null;
  city: PlaceItem | null;
  tab: AtlasTab;
  saved: SavedAtlasSnapshot | null;
  bookmark: Element | null;
  localAudio: boolean;
  fly: FlyState | null;
  frame: number;
  last: number;
  frames: number;
  dxdt: number;
  dydt: number;
  quality: number;
  hover: PickResult | null;
  dirty: boolean;
  chosenArt: string;
  entry: boolean;
  atmosphereForced: boolean;
  prefs: Map<string, FootprintStatus>;
  entityScale: GlobeEntityScaleState;
  // Cross-module callbacks populated during assembly
  go: (target: Partial<CameraState>, ms?: number) => void;
  request: () => void;
  stopLoop: () => void;
  hideHover: () => void;
  controls: () => void;
  story: () => void;
  panel: (which: AtlasView) => void;
  directory: (next: AtlasTab, reset?: boolean) => void;
  regionPanel: () => void;
  stats: () => void;
  search: () => void;
  leave: (silent?: boolean) => void;
  visit: (place: PlaceOrRegion | null | undefined, restoreFocus?: boolean) => void;
  selectTrip: (i: number, replay?: boolean, solo?: boolean) => boolean;
  step: (n: number) => void;
  toggle: () => boolean;
  setLang: (v: SiteLang) => void;
  syncSound: () => void;
  toggleLit: () => void;
  media: (action: 'add' | 'edit' | 'photo' | 'story') => void;
  refresh: (list?: LifeTrip[]) => void;
  startSurface: () => Promise<void>;
  resize: () => void;
  fallback: (reason?: string) => void;
  paint: () => void;
  pick: (x: number, y: number, touch?: boolean) => PickResult | null;
  syncAtmosphere: () => void;
}

declare global {
  interface Window {
    LIFE_TRIPS?: LifeTrip[];
    LIFE_FAMOUS_CITIES?: Record<string, LifeCountryCatalog>;
    LIFE_COUNTRY_FOOTPRINTS?: Record<string, LifeCountryFootprint>;
    LIFE_CHINA_FOOTPRINTS?: Record<string, LifeChinaProvinceFootprint>;
    LIFE_BUILD_SCENE_SVG?: (sceneKey: string, stampText?: string) => string;
    LIFE_GLOBE_GEO?: GlobeGeoData;
    LIFE_MAP_DATA?: GlobeGeoData & GlobeSubdivisionsData;
    LifeAnimeArt?: LifeAnimeArtAPI;
    initLifeMap?: () => void;
    setLifeMapViewMode?: () => '3d';
    getLifeMapViewMode?: () => '3d';
    handleLifeResidencePill?: (hub?: string, code?: string) => void;
    openLifeRegionDetail?: (kind: 'cn' | 'country', id: string, cityZh?: string) => void;
    toggleLifeMapSound?: () => boolean;
    toggleLifeSubFootprint?: () => void;
    setLifeAtmosphere?: (mood: GlobeAtmosphere) => void;
    refreshLifeMapAfterEdit?: (savedTrip?: LifeTrip) => void;
    refreshLifeAnimeTrips?: () => void;
    playLifeSoundCue?: () => void;
    playSingleLifeTrip?: (tripId: string) => void;
    openLifeTripShowcase?: (tripId?: string, initialTab?: 'story' | 'video' | 'edit') => void;
    openLifeMemoryEditor?: (ctx?: LifeMemoryEditorContext) => void;
    openLifeLightbox?: (tripId?: string, photoIdx?: number) => void;
    setLifeMediaLang?: (lang: SiteLang) => void;
    findLifeTripForTarget?: (kind: 'cn' | 'country', id: string, cityZh?: string) => LifeTrip | null;
    __LIFE_GLOBE_STATE__?: () => GlobeStateSnapshot;
    initAnimeJourney?: () => void;
  }
}
