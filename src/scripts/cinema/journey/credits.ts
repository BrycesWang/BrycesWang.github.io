/**
 * ACT 05: 2.35:1 Theatrical Film Credits Finale Controller (`CreditsFinaleV2`)
 * - Pure bilingual ZH / EN (zero Chinese residue in EN mode)
 * - Focus trap, `#cinema-scroll-frame` with `tabIndex = -1` (no white focus ring),
 *   and exact focus return to `#credits-top-btn` on Escape / close
 * - Syncs `body.k5-credits-open` and `window.__OSCAR_DIRECTOR__.syncModalState()`
 */

import type { BilingualText } from '../../../data/journey';
import { JOURNEY_STORY_DATA } from '../../../data/journey';
import type { SiteLang } from '../../../data/site';

export interface CreditsDomRefs {
  appRoot: HTMLElement;
  creditsTopBtn?: HTMLButtonElement | null;
  trailTrack?: HTMLElement | null;
  cinemaOverlay: HTMLElement;
  cinemaBrand: HTMLElement;
  cinemaProgressFill: HTMLElement;
  cinemaChapterRail: HTMLElement;
  cinemaScrollFrame: HTMLElement;
  creditsKicker: HTMLElement;
  creditsMainTitle: HTMLElement;
  creditsSubMeta: HTMLElement;
  creditsChapters: HTMLElement;
}

export interface CreditsCallbacks {
  onClose?: () => void;
  onJumpStage: (stageIdx: number) => void;
}

export class CreditsFinaleV2 {
  dom: CreditsDomRefs;
  data: typeof JOURNEY_STORY_DATA;
  callbacks: CreditsCallbacks;

  isOpen = false;
  lang: SiteLang = 'zh';
  reducedMotion = false;

  autoScrollEnabled = true;
  userPaused = false;
  isHoveringCard = false;
  scrollSpeedPxPerSec = 42;
  virtualScrollTop = 0;
  upwardEscapeAccum = 0;
  lastEscapeWheelAt = 0;
  touchStartY: number | null = null;
  openGraceUntil = 0;
  previousFocus: Element | null = null;

  chapterEls: HTMLButtonElement[] = [];
  railEls: HTMLButtonElement[] = [];

  constructor(
    dom: CreditsDomRefs,
    storyData: typeof JOURNEY_STORY_DATA,
    callbacks: CreditsCallbacks
  ) {
    this.dom = dom;
    this.data = storyData;
    this.callbacks = callbacks;

    this._renderChapters();
    this._bindEvents();
    this.applyLanguage(this.lang);
  }

  setReducedMotion(flag: boolean): void {
    this.reducedMotion = flag;
    if (flag) {
      this.autoScrollEnabled = false;
    }
  }

  private _t(obj: string | Partial<BilingualText> | undefined): string {
    if (!obj) return '';
    return typeof obj === 'string' ? obj : obj[this.lang] || obj.zh || obj.en || '';
  }

  private _renderChapters(): void {
    const container = this.dom.creditsChapters;
    const rail = this.dom.cinemaChapterRail;
    container.innerHTML = '';
    rail.innerHTML = '';

    this.chapterEls = [];
    this.railEls = [];

    this.data.stages.forEach((stage, idx) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'credit-chapter-card';
      card.dataset.stageIndex = String(idx);
      card.dataset.stageId = stage.id;
      card.style.setProperty('--chapter-accent', stage.accent);

      card.addEventListener('click', () => {
        this.close({ silent: true });
        this.callbacks.onJumpStage(idx);
      });

      card.addEventListener('mouseenter', () => {
        if (performance.now() >= this.openGraceUntil) {
          this.isHoveringCard = true;
        }
      });
      card.addEventListener('mouseleave', () => {
        this.isHoveringCard = false;
      });

      container.appendChild(card);
      this.chapterEls.push(card);

      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'cinema-rail-dot';
      dot.dataset.target = `chapter-${idx}`;
      dot.textContent = stage.code;
      dot.addEventListener('click', () => {
        this.userPaused = true;
        card.scrollIntoView({
          behavior: this.reducedMotion ? 'auto' : 'smooth',
          block: 'center',
        });
      });
      rail.appendChild(dot);
      this.railEls.push(dot);
    });
  }

  applyLanguage(lang: SiteLang): void {
    this.lang = lang;
    const ui = this.data.ui;

    this.dom.cinemaBrand.textContent = this._t(ui.cinemaBrand);
    this.dom.creditsKicker.textContent = this._t(ui.creditsKicker);
    this.dom.creditsMainTitle.textContent = this._t(ui.creditsTitle);
    this.dom.creditsSubMeta.textContent = this._t(ui.creditsMeta);

    this.data.stages.forEach((stage, idx) => {
      const el = this.chapterEls[idx];
      if (!el) return;
      const act = lang === 'zh' ? stage.actZh : stage.actEn;
      const landmarkText = this._t(stage.landmark).trim();
      const titleText = this._t(stage.title).trim();
      const roleText = this._t(stage.role).trim();
      const summaryLine = this._t(stage.summary).trim();

      el.replaceChildren();

      const topMeta = document.createElement('div');
      topMeta.className = 'chapter-top-meta';

      const sealGroup = document.createElement('div');
      sealGroup.className = 'chapter-seal-group';

      const codeEl = document.createElement('span');
      codeEl.className = 'chapter-code';
      codeEl.textContent = stage.code;

      const actEl = document.createElement('span');
      actEl.className = 'chapter-act';
      actEl.textContent = act;

      sealGroup.append(codeEl, actEl);

      const yearsEl = document.createElement('span');
      yearsEl.className = 'chapter-years';
      yearsEl.textContent = stage.years;

      topMeta.append(sealGroup, yearsEl);
      el.append(topMeta);

      if (landmarkText) {
        const landmarkEl = document.createElement('h3');
        landmarkEl.className = 'chapter-landmark';
        landmarkEl.textContent = landmarkText;
        el.append(landmarkEl);
      }

      if (titleText) {
        const titleEl = document.createElement('div');
        titleEl.className = 'chapter-title';
        titleEl.textContent = titleText;
        el.append(titleEl);
      }

      if (roleText) {
        const roleEl = document.createElement('p');
        roleEl.className = 'chapter-role';
        roleEl.textContent = roleText;
        el.append(roleEl);
      }

      if (summaryLine) {
        const summaryEl = document.createElement('p');
        summaryEl.className = 'chapter-summary';
        summaryEl.textContent = summaryLine;
        el.append(summaryEl);
      }

      const footerEl = document.createElement('div');
      footerEl.className = 'chapter-footer';

      const badgesEl = document.createElement('div');
      badgesEl.className = 'chapter-badges';
      stage.metrics.forEach((m) => {
        const txt = this._t(m).trim();
        if (!txt) return;
        const badge = document.createElement('span');
        badge.className = 'chapter-badge';
        badge.textContent = txt;
        badgesEl.append(badge);
      });

      const jumpLink = document.createElement('span');
      jumpLink.className = 'chapter-jump-link';
      jumpLink.textContent = `${this._t(ui.creditsJump)} ↗`;

      footerEl.append(badgesEl, jumpLink);
      el.append(footerEl);
    });
  }

  private _bindEvents(): void {
    this.dom.cinemaOverlay.inert = true;
    this.dom.cinemaOverlay.addEventListener('keydown', (ev) => {
      if (!this.isOpen) return;
      if (ev.key === 'Escape') {
        ev.preventDefault();
        ev.stopPropagation();
        this.close();
        return;
      }
      if (ev.key === 'Tab') {
        const focusables = Array.from(
          this.dom.cinemaOverlay.querySelectorAll<HTMLElement>(
            'button:not([disabled]),[tabindex="0"],a[href]'
          )
        ).filter((el) => el.offsetWidth > 0);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (
          ev.shiftKey &&
          (document.activeElement === first || document.activeElement === this.dom.cinemaScrollFrame)
        ) {
          ev.preventDefault();
          last.focus();
        } else if (!ev.shiftKey && document.activeElement === last) {
          ev.preventDefault();
          first.focus();
        }
      }
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(ev.key)) {
        this.userPaused = true;
      }
    });

    const frame = this.dom.cinemaScrollFrame;
    this.dom.cinemaOverlay.addEventListener(
      'wheel',
      (e) => {
        if (!this.isOpen) return;
        e.stopPropagation();
        if (!this.userPaused && Math.abs(e.deltaY) > 6) {
          this.userPaused = true;
        }
        const now = performance.now();
        if (now < this.openGraceUntil) return;

        const atOrNearTop = frame.scrollTop <= 24;
        if (e.ctrlKey || e.metaKey) return;
        const targetNode = e.target as Node | null;
        if (e.cancelable && (!targetNode || !frame.contains(targetNode))) {
          frame.scrollTop +=
            e.deltaY * (e.deltaMode === 1 ? 20 : e.deltaMode === 2 ? frame.clientHeight : 1);
          e.preventDefault();
        }
        if (atOrNearTop && e.deltaY < 0) {
          if (now - this.lastEscapeWheelAt > 420) this.upwardEscapeAccum = 0;
          this.lastEscapeWheelAt = now;
          this.upwardEscapeAccum += Math.abs(e.deltaY);
          if (this.upwardEscapeAccum >= 80) {
            e.preventDefault();
            this.upwardEscapeAccum = 0;
            this.close();
          }
        } else {
          this.upwardEscapeAccum = 0;
        }
      },
      { passive: false }
    );

    frame.addEventListener(
      'scroll',
      () => {
        if (!this.isOpen) return;
        if (Math.abs(frame.scrollTop - this.virtualScrollTop) > 2) {
          this.virtualScrollTop = frame.scrollTop;
        }
        this._updateScrollVisuals();
      },
      { passive: true }
    );

    frame.addEventListener(
      'touchstart',
      (e) => {
        if (!this.isOpen || e.touches.length !== 1) return;
        this.touchStartY = e.touches[0].clientY;
        this.userPaused = true;
      },
      { passive: true }
    );

    frame.addEventListener(
      'touchend',
      (e) => {
        if (!this.isOpen || this.touchStartY === null) return;
        const dy = (e.changedTouches[0]?.clientY ?? this.touchStartY) - this.touchStartY;
        this.touchStartY = null;
        if (frame.scrollTop <= 2 && dy > 78 && performance.now() >= this.openGraceUntil) {
          this.close();
        }
      },
      { passive: true }
    );
  }

  open(): void {
    if (this.isOpen) return;
    this.isOpen = true;
    this.userPaused = false;
    this.isHoveringCard = false;
    this.autoScrollEnabled = !this.reducedMotion;
    this.virtualScrollTop = 0;
    this.upwardEscapeAccum = 0;
    this.openGraceUntil = performance.now();
    this.previousFocus = document.activeElement;

    this.dom.appRoot.classList.add('is-credits-open');
    document.body.classList.add('k5-credits-open');
    window.__OSCAR_DIRECTOR__?.syncModalState?.();
    this.dom.cinemaOverlay.classList.add('is-open');
    this.dom.cinemaOverlay.inert = false;
    this.dom.cinemaOverlay.setAttribute('aria-hidden', 'false');
    this.dom.cinemaScrollFrame.tabIndex = -1;
    this.dom.cinemaScrollFrame.focus({ preventScroll: true });
    this.dom.cinemaScrollFrame.scrollTop = 0;

    this._updateScrollVisuals();
  }

  close(opts: { silent?: boolean } = {}): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.isHoveringCard = false;
    this.dom.appRoot.classList.remove('is-credits-open');
    document.body.classList.remove('k5-credits-open');
    window.__OSCAR_DIRECTOR__?.syncModalState?.();
    this.dom.cinemaOverlay.classList.remove('is-open');
    this.dom.cinemaOverlay.inert = true;
    this.dom.cinemaOverlay.setAttribute('aria-hidden', 'true');

    const prevEl = this.previousFocus;
    const target =
      prevEl instanceof HTMLElement &&
      prevEl.isConnected &&
      prevEl.closest('#sec-journey')
        ? prevEl
        : this.dom.creditsTopBtn || this.dom.trailTrack || null;
    target?.focus({ preventScroll: true });

    if (!opts.silent) {
      this.callbacks.onClose?.();
    }
  }

  tick(dt: number): void {
    if (!this.isOpen) return;
    const frame = this.dom.cinemaScrollFrame;
    const maxScroll = Math.max(0, frame.scrollHeight - frame.clientHeight);
    if (
      this.autoScrollEnabled &&
      !this.userPaused &&
      !this.isHoveringCard &&
      !this.reducedMotion &&
      maxScroll > 0
    ) {
      if (this.virtualScrollTop < maxScroll - 0.5) {
        this.virtualScrollTop = Math.min(
          maxScroll,
          this.virtualScrollTop + this.scrollSpeedPxPerSec * dt
        );
        frame.scrollTop = Math.round(this.virtualScrollTop);
      }
    }
    this._updateScrollVisuals();
  }

  private _updateScrollVisuals(): void {
    const frame = this.dom.cinemaScrollFrame;
    const maxScroll = Math.max(1, frame.scrollHeight - frame.clientHeight);
    const ratio = Math.min(1, Math.max(0, frame.scrollTop / maxScroll));
    this.dom.cinemaProgressFill.style.transform = `scaleX(${ratio.toFixed(4)})`;

    const frameRect = frame.getBoundingClientRect();
    const centerY = frameRect.top + frameRect.height * 0.5;
    let bestIdx = 0;
    let bestDist = Infinity;

    this.chapterEls.forEach((el, idx) => {
      const r = el.getBoundingClientRect();
      const d = Math.abs((r.top + r.bottom) * 0.5 - centerY);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = idx;
      }
    });

    this.chapterEls.forEach((el, idx) => {
      el.classList.toggle('is-spotlight', idx === bestIdx);
    });
    this.railEls.forEach((el, idx) => {
      el.classList.toggle('is-current', idx === bestIdx);
    });
  }
}
