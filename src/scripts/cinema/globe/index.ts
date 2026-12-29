/**
 * ACT 04: Perspective 3D WebGL2 Travel Atlas — Chapter Orchestrator
 *
 * Exports `initGlobeChapter(): void`:
 * - Hydrates typed footprint data onto `window.*` compatibility registries
 * - Lazily fetches `data/globe/geo.json` & `data/globe/subdivisions.json` and
 *   `assets/globe/{terrain,veil}.webp` ONLY via `onChapterApproach('sec-life')`
 *   (zero eager download on Act 00 opening)
 * - Registers all Phase 1 contract window APIs (`__LIFE_GLOBE_STATE__`,
 *   `setLifeMapLang`, `setLifeAtmosphere`, `openLifeTripShowcase`, etc.)
 * - Keeps bilingual, atmosphere/mood, and master sound synced with shared cinema store
 */

import {
  GLOBE_HUBS,
  LIFE_CHINA_FOOTPRINTS,
  LIFE_COUNTRY_FOOTPRINTS,
  LIFE_FAMOUS_CITIES,
  LIFE_TRIPS,
  buildSceneSvg,
  type GlobeGeoData,
  type GlobeSubdivisionsData,
  type LifeTrip,
} from '../../../data/footprints';
import { ASSET_MANIFEST, type SiteLang } from '../../../data/site';
import { fetchJsonOnce } from '../../../lib/assets';
import { getSiteLang, onChapterApproach, subscribeLang } from '../store';
import { LifeAnimeArt } from './anime-art';
import {
  byId,
  catalog,
  cue,
  dataBy,
  tagSaved,
  txt,
  valid,
} from './geo';
import { attachGlobeInteraction } from './interact';
import { registerGlobeModalGlobals, setLifeMediaLang } from './modals';
import { attachGlobeRenderer } from './render';
import type { GlobeAtmosphere, GlobeRuntime, GlobeStateSnapshot } from './types';
import { attachGlobeUI } from './ui';

let globeInitialized = false;

export function initGlobeChapter(): void {
  if (globeInitialized || typeof window === 'undefined' || typeof document === 'undefined') return;

  const root = byId('sec-life');
  const stage = byId('life-globe-stage');
  const canvas = byId('life-globe-canvas') as HTMLCanvasElement | null;
  const topcoat = byId('fa-overlay') as HTMLCanvasElement | null;
  if (!root || !stage || !canvas || !topcoat) return;

  const ctx = topcoat.getContext('2d');
  if (!ctx) return;

  globeInitialized = true;

  // Hydrate shared read-only / mutable registries expected by modals & cross-chapter hooks
  if (!window.LIFE_TRIPS) window.LIFE_TRIPS = LIFE_TRIPS;
  if (!window.LIFE_FAMOUS_CITIES) window.LIFE_FAMOUS_CITIES = LIFE_FAMOUS_CITIES;
  if (!window.LIFE_COUNTRY_FOOTPRINTS) window.LIFE_COUNTRY_FOOTPRINTS = LIFE_COUNTRY_FOOTPRINTS;
  if (!window.LIFE_CHINA_FOOTPRINTS) window.LIFE_CHINA_FOOTPRINTS = LIFE_CHINA_FOOTPRINTS;
  if (!window.LIFE_BUILD_SCENE_SVG) window.LIFE_BUILD_SCENE_SVG = buildSceneSvg;
  window.LifeAnimeArt = LifeAnimeArt;

  registerGlobeModalGlobals();

  const home = { lon: 109, lat: 31, zoom: 1 };
  const initialLang: SiteLang = getSiteLang();
  const motion =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : ({ matches: false } as MediaQueryList);

  const noop = () => {};
  const rt: GlobeRuntime = {
    root,
    stage,
    canvas,
    topcoat,
    ctx,
    geo: window.LIFE_GLOBE_GEO ?? null,
    subdivisions: null,
    hubs: { ...GLOBE_HUBS },
    motion,
    home,
    cam: { ...home },
    dims: { w: 0, h: 0, cx: 0, cy: 0, r: 0, scale: 1 },
    R: 0,
    F: 0,
    east: [1, 0, 0],
    north: [0, 1, 0],
    look: [0, 0, 1],
    night: false,
    initialized: false,
    dataReady: false,
    active: !document.hidden,
    visible: false,
    ready: false,
    lost: false,
    rendering: false,
    loading: false,
    gen: 0,
    gl: null,
    uniforms: {},
    reliefImg: null,
    cloudImg: null,
    trips: window.LIFE_TRIPS,
    records: [],
    places: [],
    regions: [],
    extras: [],
    overlayPins: [],
    arcHits: [],
    pickLabels: [],
    lang: initialLang,
    index: Math.max(0, window.LIFE_TRIPS.length - 1),
    playing: false,
    speed: 1,
    follow: true,
    phase: 'idle',
    mode: 'tour',
    progress: 0,
    hold: 0,
    animTime: 0,
    view: 'story',
    current: null,
    city: null,
    tab: 'trips',
    saved: null,
    bookmark: null,
    localAudio: true,
    fly: null,
    frame: 0,
    last: 0,
    frames: 0,
    dxdt: 0,
    dydt: 0,
    quality: 1,
    hover: null,
    dirty: true,
    chosenArt: '',
    entry: true,
    atmosphereForced: false,
    prefs: new Map(),
    entityScale: {
      zoomRatio: 1,
      vehicleBase: 0.58,
      chibiBase: 0.58,
      vehicle: 0.58,
      chibi: 0.58,
      activeKind: null,
      activeScale: 0,
      transport: null,
      anchor: null,
    },
    go: noop,
    request: noop,
    stopLoop: noop,
    hideHover: noop,
    controls: noop,
    story: noop,
    panel: noop,
    directory: noop,
    regionPanel: noop,
    stats: noop,
    search: noop,
    leave: noop,
    visit: noop,
    selectTrip: () => false,
    step: noop,
    toggle: () => false,
    setLang: noop,
    syncSound: noop,
    toggleLit: noop,
    media: noop,
    refresh: noop,
    startSurface: async () => {},
    resize: noop,
    fallback: noop,
    paint: noop,
    pick: () => null,
    syncAtmosphere: noop,
  };

  let dataPromise: Promise<void> | null = null;

  function ensureDataReady(): Promise<void> {
    if (rt.dataReady) return Promise.resolve();
    if (dataPromise) return dataPromise;

    dataPromise = Promise.all([
      fetchJsonOnce<GlobeGeoData>(ASSET_MANIFEST.globe.geoJson),
      fetchJsonOnce<GlobeSubdivisionsData>(ASSET_MANIFEST.globe.subdivisionsJson),
    ])
      .then(([geo, subdivisions]) => {
        rt.geo = geo;
        rt.subdivisions = subdivisions;
        rt.hubs = { ...GLOBE_HUBS, ...(geo.hubs || {}) };
        window.LIFE_GLOBE_GEO = geo;
        window.LIFE_MAP_DATA = { ...geo, ...subdivisions };
        rt.dataReady = true;
        catalog(rt);
        rt.stats();
        rt.story();
        rt.controls();
        if (rt.view === 'index') rt.search();
        if (rt.view === 'region' && rt.current) rt.regionPanel();
        rt.dirty = true;
        rt.resize();
      })
      .catch((err) => {
        console.warn('[globe] lazy geo/subdivision fetch failed:', err);
        dataPromise = null;
        if (!rt.ready) rt.fallback('data-load-failed');
      });

    return dataPromise;
  }

  attachGlobeRenderer(rt);
  attachGlobeUI(rt);
  attachGlobeInteraction(rt, ensureDataReady);

  // Initial synchronous text/catalog wiring (without fetching remote JSON or WebGL textures)
  rt.initialized = true;
  catalog(rt);
  rt.index = Math.max(0, rt.trips.length - 1);
  rt.syncAtmosphere();
  rt.setLang(initialLang);

  const rect = root.getBoundingClientRect();
  rt.visible = rect.bottom > -80 && rect.top < window.innerHeight + 80;
  root.classList.toggle('is-offscreen', !rt.visible);
  rt.resize();

  // Warm heavy JSON + 5400x2700 WebP textures strictly on chapter approach or immediate visibility
  onChapterApproach('sec-life', () => {
    void ensureDataReady().then(() => {
      if (rt.visible && !rt.ready && !rt.lost) {
        void rt.startSurface();
      }
    });
  });

  if (rt.visible) {
    void ensureDataReady().then(() => {
      if (rt.visible && !rt.ready && !rt.lost) void rt.startSurface();
    });
  }

  // Subscribe to global cinema language changes
  subscribeLang((lang) => {
    rt.setLang(lang);
    setLifeMediaLang(lang);
  });

  // Register complete Phase 1 contract window APIs
  window.initLifeMap = () => {
    void ensureDataReady().then(() => {
      if (!rt.ready && !rt.lost) void rt.startSurface();
    });
  };
  window.initAnimeJourney = () => {};
  window.syncLifeAnimeVisibility = () => {
    const r = root.getBoundingClientRect();
    const isSoloHidden =
      document.body.classList.contains('standalone-mode') &&
      !root.classList.contains('standalone-active');
    const vis = !isSoloHidden && r.bottom > -80 && r.top < window.innerHeight + 80;
    if (vis !== rt.visible) {
      rt.visible = vis;
      root.classList.toggle('is-offscreen', !rt.visible);
      if (!rt.visible) {
        rt.stopLoop();
        rt.hideHover();
      } else {
        rt.resize();
        if (!rt.ready && !rt.lost) void ensureDataReady().then(() => rt.startSurface());
        else rt.request();
      }
    }
  };
  window.setLifeMapViewMode = () => '3d';
  window.getLifeMapViewMode = () => '3d';
  window.handleLifeResidencePill = (_hub?: string, code?: string) => {
    void ensureDataReady().then(() => {
      const r = dataBy(rt, 'cn', String(code || ''));
      const p = r?.cities?.[0] || r;
      if (p) rt.visit(p);
    });
  };
  window.openLifeRegionDetail = (kind: 'cn' | 'country', id: string, cityZh?: string) => {
    void ensureDataReady().then(() => {
      const r = dataBy(rt, kind, id);
      const p = (cityZh && r?.cities.find((c) => c.zh === cityZh || c.en === cityZh)) || r;
      if (p) rt.visit(p);
    });
  };
  window.closeLifeDetailModal = () => {
    if (rt.view !== 'story' || rt.saved) rt.leave();
  };
  window.toggleLifeMapSound = () => {
    rt.localAudio = !rt.localAudio;
    rt.syncSound();
    cue(rt);
    return rt.localAudio;
  };
  window.toggleLifeSubFootprint = () => rt.toggleLit();
  window.setLifeMapLang = (lang: SiteLang) => {
    rt.setLang(lang);
    setLifeMediaLang(lang);
  };
  window.setLifeAtmosphere = (m: GlobeAtmosphere) => {
    if (m !== 'day' && m !== 'dusk' && m !== 'night') return;
    rt.atmosphereForced = true;
    root.dataset.atmosphere = m;
    rt.syncAtmosphere();
  };
  window.refreshLifeMapAfterEdit = (savedTrip?: LifeTrip) => {
    if (savedTrip) {
      const hasA = valid(savedTrip.fromLonLat) || valid(savedTrip.fromHub ? rt.hubs[savedTrip.fromHub] : null);
      const hasB = valid(savedTrip.toLonLat) || valid(savedTrip.toHub ? rt.hubs[savedTrip.toHub] : null);
      if (!hasA || !hasB) {
        tagSaved(rt, savedTrip, txt(rt.lang, savedTrip.origin), txt(rt.lang, savedTrip.destination), {
          kind: savedTrip.targetKind,
          id: savedTrip.targetId,
          cityZh: savedTrip.targetCityZh,
        });
      }
    }
    rt.refresh(window.LIFE_TRIPS);
    if (savedTrip) {
      const idx = rt.trips.findIndex((t) => t.id === savedTrip.id);
      if (idx >= 0) rt.selectTrip(idx, false, true);
    }
  };
  window.refreshLifeAnimeTrips = () => rt.refresh(window.LIFE_TRIPS);
  window.playSingleLifeTrip = (tripId: string) => {
    const idx = rt.trips.findIndex((t) => t.id === tripId);
    if (idx >= 0) rt.selectTrip(idx, true, true);
  };
  window.playLifeSoundCue = () => cue(rt);

  window.__LIFE_GLOBE_STATE__ = (): GlobeStateSnapshot => ({
    render: root.dataset.render || 'init',
    ready: rt.ready,
    lost: rt.lost,
    visible: rt.visible,
    active: rt.active,
    rendering: Boolean(rt.rendering || rt.frame || rt.fly || rt.playing),
    frames: rt.frames,
    cam: {
      lon: Number(rt.cam.lon.toFixed(3)),
      lat: Number(rt.cam.lat.toFixed(3)),
      zoom: Number(rt.cam.zoom.toFixed(3)),
    },
    index: rt.index,
    tripId: rt.trips[rt.index]?.id || null,
    view: rt.view,
    playing: rt.playing,
    phase: rt.phase,
    mode: rt.mode,
    follow: rt.follow,
    speed: rt.speed,
    night: rt.night,
    atmosphere: root.dataset.atmosphere || 'day',
    lang: rt.lang,
    counts: {
      trips: rt.trips.length,
      regions: rt.regions.length,
      places: rt.places.length,
      hubs: Object.keys(rt.hubs).length,
      gallery: rt.trips.reduce((a, t) => a + (t.gallery?.length || 0), 0),
      reels: rt.trips.filter((t) => t.videoReel).length,
    },
    current: rt.current
      ? { kind: rt.current.kind, id: rt.current.id, zh: rt.current.zh }
      : null,
    city: rt.city ? { zh: rt.city.zh, en: rt.city.en, point: rt.city.point } : null,
    hasSaved: Boolean(rt.saved),
    entityScale: {
      zoomRatio: Number(rt.entityScale.zoomRatio.toFixed(4)),
      vehicleBase: Number(rt.entityScale.vehicleBase.toFixed(4)),
      chibiBase: Number(rt.entityScale.chibiBase.toFixed(4)),
      vehicle: Number(rt.entityScale.vehicle.toFixed(4)),
      chibi: Number(rt.entityScale.chibi.toFixed(4)),
      activeKind: rt.entityScale.activeKind,
      activeScale: Number(rt.entityScale.activeScale.toFixed(4)),
      transport: rt.entityScale.transport,
      anchor: rt.entityScale.anchor ? { ...rt.entityScale.anchor } : null,
    },
  });
}
