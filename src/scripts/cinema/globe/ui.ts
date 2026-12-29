/**
 * ACT 04: Bilingual ledger UI controller for the 3D Travel Atlas
 * (story postcard, prefix-prioritized directory search, region/city drill-down,
 * visited toggling, focus bookmarks, and viewport snapshot save/restore).
 */

import type { LifeTrip } from '../../../data/footprints';
import type { SiteLang } from '../../../data/site';
import {
  byId,
  catalog,
  clamp,
  coord,
  cue,
  esc,
  getStatus,
  isPlaceItem,
  labelName,
  num,
  shortName,
  slerp,
  stateName,
  toLL,
  tr,
  txt,
  valid,
} from './geo';
import type { AtlasTab, AtlasView, GlobeRuntime, PlaceOrRegion } from './types';

const ICONS = {
  index: 'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5',
  cross: 'M5 5l14 14M5 19L19 5',
  plus: 'M12 4v16M4 12h16',
  stand: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  prev: 'M16 5l-7 7 7 7',
  next: 'M8 5l7 7-7 7',
  pause: 'M9 6v12m6-12v12',
  play: 'M7 5L19 12 7 19Z',
  reset: 'M4 11a8 8 0 1 1 2 6M4 4v7h7',
  follow: 'M12 2v4m0 12v4M2 12h4m12 0h4M12 5a7 7 0 1 1-.01 0M12 10a2 2 0 1 1-.01 0',
  down: 'M12 3v17m-7-7 7 7 7-7',
  arrow: 'M3 12h17m-6-6 6 6-6 6',
  speaker: 'M4 9h4l5-4v14l-5-4H4Zm13-1q4 4 0 8M20 5q6 7 0 14',
  silent: 'M4 9h4l5-4v14l-5-4H4Zm13 1 5 5m0-5-5 5',
} as const;

type IconKey = keyof typeof ICONS;

const iconSvg = (id: IconKey, size = 18): string =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${
    id === 'play' ? 'currentColor' : 'none'
  }" stroke="currentColor" stroke-width="${
    id === 'pause' ? 3 : 1.6
  }" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[id]}"/></svg>`;

const setText = (id: string, value: string): void => {
  const el = byId(id);
  if (el) el.textContent = value;
};

const describe = (el: HTMLElement | null, t: string): void => {
  if (!el) return;
  el.setAttribute('aria-label', t);
  el.title = t;
};

function setSymbol(id: string, d: IconKey | null, label: string, pressed?: boolean): void {
  const el = byId(id);
  if (!el) return;
  if (d) el.innerHTML = iconSvg(d, 19);
  describe(el, label);
  if (pressed != null) el.setAttribute('aria-pressed', String(pressed));
}

export function rowHtml(
  kind: string,
  id: number | string,
  label: string,
  metadata: string,
  hot = false,
  lite = false
): string {
  return `<button type="button" class="fa-row" data-fa-kind="${kind}" data-fa-id="${id}" ${
    hot ? 'aria-current="true"' : ''
  }><span>${lite ? '<b>● </b>' : ''}${esc(label)}</span><small>${esc(metadata)}</small></button>`;
}

export function attachGlobeUI(rt: GlobeRuntime): void {
  const { root, canvas } = rt;

  const focusEl = (el: Element | null | undefined): void => {
    if (el instanceof HTMLElement && el.isConnected && !el.closest('[hidden]')) {
      el.focus({ preventScroll: true });
    } else {
      const target = rt.ready ? canvas : byId('fa-index');
      target?.focus({ preventScroll: true });
    }
  };

  const activeTrip = (): LifeTrip | undefined => rt.trips[rt.index];

  function panel(which: AtlasView): void {
    rt.view = which;
    const card = byId('life-solo-trip-card');
    const dir = byId('fa-directory');
    const reg = byId('fa-region');
    if (card) card.hidden = which !== 'story';
    if (dir) dir.hidden = which !== 'index';
    if (reg) reg.hidden = which !== 'region';
    root.querySelector('.fa-frame')?.classList.toggle('fa-detail', which !== 'story');
    const detail = which !== 'story';
    const idxBtn = byId('fa-index');
    if (idxBtn) {
      idxBtn.innerHTML =
        iconSvg(detail ? 'cross' : 'index', 17) +
        tr(rt.lang, detail ? '收起' : '足迹目录', detail ? 'Close' : 'Index');
      idxBtn.setAttribute('aria-expanded', String(detail));
      idxBtn.setAttribute('aria-controls', which === 'region' ? 'fa-region' : 'fa-directory');
    }
    const exitBtn = byId('life-solo-exit-btn');
    if (exitBtn) exitBtn.hidden = !rt.saved;
    if (which !== 'region') {
      rt.current = null;
      rt.city = null;
    }
    rt.hideHover();
    rt.request();
  }

  function stats(): void {
    let visited = 0;
    let cn = 0;
    let res = 0;
    for (const o of rt.regions) {
      const lit = o.cities.length
        ? o.cities.some((v) => getStatus(rt, v) !== 'idle')
        : getStatus(rt, o) !== 'idle';
      if (lit) {
        if (o.kind === 'cn') cn++;
        else visited++;
      }
      if (o.status === 'past' || o.status === 'current') res++;
    }
    setText(
      'life-map-stats',
      tr(
        rt.lang,
        `${rt.trips.length} 段旅程　·　${visited} 国　·　${cn} 省　·　${res} 处居所`,
        `${rt.trips.length} trips   ·   ${visited} countries   ·   ${cn} provinces   ·   ${res} homes`
      )
    );
  }

  function controls(): void {
    setSymbol(
      'life-tour-play',
      rt.playing ? 'pause' : 'play',
      rt.playing ? tr(rt.lang, '暂停巡游', 'Pause tour') : tr(rt.lang, '播放巡游', 'Play tour'),
      rt.playing
    );
    setSymbol(
      'life-globe-follow',
      'follow',
      `${tr(rt.lang, '跟随路线', 'Follow route')} · ${
        rt.follow ? tr(rt.lang, '开', 'On') : tr(rt.lang, '关', 'Off')
      }`,
      rt.follow
    );
    setText('life-tour-speed', `${rt.speed}×`);
    const exitBtn = byId('life-solo-exit-btn');
    if (exitBtn) exitBtn.hidden = !rt.saved;
    byId('life-tour-bar')?.setAttribute('aria-label', tr(rt.lang, '旅程巡游', 'Travel route tour'));
    const playBtn = byId('life-tour-play') as HTMLButtonElement | null;
    if (playBtn) {
      playBtn.disabled = !rt.ready && Boolean(root.dataset.render) && root.dataset.render !== 'webgl2';
    }
  }

  function story(): void {
    const t = activeTrip();
    if (!t) return;
    const r = rt.records[rt.index];
    const title =
      tr(rt.lang, t.targetCityZh?.replace(/市$/, '') || '', t.targetCityEn || '') ||
      txt(rt.lang, t.destination);
    setText('life-tour-ticker-text', title);
    describe(byId('life-tour-ticker'), tr(rt.lang, '定位到 ', 'Focus on ') + title);
    setText('life-solo-title', txt(rt.lang, t.title));
    setText('fa-excerpt', txt(rt.lang, t.description));
    setText('life-solo-badge', `${num(rt.index + 1)} / ${num(rt.trips.length)}`);
    setText('life-solo-tags', txt(rt.lang, t.time));
    setText('fa-announce', `${txt(rt.lang, t.destination)} · ${txt(rt.lang, t.time)}`);

    const art = (t.uploadedPhotos && t.uploadedPhotos[0]) || t.gallery?.[0];
    const poster = byId('fa-postcard');
    if (poster) {
      poster.hidden = !art;
      if (art) {
        const uri =
          art.dataUrl ||
          art.imageUrl ||
          (art.svg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(art.svg)}` : '');
        if (uri !== rt.chosenArt) {
          rt.chosenArt = uri;
          poster.replaceChildren();
          const im = new Image();
          im.src = uri;
          im.alt = '';
          im.draggable = false;
          poster.append(im, document.createElement('span'));
        }
        if (poster.lastChild) {
          poster.lastChild.textContent =
            tr(rt.lang, art.svg ? '插画 ' : '照片 ', art.svg ? 'Plate ' : 'Photo ') +
            num(rt.index + 1);
        }
        describe(poster, `${txt(rt.lang, art.title)} · ${tr(rt.lang, '查看图集', 'View gallery')}`);
      }
    }

    const showcaseBtn = byId('life-solo-showcase-btn');
    if (showcaseBtn) {
      showcaseBtn.innerHTML = tr(rt.lang, '打开旅行手记', 'Open diary') + iconSvg('arrow', 17);
    }
    setText('life-solo-exit-btn', tr(rt.lang, '返回全景', 'Return'));
    if (rt.dataReady && !r?.pts.length) {
      setText('life-solo-tags', tr(rt.lang, '坐标未记录', 'No coordinates'));
    }
    controls();
  }

  function search(): void {
    const queryInput = byId('fa-query') as HTMLInputElement | null;
    const q = (queryInput?.value || '').trim().toLowerCase();
    const filter = (...v: Array<string | undefined>) => !q || v.join(' ').toLowerCase().includes(q);
    const list: string[] = [];

    if (rt.tab === 'trips') {
      for (let i = rt.trips.length - 1; i >= 0; i--) {
        const t = rt.trips[i];
        if (
          !filter(
            t.targetCityEn,
            t.targetCityZh,
            t.time.zh,
            t.title.zh,
            t.title.en,
            t.destination.zh,
            t.destination.en,
            t.origin.zh,
            t.origin.en
          )
        ) {
          continue;
        }
        list.push(
          rowHtml(
            'trip',
            i,
            txt(rt.lang, t.destination),
            t.sortDate?.replace('-', '.') || txt(rt.lang, t.time),
            i === rt.index
          )
        );
      }
    } else {
      const src: PlaceOrRegion[] = rt.tab === 'cities' ? rt.places : rt.regions;
      const rank = (o: PlaceOrRegion) =>
        !q
          ? 0
          : o.zh?.toLowerCase().startsWith(q) ||
              o.en?.toLowerCase().startsWith(q) ||
              o.short?.toLowerCase().startsWith(q)
            ? 0
            : 1;
      const sorted = src
        .map((o, i) => ({ o, i }))
        .filter(({ o }) =>
          filter(
            o.zh,
            o.en,
            isPlaceItem(o) ? o.parent.zh : undefined,
            isPlaceItem(o) ? o.parent.en : undefined,
            isPlaceItem(o) ? o.sub : undefined
          )
        )
        .sort(
          (a, b) =>
            rank(a.o) - rank(b.o) ||
            Number(getStatus(rt, a.o) === 'idle') - Number(getStatus(rt, b.o) === 'idle') ||
            labelName(rt.lang, a.o).localeCompare(labelName(rt.lang, b.o), rt.lang)
        );

      for (const { o, i } of sorted) {
        const meta = isPlaceItem(o)
          ? shortName(rt.lang, o.parent)
          : o.kind === 'cn'
            ? tr(rt.lang, '中国', 'China')
            : stateName(rt.lang, getStatus(rt, o));
        list.push(rowHtml(rt.tab, i, labelName(rt.lang, o), meta, false, getStatus(rt, o) !== 'idle'));
      }
    }

    const resEl = byId('fa-results');
    if (resEl) {
      resEl.innerHTML = list.join('') || `<p>${tr(rt.lang, '没有匹配的记录', 'No matching entries')}</p>`;
      resEl.scrollTop = 0;
    }
  }

  function directory(next: AtlasTab, reset = true): void {
    rt.playing = false;
    rt.fly = null;
    rt.dxdt = 0;
    rt.dydt = 0;
    rt.tab = next;
    panel('index');
    root.querySelectorAll<HTMLButtonElement>('[data-fa-tab]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.faTab === rt.tab));
    });
    const queryEl = byId('fa-query') as HTMLInputElement | null;
    if (queryEl) {
      if (reset) queryEl.value = '';
      queryEl.placeholder =
        rt.tab === 'trips'
          ? tr(rt.lang, '按时间或目的地搜索', 'Search dates or destinations')
          : tr(rt.lang, '查找城市、国家或地区', 'Search places');
      queryEl.setAttribute('aria-label', queryEl.placeholder);
    }
    search();
    controls();
  }

  function regionPanel(): void {
    const o = rt.current;
    if (!o) return;
    const p: PlaceOrRegion = rt.city || o;
    const tag = getStatus(rt, p);
    const id = p.tripId || (tag !== 'idle' ? o.tripId : null);
    const linked = id ? rt.trips.find((t) => t.id === id) : undefined;
    const txtPoint = valid(p.point)
      ? `${isPlaceItem(p) && p.approx ? tr(rt.lang, '区域中心约 ', 'Area centre ≈ ') : ''}${coord(p.point)}`
      : '';
    const msg =
      txt(rt.lang, p.note) ||
      (!o.cities.length ? tr(rt.lang, '尚未收录这里的城市资料。', 'No cities are catalogued here yet.') : '');
    const items = o.cities
      .map((c) => ({ c, i: rt.places.indexOf(c) }))
      .sort((a, b) => Number(getStatus(rt, a.c) === 'idle') - Number(getStatus(rt, b.c) === 'idle'));
    const aBtn = (action: string, str: string) =>
      `<button type="button" id="life-dos-${action}-btn" data-fa-action="${action}">${str}</button>`;
    const sameParent = Boolean(rt.city && o.cities.length === 1 && o.cities[0].zh === o.zh);
    const backText =
      rt.city && !sameParent
        ? labelName(rt.lang, o)
        : rt.saved?.view === 'index'
          ? tr(rt.lang, '足迹目录', 'Index')
          : tr(rt.lang, '返回全景', 'Overview');

    const regEl = byId('fa-region');
    if (regEl) {
      regEl.innerHTML =
        `<div class="fa-hd"><button id="life-modal-back" data-fa-action="back" type="button">← ${esc(backText)}</button><span class="fa-region-sub">${esc(stateName(rt.lang, tag))}</span></div>` +
        `<h3 id="life-dos-city-name">${esc(labelName(rt.lang, p))}</h3>` +
        `<div class="fa-region-sub">${esc([txt(rt.lang, p.period), txtPoint].filter(Boolean).join(' · '))}</div>` +
        (msg ? `<p id="life-dos-note">${esc(msg)}</p>` : '') +
        `<div class="fa-region-actions">` +
        (linked ? aBtn('showcase', tr(rt.lang, '旅行手记', 'Diary')) + aBtn('replay', tr(rt.lang, '回放路线', 'Replay')) : '') +
        (!['current', 'past'].includes(tag) && (rt.city || !o.cities.length)
          ? aBtn('toggle', tag === 'idle' ? tr(rt.lang, '标记到访', 'Mark visited') : tr(rt.lang, '取消到访', 'Unmark'))
          : '') +
        aBtn('edit', linked ? tr(rt.lang, '编辑', 'Edit') : tr(rt.lang, '添加记录', 'Add entry')) +
        `</div>` +
        `<div class="fa-scroll" id="life-dos-cities-list">${items
          .map(({ c, i }) =>
            rowHtml(
              'cities',
              i,
              labelName(rt.lang, c),
              stateName(rt.lang, getStatus(rt, c)),
              rt.city === c,
              getStatus(rt, c) !== 'idle'
            )
          )
          .join('')}</div>`;
      const listEl = byId('life-dos-cities-list');
      const selected = listEl?.querySelector<HTMLElement>('[aria-current]');
      if (listEl && selected) {
        listEl.scrollTop = selected.offsetTop - listEl.offsetTop - 40;
      }
    }
    setText('fa-announce', `${labelName(rt.lang, p)} · ${stateName(rt.lang, tag)}`);
    stats();
    controls();
  }

  function save(): void {
    if (rt.saved) return;
    const focused = document.activeElement;
    const focusedEl = focused instanceof HTMLElement ? focused : null;
    rt.saved = {
      cam: { ...rt.cam },
      index: rt.index,
      phase: rt.phase,
      progress: rt.progress,
      hold: rt.hold,
      mode: rt.mode,
      follow: rt.follow,
      playing: rt.playing,
      view: rt.view,
      tab: rt.tab,
      scroll: byId('fa-results')?.scrollTop || 0,
      focused,
      kind: focusedEl?.dataset?.faKind,
      id: focusedEl?.dataset?.faId,
    };
  }

  function leave(silent = false): void {
    rt.playing = false;
    rt.dxdt = 0;
    rt.dydt = 0;
    rt.fly = null;
    rt.hover = null;
    const was = rt.saved;
    rt.saved = null;
    rt.phase = 'idle';
    rt.mode = 'tour';
    rt.progress = 0;
    panel('story');
    if (was) {
      rt.index = clamp(was.index, 0, Math.max(0, rt.trips.length - 1));
      rt.follow = was.follow;
      rt.phase = was.phase;
      rt.mode = was.mode;
      rt.progress = was.progress;
      rt.hold = was.hold;
      if (was.view === 'index' && !silent) {
        directory(was.tab, false);
        const resEl = byId('fa-results');
        if (resEl) resEl.scrollTop = was.scroll;
      }
      rt.go(was.cam, 680);
      rt.playing = was.playing && !silent;
    }
    story();
    if (!silent) {
      let next: Element | null | undefined = was?.focused;
      if (was?.kind && was?.view === 'index') {
        next =
          byId('fa-results')?.querySelector(
            `[data-fa-kind="${was.kind}"][data-fa-id="${was.id}"]`
          ) || byId('fa-query');
      }
      focusEl(next || byId('fa-index'));
      cue(rt);
    }
    rt.request();
  }

  function visit(place: PlaceOrRegion | null | undefined, restoreFocus = true): void {
    if (!place) return;
    save();
    rt.playing = false;
    rt.phase = 'idle';
    rt.progress = 0;
    rt.mode = 'tour';
    rt.current = isPlaceItem(place) ? place.parent : place;
    rt.city = isPlaceItem(place) ? place : null;
    const idx = rt.trips.findIndex((t) => t.id === place.tripId);
    if (idx >= 0) rt.index = idx;
    panel('region');
    regionPanel();
    const regEl = byId('fa-region');
    if (regEl) regEl.scrollTop = 0;
    if (valid(place.point)) {
      const span = rt.current.detail?.b;
      const countryArea = rt.geo?.countries.find((c) => c.id === rt.current!.id)?.a || 120;
      const sz = span ? Math.max((span[1] - span[0]) * span[4], span[3] - span[2]) : Math.sqrt(Math.max(0.1, countryArea));
      const zoom = rt.city
        ? clamp(Math.max(2.35, rt.cam.zoom, 23 / sz), 2.35, 6.2)
        : clamp(25 / sz, 1.2, 5);
      rt.go({ lon: place.point[0], lat: place.point[1], zoom }, 775);
    }
    if (restoreFocus) focusEl(byId('life-modal-back'));
    cue(rt);
  }

  function selectTrip(i: number, replay = false, solo = true): boolean {
    if (!rt.records[i]) return false;
    save();
    rt.index = i;
    panel('story');
    rt.playing = replay && rt.ready;
    rt.phase = rt.playing ? 'travel' : 'idle';
    rt.mode = solo ? 'solo' : 'tour';
    rt.progress = 0;
    rt.hold = 0;
    story();
    const r = rt.records[i];
    if (r?.pts.length && r.start && r.end && r.b && r.arc != null) {
      const [lon, lat] = replay ? toLL(slerp(r.start, r.end, 0.5)) : r.b;
      const zoom = replay ? clamp(0.92 / (Math.sin(r.arc / 2) * 1.32 + 0.13), 0.94, 4.25) : 2.5;
      if (!replay || rt.follow) rt.go({ lat, lon, zoom }, 720);
    } else {
      rt.playing = false;
      rt.phase = 'idle';
      controls();
    }
    rt.request();
    return true;
  }

  function step(n: number): void {
    if (!rt.trips.length) return;
    selectTrip((rt.index + n + rt.trips.length) % rt.trips.length, rt.playing, false);
  }

  function toggle(): boolean {
    if (!rt.ready) return false;
    if (rt.playing) {
      rt.playing = false;
      controls();
      rt.request();
      return false;
    }
    if (rt.phase === 'idle' || rt.phase === 'done' || rt.view !== 'story') {
      selectTrip(rt.index, true, rt.mode === 'solo');
      return rt.playing;
    }
    rt.playing = true;
    rt.last = 0;
    controls();
    rt.request();
    return true;
  }

  function syncSound(): void {
    const t = tr(rt.lang, '足迹音效', 'Atlas sound');
    setText('life-sound-label', t);
    const ico = byId('life-sound-icon');
    if (ico) ico.innerHTML = iconSvg(rt.localAudio ? 'speaker' : 'silent');
    const btn = byId('life-sound-btn');
    describe(btn, t);
    btn?.setAttribute('aria-pressed', String(rt.localAudio));
  }

  function setLang(v: SiteLang): void {
    rt.lang = v === 'en' ? 'en' : 'zh';
    window.setLifeMediaLang?.(rt.lang);
    if (!rt.initialized) return;

    const titleEl = byId('life-map-title');
    if (titleEl) titleEl.innerHTML = tr(rt.lang, '足迹<em>Footprints</em>', 'Footprints');
    setText(
      'life-globe-hint',
      rt.dims.w < 600
        ? tr(rt.lang, '单指拖动旋转 · 双指缩放 · 轻触地点', 'Drag to rotate · Pinch to zoom · Tap a place')
        : tr(
            rt.lang,
            '拖动旋转 · 点击地点或路线 · Shift + 滚轮缩放',
            'Drag to rotate · Select a place or route · Shift + wheel to zoom'
          )
    );
    describe(
      canvas,
      tr(
        rt.lang,
        '三维地球。用方向键旋转，加减号缩放，回车打开目录，Esc 返回。',
        '3D globe. Arrow keys rotate, plus and minus zoom, Enter opens the index and Escape returns.'
      )
    );
    byId('life-map-header')?.setAttribute('aria-label', tr(rt.lang, '旅行足迹', 'Travel atlas'));
    byId('life-legend')?.setAttribute('aria-label', tr(rt.lang, '历年居所', 'Places lived'));
    setText('lm-leg-now', tr(rt.lang, '居所', 'Homes'));
    setText('lm-pill-cd', tr(rt.lang, '成都', 'Chengdu'));
    setText('lm-pill-bj', tr(rt.lang, '北京', 'Beijing'));
    setText('lm-pill-sh', tr(rt.lang, '上海', 'Shanghai'));
    setText('fa-era', tr(rt.lang, '24–今', '24–now'));

    const tabLabels: Record<string, string> = {
      trips: tr(rt.lang, '旅程', 'Trips'),
      cities: tr(rt.lang, '城市与站点', 'Places'),
      regions: tr(rt.lang, '国家与地区', 'Regions'),
    };
    root.querySelectorAll<HTMLButtonElement>('[data-fa-tab]').forEach((el) => {
      if (el.dataset.faTab) el.textContent = tabLabels[el.dataset.faTab] || '';
    });

    setSymbol('life-tour-prev', 'prev', tr(rt.lang, '上一程', 'Previous trip'));
    setSymbol('life-tour-next', 'next', tr(rt.lang, '下一程', 'Next trip'));
    describe(byId('life-tour-speed'), tr(rt.lang, '切换巡游速度', 'Change tour speed'));
    describe(byId('life-globe-zoom-in'), tr(rt.lang, '放大', 'Zoom in'));
    describe(byId('life-globe-zoom-out'), tr(rt.lang, '缩小', 'Zoom out'));
    setSymbol('life-globe-reset', 'reset', tr(rt.lang, '恢复初始视角', 'Reset view'));

    const soloLabel = byId('life-solo-label');
    if (soloLabel) soloLabel.innerHTML = iconSvg('stand');
    describe(byId('life-solo-btn'), tr(rt.lang, '独立页视角', 'Standalone view'));
    syncSound();

    const addLabel = byId('life-add-memory-label');
    if (addLabel) addLabel.innerHTML = tr(rt.lang, '＋ 记录足迹', '＋ New entry');

    stats();
    panel(rt.view);
    story();
    if (rt.view === 'index') directory(rt.tab, false);
    if (rt.view === 'region') regionPanel();
    if (root.dataset.render === 'fallback' || root.dataset.render === 'lost') rt.fallback('');
    rt.request();
  }

  function toggleLit(): void {
    const p: PlaceOrRegion | null = rt.city || rt.current;
    if (!p || ['past', 'current'].includes(getStatus(rt, p))) return;
    rt.prefs.set(p.key, getStatus(rt, p) === 'idle' ? 'visited' : 'idle');
    regionPanel();
    focusEl(byId('life-dos-toggle-btn'));
    cue(rt);
    rt.request();
  }

  function media(action: 'add' | 'edit' | 'photo' | 'story'): void {
    const x: PlaceOrRegion | null = rt.city || rt.current;
    const tag = x ? getStatus(rt, x) : null;
    const linked = x
      ? x.tripId || (tag !== 'idle' ? rt.current?.tripId : null)
      : activeTrip()?.id;
    rt.bookmark = document.activeElement;
    if (action === 'add') {
      window.openLifeMemoryEditor?.({ isNew: true });
    } else if (action === 'edit' && rt.current) {
      window.openLifeMemoryEditor?.({
        isNew: !linked,
        tripId: linked,
        kind: rt.current.kind,
        id: rt.current.id,
        nameZh: rt.current.zh,
        nameEn: rt.current.en,
        cityZh: rt.city?.zh || rt.current.zh,
        cityEn: rt.city?.en || rt.current.en,
      });
    } else if (action === 'photo' && linked) {
      window.openLifeLightbox?.(linked, 0);
    } else if (linked) {
      window.openLifeTripShowcase?.(linked);
    }
    cue(rt);
  }

  function refresh(list?: LifeTrip[]): void {
    const previous = activeTrip()?.id;
    const regKey = rt.current?.key;
    const cityKey = rt.city?.key;
    rt.trips = Array.isArray(list) && list.length ? list : window.LIFE_TRIPS || rt.trips;
    catalog(rt);
    rt.index = Math.max(0, rt.trips.findIndex((t) => t.id === previous));
    if (rt.view === 'region') {
      rt.current = rt.regions.find((o) => o.key === regKey) || null;
      rt.city = rt.places.find((o) => o.key === cityKey) || null;
      if (rt.current) regionPanel();
      else panel('story');
    }
    if (rt.view === 'index') search();
    stats();
    story();
    rt.request();
  }

  // Expose UI methods on runtime
  rt.panel = panel;
  rt.stats = stats;
  rt.controls = controls;
  rt.story = story;
  rt.search = search;
  rt.directory = directory;
  rt.regionPanel = regionPanel;
  rt.leave = leave;
  rt.visit = visit;
  rt.selectTrip = selectTrip;
  rt.step = step;
  rt.toggle = toggle;
  rt.setLang = setLang;
  rt.syncSound = syncSound;
  rt.toggleLit = toggleLit;
  rt.media = media;
  rt.refresh = refresh;

  // Bind save helper cleanly on focus restoration inside interact.ts via leave/visit
  (rt as GlobeRuntime & { _save?: () => void; _focusEl?: typeof focusEl })._save = save;
  (rt as GlobeRuntime & { _save?: () => void; _focusEl?: typeof focusEl })._focusEl = focusEl;
}
