/**
 * Oscar Master Cinema Director:
 * - Adaptive Top Navigation Polarity (`lacquer` / `ink`, incl. 04 Night Globe)
 * - Responsive Topbar Overflow Tools Menu (`#fin-more` / `#fin-tools`)
 * - Sliding Brass Chapter Rule + Top Hairline Progress
 * - Single-Active-Chapter Lifecycle Governance (zero idle WebGL/rAF, zero audio bleed)
 * - WAAPI Cinema Cuts (#osc-film) + Live Golden Iris Projection (00 <-> 01)
 * - Organic Non-Uniform Editorial Reveals
 */

import { CHAPTERS, CHAPTER_IDS, type ChapterId } from '../../data/site';
import {
  onReducedMotionChange,
  prefersReducedMotion,
  type JumpOptions,
  type OscarDirectorAPI,
} from './runtime';
import {
  getMasterMuted,
  getSiteLang,
  setMasterMuted,
  toggleSiteLang,
  triggerChapterWarmup,
} from './store';
import { createGoldenDollyController } from './travel';

const ALIASES = ['boot', 'home', 'blog', 'projects', 'footprints', 'journey'] as const;

const COVERED_SELECTOR = [
  '#reader-modal.is-open',
  '#info-modal.is-open',
  '#shop-detail-modal.is-open',
  '#life-detail-modal.is-open',
  '#life-trip-modal.is-open',
  '#life-lightbox.is-open',
  '#atelier-modals-portal .at-modal-backdrop.is-open',
  '#cinema-overlay.is-open',
  'dialog[open]',
  '[data-osc-blocking="true"]',
].join(',');

const REVEAL_ENTRIES = [
  '#sec-blog .v2-folio-wrap',
  '#sec-blog #blog-list > .v2-blog-row',
  '#sec-projects .exhibit-copy',
  '#sec-life #life-map-header > .lm-head-top',
  '#sec-life .lm-head-controls > button',
  '#sec-life #life-tour-bar > button',
].join(',');

const NON_UNIFORM_DELAYS = [0, 52, 92, 122, 146, 164];

const clamp = (x: number, lo = 0, hi = 1): number => Math.max(lo, Math.min(hi, x));
const byId = (id: string): HTMLElement | null => document.getElementById(id);

export function indexOfAct(val: ChapterId | string | number): number {
  if (typeof val === 'number') return val >= 0 && val <= 5 ? val : -1;
  const name = String(val || '').replace(/^#/, '').toLowerCase();
  if (/^0*[0-5]$/.test(name)) return Number(name);
  if (name === 'life') return 4;
  const idx = (CHAPTER_IDS as readonly string[]).indexOf(name);
  return idx >= 0 ? idx : (ALIASES as readonly string[]).indexOf(name);
}

function makeWisteriaSvg(right: boolean): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svgEl = (tag: string, attrs: Record<string, string | number>) => {
    const el = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    return el;
  };

  const spray = svgEl('svg', {
    viewBox: '0 0 370 294',
    fill: 'currentColor',
    class: `osc-spray${right ? ' osc-spray-right' : ''}`,
  }) as SVGSVGElement;

  const branch = svgEl('g', right ? { transform: 'translate(370 0) scale(-1 1)' } : {});
  branch.append(
    svgEl('path', {
      d: 'M-6 94 Q56 32 127 46 T335 -22',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 1.3,
      opacity: 0.67,
    })
  );

  const clusters = right
    ? [
        [16, 75, 10],
        [57, 54, 6],
        [91, 46, 11],
        [146, 48, 7],
        [214, 34, 5],
      ]
    : [
        [14, 76, 6],
        [46, 57, 12],
        [78, 48, 8],
        [122, 45, 11],
        [169, 45, 6],
        [236, 25, 4],
      ];

  for (const [x, y, count] of clusters) {
    const trail = svgEl('g', { transform: `translate(${x} ${y})` });
    trail.append(
      svgEl('path', {
        d: `M0 0 q-7 32 7 ${count * 15}`,
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': 0.7,
        opacity: 0.55,
      })
    );
    for (let j = 0; j < count; ++j) {
      const s = (1 - (0.59 * j) / count) * (j % 2 ? -1 : 1);
      const dx = 8 * (j / count) ** 2 - 2;
      trail.append(
        svgEl('path', {
          d: 'M0 0 C-20 -6 -21 4 -13 9 Q-13 17 -6 20 Q1 12 0 0 M1 1 Q20 5 7 18 Q2 16 1 1',
          opacity: (0.44 + (0.5 * ((j * 7 + x) % 11)) / 10).toFixed(2),
          transform: `translate(${dx.toFixed(1)} ${j * 14 + 8}) scale(${s.toFixed(3)} ${Math.abs(s).toFixed(3)})`,
        })
      );
    }
    branch.append(trail);
  }
  spray.append(branch);
  return spray;
}

export function initCinemaDirector(): OscarDirectorAPI | null {
  if (typeof window === 'undefined') return null;
  if (window.__OSCAR_DIRECTOR__) return window.__OSCAR_DIRECTOR__;

  let motion = !prefersReducedMotion();

  // 1. Mount or reuse #osc-film overlay
  let filmRoot = byId('osc-film');
  if (!filmRoot) {
    filmRoot = document.createElement('div');
    filmRoot.id = 'osc-film';
    filmRoot.setAttribute('aria-hidden', 'true');
    filmRoot.style.pointerEvents = 'none';
    filmRoot.inert = true;
    document.body.append(filmRoot);
  } else {
    filmRoot.innerHTML = '';
    filmRoot.inert = true;
  }

  const addLayer = (cls: string): HTMLDivElement => {
    const d = document.createElement('div');
    d.className = `osc-${cls}`;
    filmRoot!.append(d);
    return d;
  };
  const curtain = addLayer('curtain');
  const lens = addLayer('lens');
  const halo = addLayer('halo');
  const iris = addLayer('iris');
  const mist = addLayer('mist');
  filmRoot.append(makeWisteriaSvg(false), makeWisteriaSvg(true));
  addLayer('slate');
  addLayer('stock');
  const rule = addLayer('rule');

  // 2. Topbar elements
  const nav = byId('floating-nav');
  const menu = nav?.querySelector<HTMLElement>('.fnav-chapters') ?? null;
  const marker = document.createElement('i');
  marker.setAttribute('data-osc-marker', '');
  marker.setAttribute('aria-hidden', 'true');
  marker.style.pointerEvents = 'none';
  if (menu) menu.append(marker);

  const hero = byId('hero-portal-overlay');
  const soundBtn = byId('btn-global-sound');
  const langBtn = byId('btn-global-lang');
  const list = menu ? Array.from(menu.querySelectorAll<HTMLButtonElement>('.fnav-link')) : [];

  const progress = document.createElement('span');
  progress.className = 'fin-progress';
  progress.setAttribute('aria-hidden', 'true');
  nav?.append(progress);

  // 3. State & Measurement
  const sections = CHAPTER_IDS.map((id) => (id === 'top' ? null : byId(id)));
  const spacer = byId('hero-scroll-spacer');
  const doc = document.documentElement;
  const effects = new Set<Animation>();

  let activeAct = -1;
  let announcedAct = -1;
  let hoverNav: HTMLElement | null = null;
  let rafSync = 0;
  let settleTimer = 0;
  let pendingCut = false;
  let prevIrisP = -1;
  let points: number[] = [];
  let span = 1;
  let extent = 1;
  let dirtyMeasure = true;
  let dirtyMarker = true;
  let wasSolo = false;
  let covered = false;
  let shown = -1;
  let priorCover = false;
  let lastLanguage: boolean | undefined;
  let lastWidth: number | undefined;

  function isModalCovering(): boolean {
    return (
      document.hidden ||
      document.body.matches('.reader-open,.shop-modal-open,.life-modal-open,.room-modal-open,.k5-credits-open') ||
      Boolean(document.querySelector(COVERED_SELECTOR))
    );
  }

  function stopFilmAnimations(): void {
    for (const a of effects) {
      try {
        a.cancel();
      } catch {
        // Ignore already finished
      }
    }
    effects.clear();
    window.clearTimeout(settleTimer);
    pendingCut = false;
  }

  function runAnim(
    el: HTMLElement | null,
    frames: Keyframe[],
    duration: number,
    easing = 'linear'
  ): void {
    if (!el || typeof el.animate !== 'function') return;
    const a = el.animate(frames, { duration, easing });
    effects.add(a);
    a.onfinish = a.oncancel = () => effects.delete(a);
  }

  function syncSoundBtn(): void {
    if (!soundBtn) return;
    const muted = getMasterMuted();
    soundBtn.classList.toggle('is-muted', muted);
    soundBtn.setAttribute('aria-pressed', String(!muted));
    const tip =
      getSiteLang() === 'en'
        ? muted
          ? 'Sound: Muted (Click to unmute)'
          : 'Sound: On (Click to mute)'
        : muted
          ? '全局音效：已静音（点击开启）'
          : '全局音效：开启（点击静音）';
    soundBtn.title = tip;
    soundBtn.setAttribute('aria-label', tip);
  }

  function setMasterSoundMuted(muted: boolean): void {
    setMasterMuted(muted);
    syncSoundBtn();
    syncTools(true);
  }

  function toggleMasterSound(): void {
    setMasterSoundMuted(!getMasterMuted());
  }

  function syncTools(force = false): void {
    if (!nav || !menu) return;
    const en = getSiteLang() === 'en';
    const w = window.innerWidth;
    if (!force && lastLanguage === en && lastWidth === w) return;
    lastLanguage = en;
    lastWidth = w;

    const text = (zh: string, eng: string) => (en ? eng : zh);
    window.syncNavLangIndicator?.(en ? 'en' : 'zh');
    nav.setAttribute('aria-label', text('主导航', 'Site navigation'));
    menu.setAttribute('aria-label', text('章节', 'Chapters'));
    const crest = byId('nav-brand-crest');
    if (crest) crest.title = text('返回序幕', 'Return to prologue');

    list.forEach((b, i) => {
      const ch = CHAPTERS[i];
      if (!ch) return;
      const name = en ? (w < 1060 ? ch.compactEn : ch.label.en) : ch.label.zh;
      const tag = b.querySelector<HTMLElement>('.fnav-lbl');
      if (tag && tag.textContent !== name) tag.textContent = name;
      b.setAttribute('aria-label', `0${i} ${en ? ch.label.en : ch.label.zh}`);
      b.setAttribute('aria-controls', i ? ch.id : 'hero-portal-overlay');
    });

    dirtyMarker = true;
  }

  function measureLayout(): void {
    dirtyMeasure = false;
    span = Math.max(
      1,
      spacer?.offsetHeight || sections[1]?.offsetTop || window.innerHeight * 0.74
    );
    extent = Math.max(1, doc.scrollHeight - window.innerHeight);
    points = sections.map((el) => {
      if (!el) return Infinity;
      let top = 0;
      for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) {
        top += n.offsetTop;
      }
      return top;
    });
  }

  function placeNavMarker(): void {
    dirtyMarker = false;
    if (!menu) return;
    const item = hoverNav || byId(`nav-${CHAPTER_IDS[activeAct]}`);
    if (!item || !item.offsetWidth || menu.classList.contains('open-map')) {
      marker.style.opacity = '0';
      return;
    }
    const x = item.offsetLeft;
    const y = item.offsetTop + item.offsetHeight - 1;
    marker.style.transform = `translate3d(${x}px,${y}px,0) scaleX(${(item.offsetWidth / 48).toFixed(4)})`;
    marker.style.opacity = '1';
  }

  function syncNavPolarity(actOverride?: number): void {
    if (!nav) return;
    const act = typeof actOverride === 'number' ? actOverride : activeAct >= 0 ? activeAct : 0;
    const isLifeNight = sections[4]?.dataset.atmosphere === 'night';
    const dark =
      act === 0 ||
      act === 1 ||
      act === 3 ||
      act === 5 ||
      (act === 4 && isLifeNight);
    nav.dataset.oscAct = String(act);
    nav.dataset.oscInk = dark ? 'lacquer' : 'ink';
  }

  function syncChapterEngines(act: number): void {
    const dolly = travel.getDolly();
    const atelierActive = act === 1 || (act === 0 && Boolean(dolly && dolly.goal === 1));
    window.__ATELIER__?.setChapterActive?.(atelierActive);
    window.__PROJECTS_3D__?.setChapterActive?.(act === 3);
    window.__KIMETSU_V2_API__?.setChapterActive?.(act === 5);
  }

  function projectLiveIris(p: number): void {
    if (p === prevIrisP) return;
    prevIrisP = p;
    const t = clamp((p - 0.1) / 0.84);
    const weight = t === 0 || t === 1 ? 0 : Math.sin(t * Math.PI);
    iris.style.opacity = (weight * 0.86).toFixed(3);
    halo.style.opacity = (weight * 0.88).toFixed(3);
    if (weight > 0.001) {
      const sc = 0.38 + t * t * 3.5;
      iris.style.transform = `translate3d(-50%,-50%,0) scale(${sc.toFixed(3)})`;
      halo.style.transform = `scale(${(1 + t * 0.12).toFixed(3)})`;
    }
  }

  function playCinemaCut(from: number, to: number, opts: { liveIris?: boolean } = {}): void {
    if (from < 0 || to < 0 || from === to) return;
    stopFilmAnimations();
    announcedAct = to;
    if (!motion || covered || document.hidden || document.documentElement.dataset.finCut || opts.liveIris) {
      return;
    }
    filmRoot!.dataset.act = String(to);
    const dir = to > from ? 1 : -1;
    const where = Math.max(from, to);
    const dur = window.FinEdition?.quality === 'low' ? 240 : 460;
    const ease = 'cubic-bezier(.21,.64,.31,1)';

    if (where === 2) {
      runAnim(
        curtain,
        [
          { opacity: 0, transform: `translateX(${-dir * 45}%)` },
          { opacity: 0.32, offset: 0.34 },
          { opacity: 0, transform: `translateX(${dir * 46}%)` },
        ],
        dur,
        ease
      );
    } else if (where === 3) {
      runAnim(
        lens,
        [
          { opacity: 0, transform: 'scale(1.14)' },
          { opacity: 0.54 },
          { opacity: 0, transform: 'scale(.98)' },
        ],
        dur,
        ease
      );
    } else if (where === 4) {
      runAnim(
        iris,
        [
          { opacity: 0, transform: 'translate(-42%,-57%) scale(.4)' },
          { opacity: 0.75 },
          { opacity: 0, transform: 'translate(-50%,-50%) scale(1.4)' },
        ],
        dur,
        ease
      );
    } else if (where === 5) {
      runAnim(
        mist,
        [
          { opacity: 0, transform: 'translate(-5%,18%)' },
          { opacity: 0.4 },
          { opacity: 0, transform: 'translate(8%,-12%)' },
        ],
        dur + 100,
        ease
      );
    }
  }

  function syncEdition(act: number, p: number, solo: boolean, y: number): void {
    syncTools();
    if (shown !== act || priorCover !== covered) {
      shown = act;
      priorCover = covered;
      list.forEach((b, i) => {
        b.classList.toggle('active', act === i);
        if (i === act) {
          if (b.getAttribute('aria-current') !== 'page') b.setAttribute('aria-current', 'page');
        } else {
          b.removeAttribute('aria-current');
        }
      });
      if (covered) {
        stopFilmAnimations();
      }
      if (nav) nav.inert = covered && !document.hidden;
      dirtyMarker = true;
    }

    const atStart = !solo && p < 0.985;
    const ready = act === 5 && (solo || (points[5] ?? Infinity) - y <= 2);
    sections[5]?.toggleAttribute('data-fin-seated', ready);

    const storyMain = byId('story-main');
    const blocked = atStart && p < 0.9 && !window.__finPendingInitialHash?.();
    if (storyMain && storyMain.inert !== blocked) storyMain.inert = blocked;
    if (hero && hero.inert !== (p > 0.12 || solo)) hero.inert = p > 0.12 || solo;

    if (hero) {
      const r = clamp((p - 0.12) / 0.72);
      const a = r * r * (3 - 2 * r);
      const pKey = p.toFixed(4);
      if (hero.dataset.finProgress !== pKey) {
        hero.dataset.finProgress = pKey;
        hero.style.setProperty('--fin-cover', (1 - a).toFixed(4));
        hero.style.setProperty('--fin-word', (1 - clamp(p / 0.35)).toFixed(4));
        hero.style.setProperty('--fin-cam', (motion ? 1.04 - 0.04 * a : 1).toFixed(4));
        const titleEl = byId('fin-title');
        if (titleEl) {
          titleEl.style.translate = motion ? `0 ${(-22 * a).toFixed(1)}px` : '';
        }
      }
    }

    const ratio = solo ? act / 5 : clamp(y / extent);
    const sc = `scaleX(${ratio.toFixed(5)})`;
    if (progress.style.transform !== sc) progress.style.transform = sc;

    if (document.hidden) return;
    const active = window.__ATELIER__;
    if (active && act !== 1 && p >= 0.995 && active.getState().bootProgress < 0.995) {
      active.setBootProgress(1);
    }
  }

  function syncAll(): void {
    rafSync = 0;
    const solo = document.body.classList.contains('standalone-mode');
    if (dirtyMeasure || solo !== wasSolo) measureLayout();
    wasSolo = solo;

    const y = Math.max(0, window.scrollY);
    const p = solo ? 1 : clamp(window.studioProgress != null ? window.studioProgress : y / span);

    let next = p < 0.55 ? 0 : 1;
    if (solo) {
      const soloId =
        window.getStandaloneSection?.() ||
        document.querySelector<HTMLElement>('.story-section.standalone-active')?.id ||
        'sec-home';
      next = Math.max(1, indexOfAct(soloId));
    } else if (next !== 0) {
      for (let i = 2; i < points.length; i++) {
        if (points[i] <= y + window.innerHeight * 0.42) next = i;
      }
    }

    const nowCovered = isModalCovering();
    const currentMotion = !prefersReducedMotion();
    if (covered !== nowCovered || motion !== currentMotion) {
      stopFilmAnimations();
      motion = currentMotion;
      covered = nowCovered;
      filmRoot!.toggleAttribute('data-covered', covered);
      announcedAct = next;
      prevIrisP = -1;
    }

    if (activeAct !== next) {
      const prevAct = activeAct;
      activeAct = next;
      dirtyMarker = true;
      filmRoot!.dataset.act = String(next);
      syncNavPolarity(next);
      syncChapterEngines(next);

      if (next > 0) {
        triggerChapterWarmup(CHAPTER_IDS[next]);
      }

      if (announcedAct < 0 || covered || !motion) {
        announcedAct = next;
      } else if (announcedAct === 0 && next === 1 && p < 0.985 && window.studioProgress != null) {
        playCinemaCut(0, 1, { liveIris: true });
      } else {
        stopFilmAnimations();
        pendingCut = announcedAct !== next;
      }

      window.dispatchEvent(
        new CustomEvent('oscar:chapter', {
          detail: { from: prevAct, index: next, id: CHAPTER_IDS[next], solo },
        })
      );
    }

    if (pendingCut && document.documentElement.dataset.finCut) {
      announcedAct = activeAct;
      pendingCut = false;
    }
    if (pendingCut) {
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        pendingCut = false;
        playCinemaCut(announcedAct, activeAct);
      }, 88);
    }

    if (window.__ATELIER__?.setBootProgress) {
      if (p < 0.995 && !solo) window.__ATELIER__.setBootProgress(p);
      else if (activeAct === 1) window.__ATELIER__.setBootProgress(1);
    }

    syncEdition(activeAct, p, solo, y);
    syncNavPolarity(activeAct);
    if (dirtyMarker) placeNavMarker();
    projectLiveIris(motion && !covered ? p : 0);

    const overallProgress = solo
      ? next / 5
      : clamp((window.studioProgress != null ? p * span : y) / extent);
    const scaleCss = `scaleX(${overallProgress.toFixed(5)})`;
    if (rule.style.transform !== scaleCss) rule.style.transform = scaleCss;
  }

  function queueSync(): void {
    if (!rafSync) rafSync = requestAnimationFrame(syncAll);
  }

  const travel = createGoldenDollyController({
    indexOfAct,
    measureIfDirty: () => {
      if (dirtyMeasure) measureLayout();
    },
    getSpan: () => span,
    getWasSolo: () => wasSolo,
    getActiveAct: () => activeAct,
    isModalCovering,
    isToolsMenuOpen: () => false,
    queueSync,
  });

  function navigateTo(targetId: ChapterId | string | number, opts: JumpOptions = {}): void {
    const n = indexOfAct(targetId);
    if (n < 0) return;
    window.jumpToSection?.(CHAPTER_IDS[n], opts);
  }

  function exitJourneyToFootprints(): void {
    navigateTo('sec-life');
  }

  // Bind UI controls cleanly
  soundBtn?.addEventListener('click', toggleMasterSound);
  langBtn?.addEventListener('click', () => toggleSiteLang());

  window.addEventListener(
    'keydown',
    (ev) => {
      const target = ev.target as HTMLElement | null;
      if (!nav || !target || !nav.contains(target)) return;
      const ix = list.indexOf(target as HTMLButtonElement);
      if (ix >= 0 && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(ev.key)) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        const i =
          ev.key === 'Home' ? 0 : ev.key === 'End' ? list.length - 1 : (ix + (ev.key === 'ArrowLeft' ? 5 : 1)) % 6;
        list[i]?.focus({ preventScroll: true });
      }
      if (['Space', 'Enter'].includes(ev.code)) ev.stopPropagation();
    },
    true
  );

  // Resize & Mutation Observers
  const storyMainEl = byId('story-main');
  if (storyMainEl && typeof ResizeObserver === 'function') {
    new ResizeObserver(() => {
      dirtyMeasure = dirtyMarker = true;
      window.realignInitialHash?.();
      queueSync();
    }).observe(storyMainEl);
    const finResize = new ResizeObserver(() => {
      dirtyMeasure = true;
      window.realignInitialHash?.();
      queueSync();
    });
    sections.slice(1).forEach((s) => s && finResize.observe(s));
  }

  // Organic Non-Uniform Editorial Reveals
  if (typeof IntersectionObserver === 'function') {
    const seen = new WeakSet<Element>();
    const clearEntry = (el: Element | null) => {
      if (!el || !(el instanceof HTMLElement)) return;
      el.removeAttribute('data-osc-reveal');
      el.style.removeProperty('--osc-delay');
    };
    const io = new IntersectionObserver(
      (rows) => {
        let idx = 0;
        for (const row of rows) {
          const el = row.target as HTMLElement;
          if (!row.isIntersecting) continue;
          io.unobserve(el);
          if (!motion || covered || !el.isConnected) continue;
          const delayMs = NON_UNIFORM_DELAYS[Math.min(idx++, NON_UNIFORM_DELAYS.length - 1)];
          el.style.setProperty('--osc-delay', `${delayMs}ms`);
          el.setAttribute('data-osc-reveal', '');
        }
      },
      { rootMargin: '0px 0px -4% 0px', threshold: 0 }
    );

    const enroll = () => {
      document.querySelectorAll(REVEAL_ENTRIES).forEach((el) => {
        if (!seen.has(el)) {
          seen.add(el);
          io.observe(el);
        }
      });
    };
    enroll();
    const blogList = byId('blog-list');
    if (blogList) {
      new MutationObserver(() => {
        enroll();
        dirtyMeasure = true;
        queueSync();
      }).observe(blogList, { childList: true });
    }
    document.addEventListener('animationend', (ev) => {
      if (ev.animationName === 'osc-typeset') clearEntry(ev.target as Element);
    });
  }

  window.addEventListener('scroll', queueSync, { passive: true });
  window.addEventListener(
    'resize',
    () => {
      dirtyMeasure = dirtyMarker = true;
      queueSync();
    },
    { passive: true }
  );
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopFilmAnimations();
      covered = true;
      filmRoot!.setAttribute('data-covered', '');
    } else {
      dirtyMeasure = dirtyMarker = true;
      queueSync();
    }
  });
  onReducedMotionChange(queueSync);

  if (menu) {
    new MutationObserver(() => {
      dirtyMarker = true;
      queueSync();
    }).observe(menu, { attributes: true, subtree: true, attributeFilter: ['class', 'aria-current'] });

    list.forEach((item) => {
      item.addEventListener('pointerenter', (ev) => {
        if (ev.pointerType !== 'touch') {
          hoverNav = item;
          dirtyMarker = true;
          queueSync();
        }
      });
      item.addEventListener('pointerleave', () => {
        hoverNav = null;
        dirtyMarker = true;
        queueSync();
      });
    });
    menu.addEventListener('focusin', () => {
      dirtyMarker = true;
      queueSync();
    });
    menu.addEventListener('focusout', () => {
      dirtyMarker = true;
      queueSync();
    });
  }

  if (sections[3]) {
    new MutationObserver(() => syncNavPolarity()).observe(sections[3], {
      attributes: true,
      attributeFilter: ['class'],
    });
  }
  if (sections[4]) {
    new MutationObserver(() => syncNavPolarity()).observe(sections[4], {
      attributes: true,
      attributeFilter: ['data-atmosphere'],
    });
  }
  new MutationObserver(() => {
    dirtyMeasure = true;
    syncTools(true);
    queueSync();
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

  document
    .querySelectorAll(
      '#reader-modal,#info-modal,#shop-detail-modal,#life-detail-modal,#life-trip-modal,#life-lightbox,#cinema-overlay,#atelier-modals-portal .at-modal-backdrop'
    )
    .forEach((el) => {
      new MutationObserver(queueSync).observe(el, {
        attributes: true,
        attributeFilter: ['class', 'aria-hidden'],
      });
    });

  const api: OscarDirectorAPI = {
    navigateTo,
    cancelDolly: travel.cancelDolly,
    enterBootFromAtelier: () => travel.runGoldenDolly('top'),
    enterAtelierFromBoot: () => travel.runGoldenDolly('sec-home'),
    exitJourneyToFootprints,
    playTransition: (from, to) => playCinemaCut(indexOfAct(from), indexOfAct(to)),
    setMasterSoundMuted,
    toggleMasterSound,
    isMasterMuted: getMasterMuted,
    syncNavPolarity: () => syncNavPolarity(),
    syncModalState: queueSync,
    syncLanguage: () => {
      syncSoundBtn();
      syncTools(true);
      queueSync();
    },
    getState: () => ({
      activeAct,
      activeId: CHAPTER_IDS[activeAct] || 'top',
      masterMuted: getMasterMuted(),
      covered,
      reducedMotion: !motion,
      dollyActive: Boolean(travel.getDolly()),
      filmAnimations: effects.size,
    }),
  };

  window.__OSCAR_DIRECTOR__ = api;
  window.OscarTransitions = {
    sync: () => {
      dirtyMeasure = dirtyMarker = true;
      queueSync();
    },
    play: (from, to) => playCinemaCut(indexOfAct(from), indexOfAct(to)),
    state: () => api.getState(),
  };

  syncSoundBtn();
  syncTools(true);
  queueSync();

  return api;
}
