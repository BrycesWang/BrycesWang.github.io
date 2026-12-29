/**
 * ACT 04: Spherical geometry, exact perspective projection (D = 4.2 matching surface.glsl),
 * great-circle slerp trajectories, antimeridian/polar polygon hit testing,
 * subdivision boundary unprojection, and full footprint catalog indexing.
 */

import {
  EXTRA_COUNTRY_CITIES,
  LIFE_CHINA_FOOTPRINTS,
  LIFE_COUNTRY_FOOTPRINTS,
  LIFE_FAMOUS_CITIES,
  type FootprintStatus,
  type GlobeSubdivisionGroup,
  type LifeTrip,
  type LonLat,
} from '../../../data/footprints';
import type { SiteLang } from '../../../data/site';
import { getMasterMuted } from '../store';
import type {
  GlobeRuntime,
  PlaceItem,
  PlaceOrRegion,
  ProjectedPt,
  RegionItem,
  RingGeom,
  Vec3,
} from './types';

export const D = 4.2;
export const RAD = Math.PI / 180;
export const DEG = 1 / RAD;
export const TAU = 2 * Math.PI;

export const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
export const wrap = (a: number): number => (((a + 180) % 360) + 360) % 360 - 180;
export const lin = (a: number, b: number, t: number): number => a + (b - a) * t;

export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const norm = (v: Vec3): Vec3 => {
  const l = Math.hypot(v[0], v[1], v[2]);
  return l ? [v[0] / l, v[1] / l, v[2] / l] : [0, 0, 1];
};

export const unit = ([x, y]: LonLat): Vec3 => [
  Math.sin(x * RAD) * Math.cos(y * RAD),
  Math.sin(y * RAD),
  Math.cos(x * RAD) * Math.cos(y * RAD),
];

export const toLL = (v: Vec3): LonLat => [
  Math.atan2(v[0], v[2]) * DEG,
  Math.asin(clamp(v[1], -1, 1)) * DEG,
];

export const arcLength = (a: Vec3, b: Vec3): number => Math.acos(clamp(dot(a, b), -1, 1));

export function slerp(a: Vec3, b: Vec3, t: number): Vec3 {
  const w = arcLength(a, b);
  if (w < 1e-7) return [a[0], a[1], a[2]];
  if (Math.PI - w < 1e-6) {
    const h = norm(cross(a, Math.abs(a[1]) > 0.85 ? [0, 0, 1] : [0, 1, 0]));
    return [
      a[0] * Math.cos(w * t) + h[0] * Math.sin(w * t),
      a[1] * Math.cos(w * t) + h[1] * Math.sin(w * t),
      a[2] * Math.cos(w * t) + h[2] * Math.sin(w * t),
    ];
  }
  const z = Math.sin(w);
  const k = Math.sin((1 - t) * w) / z;
  const l = Math.sin(t * w) / z;
  return [a[0] * k + b[0] * l, a[1] * k + b[1] * l, a[2] * k + b[2] * l];
}

export function valid(p: unknown): p is LonLat {
  return (
    Array.isArray(p) &&
    p.length === 2 &&
    Number.isFinite(p[0]) &&
    Number.isFinite(p[1]) &&
    Math.abs(p[1]) <= 90
  );
}

export const byId = (id: string): HTMLElement | null => document.getElementById(id);

export const tr = (lang: SiteLang, zh: string, en: string): string => (lang === 'en' ? en : zh);

export function txt(
  lang: SiteLang,
  o: string | { zh?: string; en?: string } | null | undefined
): string {
  if (typeof o === 'string') return o;
  if (!o) return '';
  return o[lang] || o.zh || o.en || '';
}

export const num = (n: number): string => String(n).padStart(2, '0');

export const esc = (s: unknown): string =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] || c
  );

export const labelName = (lang: SiteLang, o: PlaceOrRegion | null | undefined): string =>
  o ? tr(lang, o.zh, o.en || o.zh) : '';

export const shortName = (lang: SiteLang, o: PlaceOrRegion | null | undefined): string =>
  o ? tr(lang, o.short || o.zh.replace(/市$/, ''), o.en || o.zh) : '';

export const getStatus = (
  rt: GlobeRuntime,
  o: PlaceOrRegion | null | undefined
): FootprintStatus => (o ? rt.prefs.get(o.key) ?? o.status ?? 'idle' : 'idle');

export const stateName = (lang: SiteLang, s: FootprintStatus): string =>
  ({
    current: tr(lang, '现居', 'Home'),
    past: tr(lang, '曾居', 'Former home'),
    visited: tr(lang, '到访', 'Visited'),
    idle: tr(lang, '未到访', 'Unvisited'),
  })[s] || '';

export const coord = ([lon, lat]: LonLat): string =>
  `${Math.abs(lat).toFixed(2)}°${lat < 0 ? 'S' : 'N'}  ${Math.abs(lon).toFixed(2)}°${lon < 0 ? 'W' : 'E'}`;

export function cue(rt: GlobeRuntime): void {
  const globalMuted =
    getMasterMuted() || Boolean(byId('btn-global-sound')?.classList.contains('is-muted'));
  if (rt.localAudio && !globalMuted) {
    window.HomeRoomAudio?.playPageFlip?.();
  }
}

export function dataBy(
  rt: GlobeRuntime,
  kind: 'cn' | 'country' | string,
  id: string | number
): RegionItem | undefined {
  return rt.regions.find((o) => o.kind === kind && o.id === String(id));
}

export function cityMatch(a: PlaceItem, b: LifeTrip): boolean {
  return a.zh === b.targetCityZh || Boolean(a.en && a.en === b.targetCityEn);
}

export function isPlaceItem(o: PlaceOrRegion): o is PlaceItem {
  return 'parent' in o;
}

export function basis(rt: GlobeRuntime): void {
  rt.look = unit([rt.cam.lon, rt.cam.lat]);
  rt.east = [Math.cos(rt.cam.lon * RAD), 0, -Math.sin(rt.cam.lon * RAD)];
  rt.north = cross(rt.look, rt.east);
  rt.R = rt.dims.r * rt.cam.zoom;
  rt.F = rt.R * Math.sqrt(D * D - 1);
}

export function project(rt: GlobeRuntime, v: Vec3, alt = 0): ProjectedPt | null {
  const k = 1 + alt;
  const z = dot(v, rt.look) * k;
  const depth = D - z;
  if (alt <= 0 && z <= 1 / D) return null;
  const a = (rt.F * k) / depth;
  const x = dot(v, rt.east) * a;
  const y = dot(v, rt.north) * a;
  if (alt > 0 && z < 1 / D && x * x + y * y < rt.R * rt.R) return null;
  return {
    x: rt.dims.cx + x,
    y: rt.dims.cy - y,
    fade: clamp((z - 1 / D) * 6 + (alt > 0 ? 0.5 : 0), 0, 1),
  };
}

export function intersect(rt: GlobeRuntime, x: number, y: number): LonLat | null {
  const u = (x - rt.dims.cx) / rt.F;
  const v = (rt.dims.cy - y) / rt.F;
  const q = 1 + u * u + v * v;
  const h = D * D - q * (D * D - 1);
  if (h < 0) return null;
  const d = (D - Math.sqrt(Math.max(0, h))) / q;
  return toLL([
    rt.look[0] * (D - d) + (u * rt.east[0] + v * rt.north[0]) * d,
    rt.look[1] * (D - d) + (u * rt.east[1] + v * rt.north[1]) * d,
    rt.look[2] * (D - d) + (u * rt.east[2] + v * rt.north[2]) * d,
  ]);
}

const polar = (x: number, y: number): [number, number] => [
  (y + 90) * Math.cos(x * RAD),
  (y + 90) * Math.sin(x * RAD),
];

export function ring(raw: number[], pole = false): RingGeom {
  const coords: number[] = [];
  let a = Infinity;
  let b = -Infinity;
  let c = Infinity;
  let d = -Infinity;
  let prev = raw[0] ?? 0;
  for (let i = 0; i < raw.length; i += 2) {
    let x = prev + wrap(raw[i] - prev);
    let y = raw[i + 1];
    prev = x;
    if (pole) [x, y] = polar(x, y);
    a = Math.min(a, x);
    b = Math.max(b, x);
    c = Math.min(c, y);
    d = Math.max(d, y);
    coords.push(x, y);
  }
  return { coords, pole, a, b, c, d };
}

export function inside(r: RingGeom, lon: number, lat: number): boolean {
  let [x, y] = r.pole ? polar(lon, lat) : [lon, lat];
  if (y < r.c || y > r.d) return false;
  if (!r.pole) x += Math.round(((r.a + r.b) / 2 - x) / 360) * 360;
  if (x < r.a || x > r.b) return false;
  let hit = false;
  const p = r.coords;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    if (p[i + 1] > y !== p[j + 1] > y && x < ((p[j] - p[i]) * (y - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) {
      hit = !hit;
    }
  }
  return hit;
}

export function hitGeo(rt: GlobeRuntime, lon: number, lat: number): RegionItem | null {
  return rt.regions.find((o) => o.rings.some((r) => inside(r, lon, lat))) || null;
}

export function inverter(group: GlobeSubdivisionGroup): (pt: [number, number]) => LonLat {
  const [w, h] = group.vb;
  const [l, r, b, t, k] = group.b;
  const p = group.isMunicipality ? 42 : 34;
  const s = Math.min((w - 2 * p) / ((r - l) * k), (h - 2 * p) / (t - b));
  return ([x, y]) => [(x - w / 2) / s / k + (l + r) / 2, (h / 2 - y) / s + (b + t) / 2];
}

export function shapeLines(group: GlobeSubdivisionGroup, only?: string): Vec3[][] {
  const inverse = inverter(group);
  const res: Vec3[][] = [];
  for (const sub of group.sub) {
    if (only && only !== sub.zh && only !== sub.en) continue;
    for (const path of sub.d.split('M').slice(1)) {
      const pts = path.match(/-?[\d.]+/g)?.map(Number) || [];
      const line: Vec3[] = [];
      for (let i = 0; i < pts.length - 1; i += 2) {
        line.push(unit(inverse([pts[i], pts[i + 1]])));
      }
      if (line.length > 1) {
        line.push(line[0]);
        res.push(line);
      }
    }
  }
  return res;
}

export function catalog(rt: GlobeRuntime): void {
  const G = rt.geo;
  const M = rt.subdivisions;
  const H = rt.hubs;
  rt.regions = [];
  rt.places = [];

  if (G) {
    for (const kind of ['cn', 'country'] as const) {
      const cn = kind === 'cn';
      const list = cn ? G.chinaProvs : G.countries;
      for (const g of list) {
        const cnMap = window.LIFE_CHINA_FOOTPRINTS || LIFE_CHINA_FOOTPRINTS;
        const countryMap = window.LIFE_COUNTRY_FOOTPRINTS || LIFE_COUNTRY_FOOTPRINTS;
        const fCn = cn ? cnMap[g.id] : undefined;
        const fCountry = cn ? undefined : countryMap[g.id];
        const detail = M ? (cn ? M.chinaCities[g.id] : M.worldDetails[g.id]) : undefined;
        const key = `${kind}-${g.id}${g.id === '000' ? `-${g.en}` : ''}`;

        const o: RegionItem = {
          key,
          kind,
          id: g.id,
          zh: g.zh,
          en: g.en,
          short: g.short,
          point: g.c,
          v: unit(g.c),
          rings: g.r.map((r, i) => ring(r, g.id === '010' && i === 0)),
          raw: g.r,
          detail,
          cities: [],
          status: cn ? fCn?.status : fCountry?.status,
          note: cn ? fCn?.note : fCountry?.note,
          period: cn ? fCn?.period : fCountry?.period,
          tripId: cn ? fCn?.tripId : fCountry?.tripId,
        };
        rt.regions.push(o);

        const add = (
          z: string | undefined,
          e: string | null | undefined,
          c: Partial<PlaceItem>,
          p: LonLat,
          approx = false
        ) => {
          if (
            !z ||
            o.cities.some((s) => s.zh === z || (Boolean(e) && s.en.toLowerCase() === e!.toLowerCase()))
          ) {
            return;
          }
          const row: PlaceItem = {
            ...c,
            zh: z,
            en: e || z,
            point: p,
            v: valid(p) ? unit(p) : null,
            parent: o,
            key: `${key}-${z}`,
            approx,
          };
          o.cities.push(row);
          rt.places.push(row);
        };

        if (cn && detail) {
          const from = inverter(detail);
          const directLookup: Record<string, LonLat | undefined> = {
            苏州市: H.suzhou,
            乌鲁木齐市: H.urumqi,
            深圳市: H.shenzhen,
            重庆市: H.chongqing,
            哈尔滨市: H.harbin,
            三亚市: H.sanya,
          };
          for (const s of detail.sub) {
            const c = fCn?.cities?.[s.zh] || {};
            const t = rt.trips.find((x) => x.targetId === g.id && s.zh === x.targetCityZh);
            const alt = rt.trips
              .flatMap((x) => x.alsoTargets || [])
              .find((x) => x.id === g.id && s.zh === x.cityZh);
            const direct =
              (t && (t.toLonLat || (t.toHub ? H[t.toHub] : undefined))) || directLookup[s.zh];
            add(
              s.zh,
              t?.targetCityEn || alt?.cityEn || s.en || (detail.isMunicipality ? g.en : null),
              c,
              direct || from(s.c),
              !direct
            );
          }
        } else {
          const famous = (window.LIFE_FAMOUS_CITIES || LIFE_FAMOUS_CITIES)[g.id] || [];
          const combined = [
            ...(fCountry?.cities || []),
            ...famous,
            ...(EXTRA_COUNTRY_CITIES[g.id] || []),
          ];
          for (const c of combined) {
            const nameZh = 'nameZh' in c ? String(c.nameZh ?? '') : String(c.name ?? '');
            const nameEn = 'nameEn' in c ? (c.nameEn ? String(c.nameEn) : null) : (c.en ? String(c.en) : null);
            add(nameZh, nameEn, c as Partial<PlaceItem>, [c.lon, c.lat]);
          }
        }

        for (const t of rt.trips) {
          if (t.targetKind === kind && t.targetId === g.id) {
            const p = o.cities.find((c) => cityMatch(c, t));
            if (p) {
              p.tripId = t.id;
              if (!p.status || p.status === 'idle') p.status = 'visited';
            }
          }
          for (const at of t.alsoTargets || []) {
            if (at.kind === kind && String(at.id) === g.id) {
              if (!o.tripId) o.tripId = t.id;
              const p = o.cities.find((c) => c.zh === at.cityZh || (at.cityEn && c.en === at.cityEn));
              if (p) {
                if (!p.tripId) p.tripId = t.id;
                if (!p.status || p.status === 'idle') p.status = 'visited';
              }
            }
          }
        }
      }
    }

    rt.extras = [
      ...G.oceans.map((v) => ({ ...v, ocean: true })),
      ...G.continents,
    ].map((o) => ({ ...o, v: unit(o.c) }));
  }

  rt.records = rt.trips.map((t) => {
    const a = t.fromLonLat || (t.fromHub ? H[t.fromHub] : undefined);
    const b = t.toLonLat || (t.toHub ? H[t.toHub] : undefined);
    const r = dataBy(rt, t.targetKind, t.targetId);
    const place: PlaceOrRegion | undefined = r?.cities.find((c) => cityMatch(c, t)) || r;
    if (!valid(a) || !valid(b) || t.unmapped) {
      return { t, place, pts: [], duration: 4 };
    }
    const start = unit(a);
    const end = unit(b);
    const arc = arcLength(start, end);
    const height = clamp(arc * 0.105, 0.002, 0.145);
    const at = (u: number) => ({ v: slerp(start, end, u), h: Math.sin(u * Math.PI) * height });
    const n = Math.ceil(arc * 112) + 48;
    return {
      t,
      place,
      a,
      b,
      start,
      end,
      arc,
      at,
      duration: 3.35 + arc * 1.65,
      pts: Array.from({ length: n + 1 }, (_, i) => at(i / n)),
    };
  });
}

export function resolveWrittenPlace(
  rt: GlobeRuntime,
  s: string,
  c: { kind?: 'cn' | 'country'; id?: string; cityZh?: string } = {}
): { point: LonLat; kind?: 'cn' | 'country'; id?: string; zh?: string; en?: string } | null {
  const token = String(s || '').trim().toLowerCase();
  const byName = (o: PlaceOrRegion) =>
    token === o.zh ||
    token === o.en?.toLowerCase() ||
    token === o.zh?.replace(/市$/, '') ||
    token === o.short;
  const region = c.kind && c.id ? dataBy(rt, c.kind, c.id) : undefined;
  const p: PlaceOrRegion | undefined =
    rt.places.find((v) => (!region || region === v.parent) && byName(v)) ||
    rt.places.find(
      (v) =>
        v.parent === region &&
        v.zh === c.cityZh &&
        (token === `${v.parent.zh} · ${v.zh}` || token.endsWith(v.zh))
    ) ||
    rt.places.find(byName) ||
    rt.regions.find(byName);
  if (p) {
    const parent = isPlaceItem(p) ? p.parent : p;
    return { point: p.point, kind: parent.kind, id: parent.id, zh: p.zh, en: p.en };
  }
  if (rt.hubs[token]) return { point: rt.hubs[token] };
  return null;
}

export function tagSaved(
  rt: GlobeRuntime,
  t: LifeTrip,
  origin: string,
  destination: string,
  context: { kind?: 'cn' | 'country'; id?: string; cityZh?: string } = {},
  old?: { a?: string; b?: string; start?: LonLat; end?: { point: LonLat; kind?: 'cn' | 'country'; id?: string; zh?: string; en?: string } }
): void {
  const a = old?.a === origin ? old.start : resolveWrittenPlace(rt, origin)?.point;
  const b = old?.b === destination ? old.end : resolveWrittenPlace(rt, destination, context);
  t.fromLonLat = a || null;
  t.toLonLat = b?.point || null;
  t.unmapped = !(valid(a) && valid(b?.point));
  t.fromHub = Object.keys(rt.hubs).find((k) => rt.hubs[k] === a) || null;
  t.toHub = Object.keys(rt.hubs).find((k) => rt.hubs[k] === b?.point) || null;
  if (!old || old.b !== destination) {
    t.targetId = b?.id || '';
    t.targetKind = b?.kind || 'country';
    t.targetCityZh = b?.zh || destination;
    t.targetCityEn = b?.en || destination;
  }
}
