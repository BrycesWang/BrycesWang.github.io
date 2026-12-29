/**
 * 01 Atelier — Three Tactile Mechanical Close-Up Studies:
 * 1. AtelierBookModal — Oxblood buckram hardcover, two-sided hinged unfold/close,
 *    14-strip tangent-integrated constrained curved 3D page bend with reversible mid-turn interrupt
 * 2. AtelierVinylModal — Oiled walnut direct-drive console, stroboscope platter, angular velocity
 *    inertia motor, 3D sleeve-to-platter disc flight, gimbaled tonearm, 4-format offline importer,
 *    strict distinction between studio demos, mounted local audio, and metadata-only playlist entries
 * 3. AtelierProjectorModal — Olive-enamel & brass 16mm SVG mechanical rig, dual 5-cutout dynamic reels,
 *    continuous 16mm celluloid transport with meshing gears motor, optical beam cone & linen screen
 */

import {
  ATELIER_ART,
  ATELIER_I18N,
  type AtelierBookItem,
  type AtelierVinylTrack,
} from '../../../data/atelier';
import type { SiteLang } from '../../../data/site';
import {
  AtelierPlaylistParser,
  formatDuration,
  type AtelierAudioEngine,
  type ParsedPlaylistResult,
} from './bus';
import { escHtml, pad2 } from './folio';
import type { ProjectorPhase } from './propfx';

function t(lang: SiteLang, zh: string, en: string): string {
  return lang === 'en' ? en : zh;
}

// ==================== 1. HARDCOVER READING LOG ====================

function createHingeCover(cover: Element): HTMLDivElement {
  const wrap = document.createElement('div');
  wrap.className = 'af-hinge';
  wrap.setAttribute('aria-hidden', 'true');
  const front = cover.cloneNode(true) as HTMLElement;
  front.classList.add('af-hinge-front');
  front.removeAttribute('tabindex');
  const back = document.createElement('div');
  back.className = 'af-hinge-back';
  wrap.append(front, back);
  return wrap;
}

export function shutBookAnimation(
  host: HTMLElement,
  audio: AtelierAudioEngine,
  reducedMotion: boolean
): void {
  const deck = host.querySelector<HTMLElement>('.book-spread-3d');
  const cover = host.querySelector<HTMLElement>('.book-hardcover-closed');
  if (!deck || !cover || reducedMotion || !deck.offsetWidth) return;
  deck.animate(
    [{ transform: 'none' }, { transform: 'scale(.92) rotateX(5deg)', opacity: 0.12 }],
    { duration: 280, easing: 'cubic-bezier(0.23,1,0.32,1)', fill: 'forwards' }
  );
  const closing = createHingeCover(cover);
  deck.append(closing);
  closing.animate(
    [
      { transform: 'rotateY(-172deg)' },
      { transform: 'rotateY(-24deg)', offset: 0.68 },
      { transform: 'rotateY(0deg)' },
    ],
    { duration: 270, easing: 'cubic-bezier(0.23,1,0.32,1)', fill: 'forwards' }
  );
  audio.playPageTurn(-1);
}

export interface BookModalDeps {
  audio: AtelierAudioEngine;
  onClose: () => void;
  isReducedMotion: () => boolean;
}

export interface BookStateSnapshot {
  open: boolean;
  closed: boolean;
  bookIndex: number;
  total: number;
  turning: boolean;
}

export class AtelierBookModal {
  host: HTMLElement;
  audio: AtelierAudioEngine;
  onClose: () => void;
  private isReducedMotion: () => boolean;

  lang: SiteLang = 'zh';
  open = false;
  isCoverClosed = true;
  bookIndex = 0;
  isTurning = false;
  turnDir = 0;
  turnFromIndex = 0;
  turnToIndex = 0;

  private _unfoldTimer: ReturnType<typeof setTimeout> | null = null;
  private _atTurn = 0;
  private _atOpening = false;
  private _atNext: number | null = null;
  private _atReverse = false;
  private _atBend: ((u: number) => void) | null = null;

  constructor(hostEl: HTMLElement, deps: BookModalDeps) {
    this.host = hostEl;
    this.audio = deps.audio;
    this.onClose = deps.onClose;
    this.isReducedMotion = deps.isReducedMotion;
    this._bindEvents();
  }

  setLang(lang: SiteLang): void {
    this.lang = lang;
    if (this.open) this.render();
    else this.host.innerHTML = '';
  }

  show(): void {
    this.open = true;
    this.isCoverClosed = true;
    this.isTurning = false;
    this.host.classList.add('is-open');
    this.host.setAttribute('aria-hidden', 'false');
    this.render();
    if (this._unfoldTimer) clearTimeout(this._unfoldTimer);
    this._unfoldTimer = setTimeout(
      () => {
        if (this.open && this.isCoverClosed) {
          this.unfoldBook();
        }
      },
      this.isReducedMotion() ? 1 : 720
    );
  }

  unfoldBook(): void {
    if (!this.isCoverClosed) return;
    this.isCoverClosed = false;
    this._atOpening = true;
    this.audio.playPageTurn(1);
    this.render();
  }

  hide(): void {
    if (this._unfoldTimer) {
      clearTimeout(this._unfoldTimer);
      this._unfoldTimer = null;
    }
    cancelAnimationFrame(this._atTurn);
    this._atOpening = false;
    this._atNext = null;
    this._atReverse = false;
    this._atBend = null;
    this.isCoverClosed = true;
    this.open = false;
    this.isTurning = false;
    this.turnDir = 0;
    this.host.classList.remove('is-open');
    this.host.setAttribute('aria-hidden', 'true');
  }

  flip(dir: number): void {
    if (this.isCoverClosed) {
      this.unfoldBook();
      return;
    }
    if (this.isTurning) {
      if (dir !== this.turnDir) {
        this._atReverse = true;
        this._atNext = null;
      } else if (this._atReverse) {
        this._atReverse = false;
      } else {
        this._atNext = this.turnToIndex + dir;
      }
      return;
    }
    this.goTo(this.bookIndex + dir);
  }

  goTo(i: number): void {
    if (!this.open || i < 0 || i >= ATELIER_I18N.books.length) return;
    if (this.isCoverClosed) {
      this.bookIndex = i;
      this.unfoldBook();
      return;
    }
    if (this.isTurning) {
      this._atNext = i;
      return;
    }
    if (i === this.bookIndex) return;

    this.turnDir = i > this.bookIndex ? 1 : -1;
    this.turnFromIndex = this.bookIndex;
    this.turnToIndex = i;
    this._atReverse = false;
    this.audio.playPageTurn(this.turnDir);

    const reduced = this.isReducedMotion();
    if (reduced || window.innerWidth <= 768) {
      this.bookIndex = i;
      this.render();
      if (!reduced) {
        this.host
          .querySelector<HTMLElement>('.book-spread-3d')
          ?.animate(
            [{ opacity: 0.55, transform: `translateX(${this.turnDir * 14}px)` }, { opacity: 1, transform: 'none' }],
            { duration: 240, easing: 'cubic-bezier(0.23,1,0.32,1)' }
          );
      }
      return;
    }

    this.isTurning = true;
    this.render();
    let last = performance.now();
    let p = 0;
    const go = (now: number) => {
      if (!this.open) return;
      p = Math.min(1, Math.max(0, p + ((now - last) * (this._atReverse ? -1 : 1)) / 590));
      last = now;
      const ease = p * p * (3 - 2 * p);
      this._atBend?.(this.turnDir > 0 ? ease : 1 - ease);
      if (p === 1 || (this._atReverse && p <= 0)) {
        if (p === 1) this.bookIndex = i;
        this.isTurning = false;
        this.turnDir = 0;
        this._atBend = null;
        const next = this._atNext;
        this._atNext = null;
        this.render();
        if (next != null) this.goTo(next);
      } else {
        this._atTurn = requestAnimationFrame(go);
      }
    };
    this._atTurn = requestAnimationFrame(go);
  }

  private _bindEvents(): void {
    this.host.addEventListener('click', (e) => {
      if (e.target === this.host) {
        this.onClose();
        return;
      }
      const target = e.target as HTMLElement | null;
      const el = target?.closest<HTMLElement>('[data-book-action]');
      if (!el) return;
      const act = el.dataset.bookAction;
      if (act === 'close') this.onClose();
      else if (act === 'unfold') this.unfoldBook();
      else if (act === 'prev') this.flip(-1);
      else if (act === 'next') this.flip(1);
      else if (act === 'goto') this.goTo(Number(el.dataset.index || 0));
    });
  }

  private _renderLeftPageContent(book: AtelierBookItem): string {
    const lang = this.lang;
    return `
      <div class="book-plate-wrap">
        ${ATELIER_ART.bookPlateMarkup(book)}
      </div>
      <div class="book-plate-caption">
        <span class="book-tag">${escHtml(book.tag[lang])}</span>
        <span class="book-year">${escHtml(book.year)}</span>
      </div>
    `;
  }

  private _renderRightPageContent(book: AtelierBookItem, idx: number, total: number): string {
    const lang = this.lang;
    const ui = ATELIER_I18N.ui[lang];
    const pageLabel = ui.bookPageLabel
      .replace('{n}', String(idx + 1))
      .replace('{total}', String(total));
    return `
      <div class="book-meta-row">
        <span>${escHtml(pageLabel)}</span>
        <span class="book-foley-badge">${escHtml(ui.bookSoundTag)}</span>
      </div>
      <h3 class="book-title">${escHtml(book.title[lang])}</h3>
      <div class="book-author">${escHtml(book.author[lang])}</div>
      <div class="book-divider"></div>
      <p class="book-note">${escHtml(book.note[lang])}</p>
      <blockquote class="book-quote">${escHtml(book.quote[lang])}</blockquote>
    `;
  }

  render(): void {
    const lang = this.lang;
    const ui = ATELIER_I18N.ui[lang];
    const books = ATELIER_I18N.books;
    const total = books.length;

    const leftBook = this.isTurning
      ? this.turnDir > 0
        ? books[this.turnFromIndex]
        : books[this.turnToIndex]
      : books[this.bookIndex];
    const rightIdx = this.isTurning
      ? this.turnDir > 0
        ? this.turnToIndex
        : this.turnFromIndex
      : this.bookIndex;
    const rightBook = books[rightIdx];

    let leafHtml = '';
    if (this.isTurning) {
      if (this.turnDir > 0) {
        leafHtml = `
          <div class="book-turning-leaf dir-next">
            <div class="leaf-face leaf-front">${this._renderRightPageContent(books[this.turnFromIndex], this.turnFromIndex, total)}</div>
            <div class="leaf-face leaf-back">${this._renderLeftPageContent(books[this.turnToIndex])}</div>
          </div>`;
      } else {
        leafHtml = `
          <div class="book-turning-leaf dir-prev">
            <div class="leaf-face leaf-front">${this._renderRightPageContent(books[this.turnToIndex], this.turnToIndex, total)}</div>
            <div class="leaf-face leaf-back">${this._renderLeftPageContent(books[this.turnFromIndex])}</div>
          </div>`;
      }
    }

    const ratio = this.bookIndex / Math.max(1, books.length - 1);
    const lStack = Math.round(3 + ratio * 7);
    const rStack = Math.round(10 - ratio * 7);

    this.host.innerHTML = `
      <div class="modal-shell book-shell" role="dialog" aria-modal="true" aria-label="${escHtml(ui.navBook)}">
        <div class="modal-head">
          <div>
            <div class="modal-eyebrow">${escHtml(ui.navBook)} · EX LIBRIS</div>
            <div class="modal-subnote">${escHtml(ui.scrollTip)}</div>
          </div>
          <button type="button" class="studio-close-btn" data-book-action="close">${escHtml(ui.close)}</button>
        </div>

        <div class="book-stage ${this.isCoverClosed ? 'is-closed' : 'is-unfolded'} ${this.isTurning ? 'is-turning' : ''}">
          <div class="book-hardcover-closed" data-book-action="unfold" role="button" tabindex="0">
            <div class="hardcover-spine"></div>
            <div class="hardcover-foil">
              <div class="foil-eyebrow">ATELIER EDITION</div>
              <div class="foil-title">EX LIBRIS</div>
              <div class="foil-sub">${escHtml(ui.bookCoverSub)}</div>
              <div class="foil-cta">${escHtml(ui.bookCoverPrompt)}</div>
            </div>
            <div class="hardcover-ribbon"></div>
            <span class="af-mark" aria-hidden="true">✥</span>
            <span class="af-foreedge" aria-hidden="true"></span>
          </div>

          <div class="book-spread-3d" style="--af-lstack:${lStack}px;--af-rstack:${rStack}px">
            <span class="af-stack-left" aria-hidden="true"></span>
            <span class="af-stack-right" aria-hidden="true"></span>
            <div class="book-board-back"></div>
            <div class="book-page book-page-left" data-book-action="prev" title="${escHtml(ui.bookPrev)}">
              ${this._renderLeftPageContent(leftBook)}
              <div class="page-gutter-shadow left"></div>
            </div>
            <div class="book-page book-page-right" data-book-action="next" title="${escHtml(ui.bookNext)}">
              ${this._renderRightPageContent(rightBook, rightIdx, total)}
              <div class="page-gutter-shadow right"></div>
            </div>
            <div class="book-spine-crease"></div>
            ${leafHtml}
            <div class="book-ribbon-marker"></div>
          </div>
        </div>

        <div class="modal-foot">
          <button type="button" class="studio-nav-btn" data-book-action="prev" ${!this.isCoverClosed && this.bookIndex === 0 ? 'disabled' : ''}>${escHtml(ui.bookPrev)}</button>
          <div class="book-dots">
            ${books
              .map(
                (b, i) => `
              <button type="button" class="book-dot ${i === this.bookIndex ? 'is-active' : ''}"
                data-book-action="goto" data-index="${i}"
                aria-current="${i === this.bookIndex}"
                aria-label="${escHtml(b.title[lang])}" title="${escHtml(b.title[lang])}">${pad2(i + 1)}</button>`
              )
              .join('')}
          </div>
          <button type="button" class="studio-nav-btn" data-book-action="next" ${!this.isCoverClosed && this.bookIndex === total - 1 ? 'disabled' : ''}>${escHtml(ui.bookNext)}</button>
        </div>
      </div>
    `;

    const face = this.host.querySelector<HTMLElement>('.book-hardcover-closed');
    const spread = this.host.querySelector<HTMLElement>('.book-spread-3d');
    if (this._atOpening && !this.isReducedMotion() && face && spread && window.innerWidth > 768) {
      this._atOpening = false;
      const openHinge = createHingeCover(face);
      spread.append(openHinge);
      openHinge.animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-179deg)' }], {
        duration: 640,
        easing: 'cubic-bezier(0.23,1,0.32,1)',
      }).onfinish = () => openHinge.remove();
      spread.animate(
        [{ transform: 'translateX(-14%) rotateX(3.5deg)' }, { transform: 'none' }],
        { duration: 620, easing: 'cubic-bezier(0.23,1,0.32,1)' }
      );
    } else {
      this._atOpening = false;
    }

    if (!this.isTurning) return;
    const leaf = this.host.querySelector<HTMLElement>('.book-turning-leaf');
    if (!leaf) return;
    const faces = Array.from(leaf.children) as HTMLElement[];
    const w = leaf.offsetWidth;
    if (w < 40 || window.innerWidth <= 768) {
      leaf.style.display = 'none';
      this.host
        .querySelector<HTMLElement>('.book-page-right')
        ?.animate(
          [{ opacity: 0.45, transform: `translateX(${this.turnDir * 16}px)` }, { opacity: 1, transform: 'none' }],
          { duration: 260, easing: 'cubic-bezier(0.23,1,0.32,1)' }
        );
      return;
    }

    // 14-strip tangent-integrated constrained curved 3D page bend
    const count = 14;
    const stripW = w / count;
    leaf.replaceChildren();
    leaf.style.transform = 'none';
    leaf.style.transition = 'none';
    const strips = Array.from({ length: count }, (_, j) => {
      const s = document.createElement('div');
      s.className = 'af-segment';
      s.style.width = `${stripW + 0.8}px`;
      for (let k = 0; k < 2; k++) {
        const side = document.createElement('div');
        side.className = 'af-plane' + (k ? ' af-verso' : '');
        const body = faces[k].cloneNode(true) as HTMLElement;
        body.style.width = `${w}px`;
        body.style.left = `${-(k ? count - 1 - j : j) * stripW}px`;
        body.style.transform = 'none';
        side.append(body);
        s.append(side);
      }
      leaf.append(s);
      return s;
    });

    this._atBend = (u: number) => {
      let x = 0;
      let z = 0;
      const arc = Math.sin(Math.PI * u);
      const dir = this.turnDir;
      for (let j = 0; j < count; j++) {
        const a = Math.PI * (u + arc * (0.5 - (j + 0.5) / count) * 0.34 * dir);
        const s = strips[j];
        s.style.transform = `translate3d(${x.toFixed(2)}px,0,${(z + 0.5).toFixed(2)}px) rotateY(${-a}rad)`;
        s.style.setProperty('--shade', String(((0.14 + 0.22 * (1 - j / count)) * Math.abs(Math.sin(a))).toFixed(3)));
        x += stripW * Math.cos(a);
        z += stripW * Math.sin(a);
      }
      leaf.parentElement?.style.setProperty('--af-backshade', String((0.34 * arc).toFixed(3)));
    };
    this._atBend(this.turnDir > 0 ? 0 : 1);
  }

  getState(): BookStateSnapshot {
    return {
      open: this.open,
      closed: this.isCoverClosed,
      bookIndex: this.bookIndex,
      total: ATELIER_I18N.books.length,
      turning: this.isTurning,
    };
  }
}

// ==================== 2. WALNUT DIRECT-DRIVE VINYL CONSOLE ====================

export function returnTonearmAnimation(host: HTMLElement, reducedMotion: boolean): void {
  if (reducedMotion) return;
  const arm = host.querySelector<HTMLElement>('.tonearm-pivot');
  if (!arm) return;
  arm.animate(
    [
      { transform: getComputedStyle(arm).transform },
      { transform: 'rotate(18deg) translateZ(6px)', offset: 0.26 },
      { transform: 'rotate(-14deg)' },
    ],
    { duration: 300, easing: 'cubic-bezier(0.23,1,0.32,1)', fill: 'forwards' }
  );
}

export type VinylPlayState = 'idle' | 'dropping' | 'playing' | 'paused';

export interface VinylModalDeps {
  audio: AtelierAudioEngine;
  portal: HTMLElement;
  onClose: () => void;
  onToast: (msg: string) => void;
  onPlayStateChange: (playing: boolean) => void;
  onLabelColorChange: (color: string) => void;
  isReducedMotion: () => boolean;
}

export interface VinylStateSnapshot {
  open: boolean;
  state: VinylPlayState;
  activeTrackIndex: number;
  queueLength: number;
  crackleOn: boolean;
}

interface ImportFeedbackState {
  ok: boolean;
  count?: number;
  format?: string | null;
  isLocal?: boolean;
}

export class AtelierVinylModal {
  host: HTMLElement;
  audio: AtelierAudioEngine;
  portal: HTMLElement;
  onClose: () => void;
  onToast: (msg: string) => void;
  onPlayStateChange: (playing: boolean) => void;
  onLabelColorChange: (color: string) => void;
  private isReducedMotion: () => boolean;

  lang: SiteLang = 'zh';
  open = false;
  queue: AtelierVinylTrack[];
  activeTrackIndex = 0;
  state: VinylPlayState = 'idle';
  crackleOn = true;
  importerOpen = false;
  importFeedback: ImportFeedbackState | null = null;
  importText = '';
  elapsedSec = 0;

  private _dropTimer: ReturnType<typeof setTimeout> | null = null;
  private _progTimer: ReturnType<typeof setInterval> | null = null;
  private _atRotor = 0;
  private _atSpeed = 0;
  private _atAngle = 0;
  private _atDropped = 0;
  private _atHandle: HTMLElement | null = null;

  constructor(hostEl: HTMLElement, deps: VinylModalDeps) {
    this.host = hostEl;
    this.audio = deps.audio;
    this.portal = deps.portal;
    this.onClose = deps.onClose;
    this.onToast = deps.onToast;
    this.onPlayStateChange = deps.onPlayStateChange;
    this.onLabelColorChange = deps.onLabelColorChange;
    this.isReducedMotion = deps.isReducedMotion;
    this.queue = ATELIER_I18N.vinyls.map((v) => ({ ...v }));
    this._bindEvents();
  }

  setLang(lang: SiteLang): void {
    this.lang = lang;
    if (this.open) this.render();
    else this.host.innerHTML = '';
  }

  show(): void {
    this.open = true;
    this.host.classList.add('is-open');
    this.host.setAttribute('aria-hidden', 'false');
    this.render();
  }

  private _stopInternal(): void {
    if (this._dropTimer) {
      clearTimeout(this._dropTimer);
      this._dropTimer = null;
    }
    if (this._progTimer) {
      clearInterval(this._progTimer);
      this._progTimer = null;
    }
    cancelAnimationFrame(this._atRotor);
    this._atHandle?.remove();
    this._atHandle = null;
    this.audio.stopVinylPlayback();
    this.audio.atQuiet();
    this.onPlayStateChange(false);
  }

  hide(): void {
    if (this.open) this._stopInternal();
    this.state = 'idle';
    this.elapsedSec = 0;
    this._atSpeed = 0;
    this.importerOpen = false;
    this.open = false;
    this.host.classList.remove('is-open');
    this.host.setAttribute('aria-hidden', 'true');
  }

  private _startPlatterMotor(): void {
    cancelAnimationFrame(this._atRotor);
    const face = this.host.querySelector<HTMLElement>('.vinyl-label');
    const grooves = this.host.querySelector<HTMLElement>('.vinyl-grooves');
    if (!face || !grooves || this.isReducedMotion() || !this.open) return;

    let prev = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - prev) / 1000);
      prev = now;
      const drive =
        this.state === 'playing' || (this.state === 'dropping' && now - this._atDropped > 480);
      this._atSpeed += ((drive ? 200 : 0) - this._atSpeed) * (1 - Math.exp(-dt * (drive ? 5.6 : 3.8)));
      this._atAngle = (this._atAngle + dt * this._atSpeed) % 360;
      face.style.rotate = `${this._atAngle.toFixed(2)}deg`;
      grooves.style.rotate = `${this._atAngle.toFixed(2)}deg`;
      if (
        this.open &&
        (drive || this.state === 'dropping' || this._atSpeed > 0.35) &&
        !document.hidden
      ) {
        this._atRotor = requestAnimationFrame(tick);
      }
    };
    tick(prev);
  }

  private _animateRecordFlight(eject = false): void {
    if (this.isReducedMotion()) return;
    const disc = this.host.querySelector<HTMLElement>('.vinyl-disc');
    const dst = this.host.querySelector<HTMLElement>('.turntable-platter');
    const sleeve =
      this.host.querySelector<HTMLElement>('.is-selected .sleeve-art') ||
      this.host.querySelector<HTMLElement>('.vinyl-section-head');
    const shell = this.host.querySelector<HTMLElement>('.modal-shell');
    if (!disc || !dst || !sleeve || !shell) return;

    const a = sleeve.getBoundingClientRect();
    const b = dst.getBoundingClientRect();
    const m = shell.getBoundingClientRect();
    if (a.y > m.bottom || a.bottom < m.top || b.width < 40) return;

    const dx = a.x + a.width / 2 - b.x - b.width / 2;
    const dy = a.y + a.height / 2 - b.y - b.height / 2;
    const r = (Math.min(a.width, a.height) * 0.92) / b.width;
    const fly = disc.cloneNode(true) as HTMLElement;
    fly.className = 'vinyl-disc af-in-hand';
    fly.setAttribute('aria-hidden', 'true');
    fly.style.cssText = `position:fixed;left:${b.x}px;top:${b.y}px;width:${b.width}px;height:${b.height}px;z-index:45;pointer-events:none;opacity:1`;
    this.portal.append(fly);
    this._atHandle = fly;

    const pose = (x: number, y: number, s: number, tilt: number) =>
      `translate(${x}px,${y}px) scale(${s}) perspective(740px) rotateX(${tilt}deg)`;
    const motion = fly.animate(
      [
        { transform: pose(dx, dy, r, 0), clipPath: 'inset(0 0 85% 0)', offset: 0 },
        { transform: pose(dx, dy - a.height * 0.46, r, 10), clipPath: 'inset(0 0 35% 0)', offset: 0.24 },
        { transform: pose(dx * 0.58, dy * 0.62 - 38, Math.max(0.56, r), 24), clipPath: 'inset(0)', offset: 0.52 },
        { transform: pose(0, -9, 1.03, 10), clipPath: 'inset(0)', offset: 0.88 },
        { transform: pose(0, 0, 1, 0), clipPath: 'inset(0)', offset: 1 },
      ],
      {
        duration: eject ? 500 : 660,
        easing: 'cubic-bezier(0.23,1,0.32,1)',
        direction: eject ? 'reverse' : 'normal',
        fill: 'both',
        delay: eject ? 180 : 0,
      }
    );
    motion.onfinish = () => {
      fly.remove();
      disc.style.visibility = '';
      this._atHandle = null;
    };
    disc.style.visibility = 'hidden';
  }

  private _startPlayback(): void {
    if (!this.open || document.hidden) return;
    this.state = 'playing';
    const cur = this.queue[this.activeTrackIndex];
    this.onLabelColorChange(cur?.labelColor || '#C98A4B');
    this.audio.atMediaError = () => {
      this._stopInternal();
      this.state = 'idle';
      this.render();
      this.onToast(
        t(this.lang, '音频无法播放，请检查本地文件格式', 'Audio unavailable. Check the local file.')
      );
    };
    this.audio.playStylusDrop();
    this.audio.setVinylCrackle(this.crackleOn);
    this.audio.startVinylPlayback(cur, this.elapsedSec);
    this.onPlayStateChange(true);
    this.render();

    const startTime = performance.now();
    const offset = this.elapsedSec;
    if (this._progTimer) clearInterval(this._progTimer);
    this._progTimer = setInterval(() => {
      if (!this.open || this.state !== 'playing') return;
      const f = this.audio.localAudioEl;
      const track = this.queue[this.activeTrackIndex];
      if (f && Number.isFinite(f.duration)) {
        track.durationSec = f.duration;
      }
      const dur = track.durationSec || 0;
      this.elapsedSec = f
        ? f.currentTime
        : (offset + (performance.now() - startTime) / 1000) % Math.max(1, dur);
      const pct = dur ? (100 * this.elapsedSec) / dur : 0;
      const tc = this.host.querySelector<HTMLElement>('.vinyl-time-cur');
      const tt = this.host.querySelector<HTMLElement>('.vinyl-time-tot');
      const pf = this.host.querySelector<HTMLElement>('.vinyl-prog-fill');
      const arm = this.host.querySelector<HTMLElement>('.tonearm-pivot');
      if (tc) tc.textContent = formatDuration(Math.floor(this.elapsedSec));
      if (tt) tt.textContent = dur ? formatDuration(Math.ceil(dur)) : '—';
      if (pf) pf.style.width = `${pct}%`;
      if (arm) arm.style.setProperty('--af-track', `${(pct * 0.11).toFixed(2)}deg`);
    }, 400);
  }

  selectAndDrop(index: number): void {
    if (!this.open || !this.queue[index]) return;
    this._stopInternal();
    this.activeTrackIndex = index;
    this.elapsedSec = 0;
    const tr = this.queue[index];
    this.onLabelColorChange(tr.labelColor || '#C98A4B');

    if (tr.isImported && !tr.isLocalAudio) {
      this.state = 'idle';
      this.render();
      this.onToast(
        t(this.lang, '仅有歌单条目，选取本地音频即可播放', 'Metadata only. Choose a local audio file to play.')
      );
      return;
    }

    this.audio.playUiTick();
    this.state = 'dropping';
    this._atDropped = performance.now();
    this._atSpeed = 0;
    this.render();
    this._animateRecordFlight(false);
    this._dropTimer = setTimeout(
      () => {
        if (this.state === 'dropping' && this.open) this._startPlayback();
      },
      this.isReducedMotion() ? 1 : 980
    );
  }

  togglePlay(): void {
    if (!this.open) return;
    if (this.state === 'playing') {
      if (this.audio.localAudioEl) this.elapsedSec = this.audio.localAudioEl.currentTime;
      this._stopInternal();
      this.state = 'paused';
      this.render();
    } else if (this.state === 'paused') {
      this._startPlayback();
    } else if (this.state === 'dropping') {
      this.eject();
    } else if (
      this.queue[this.activeTrackIndex]?.isImported &&
      !this.queue[this.activeTrackIndex]?.isLocalAudio
    ) {
      this.importerOpen = true;
      this.render();
      this.host.querySelector<HTMLInputElement>('.vinyl-file-input')?.click();
    } else {
      this.selectAndDrop(this.activeTrackIndex);
    }
  }

  eject(): void {
    this._stopInternal();
    this.state = 'idle';
    this.elapsedSec = 0;
    this.render();
    this.audio.playUiTick();
    this._animateRecordFlight(true);
  }

  nextTrack(): void {
    this.selectAndDrop((this.activeTrackIndex + 1) % this.queue.length);
  }

  prevTrack(): void {
    this.selectAndDrop((this.activeTrackIndex + this.queue.length - 1) % this.queue.length);
  }

  toggleCrackle(): void {
    this.crackleOn = !this.crackleOn;
    this.audio.setVinylCrackle(this.crackleOn);
    this.render();
  }

  importFromText(rawText: string): ParsedPlaylistResult {
    const res = AtelierPlaylistParser.parsePlaylistText(rawText);
    const ui = ATELIER_I18N.ui[this.lang];
    if (!res.ok) {
      this.importFeedback = { ok: false };
      this.render();
      return res;
    }
    const startIdx = this.queue.length;
    const palettePool: [string, string, string][] = [
      ['#E5D5BE', '#B67A4B', '#2B2018'],
      ['#D2DCD5', '#4D6B62', '#1F2A27'],
      ['#262E3E', '#D29B56', '#ECE2D2'],
      ['#3B2926', '#C28A5B', '#F0E6D8'],
    ];
    const patterns: Array<'sun' | 'rain' | 'rings' | 'arc'> = ['sun', 'rain', 'rings', 'arc'];
    res.tracks.forEach((tr, i) => {
      tr.sleevePalette = palettePool[(startIdx + i) % palettePool.length];
      tr.labelColor = palettePool[(startIdx + i) % palettePool.length][1];
      tr.pattern = patterns[(startIdx + i) % patterns.length];
      this.queue.push(tr);
    });
    this.importFeedback = { ok: true, count: res.tracks.length, format: res.format };
    const msg = ui.vinylImportedCount
      .replace('{count}', String(res.tracks.length))
      .replace('{format}', res.format || '');
    this.onToast(msg);
    this.selectAndDrop(startIdx);
    return res;
  }

  private _handleFiles(fileList: FileList | null): void {
    if (!fileList || !fileList.length) return;
    const files = Array.from(fileList);
    const audioFiles = files.filter(
      (f) => /\.(mp3|wav|m4a|ogg|flac|aac)$/i.test(f.name) || (f.type && f.type.startsWith('audio/'))
    );
    const textFiles = files.filter((f) => !audioFiles.includes(f));

    if (audioFiles.length) {
      const startIdx = this.queue.length;
      audioFiles.forEach((f, idx) => {
        const cleanName = f.name.replace(/\.[^.]+$/, '');
        const url = URL.createObjectURL(f);
        this.queue.push({
          id: `local-${Date.now()}-${idx}`,
          title: { zh: cleanName, en: cleanName },
          artist: { zh: 'Local Audio', en: 'Local Audio' },
          album: { zh: 'Mounted File', en: 'Mounted File' },
          durationSec: 0,
          preset: 'rhodes',
          audioUrl: url,
          isImported: true,
          isLocalAudio: true,
          sleevePalette: ['#30261F', '#C9A46A', '#F2E9DB'],
          labelColor: '#C9A46A',
          pattern: 'rings',
        });
      });
      this.importFeedback = { ok: true, count: audioFiles.length, isLocal: true };
      this.selectAndDrop(startIdx);
    }

    if (textFiles.length) {
      const reader = new FileReader();
      reader.onload = () => {
        this.importText = String(reader.result || '');
        if (this.open) this.importFromText(this.importText);
      };
      reader.readAsText(textFiles[0]);
    }
  }

  private _bindEvents(): void {
    this.host.addEventListener('click', (e) => {
      if (e.target === this.host) {
        this.onClose();
        return;
      }
      const target = e.target as HTMLElement | null;
      const btn = target?.closest<HTMLElement>('[data-vinyl-action]');
      if (!btn) return;
      const act = btn.dataset.vinylAction;
      if (act === 'close') this.onClose();
      else if (act === 'select') this.selectAndDrop(Number(btn.dataset.index || 0));
      else if (act === 'toggle-play') this.togglePlay();
      else if (act === 'eject') this.eject();
      else if (act === 'prev') this.prevTrack();
      else if (act === 'next') this.nextTrack();
      else if (act === 'crackle') this.toggleCrackle();
      else if (act === 'toggle-import') {
        this.importerOpen = !this.importerOpen;
        this.render();
      } else if (act === 'parse-import') {
        const ta = this.host.querySelector<HTMLTextAreaElement>('.vinyl-import-textarea');
        this.importText = ta ? ta.value : this.importText;
        this.importFromText(this.importText);
      } else if (act === 'sample') {
        const kind = btn.dataset.sample as keyof typeof AtelierPlaylistParser.SAMPLES | undefined;
        const txt = (kind && AtelierPlaylistParser.SAMPLES[kind]) || '';
        this.importText = txt;
        this.importerOpen = true;
        this.importFromText(txt);
      } else if (act === 'pick-file') {
        this.host.querySelector<HTMLInputElement>('.vinyl-file-input')?.click();
      }
    });

    this.host.addEventListener('change', (e) => {
      const target = e.target as HTMLInputElement | null;
      if (target && target.classList.contains('vinyl-file-input')) {
        this._handleFiles(target.files);
      }
    });

    this.host.addEventListener('input', (e) => {
      const target = e.target as HTMLTextAreaElement | null;
      if (target && target.classList.contains('vinyl-import-textarea')) {
        this.importText = target.value;
      }
    });
  }

  render(): void {
    const previous = this.host.querySelector<HTMLElement>('.turntable-plinth');
    const oldArm = previous?.querySelector<HTMLElement>('.tonearm-pivot');
    const oldAngle = oldArm ? getComputedStyle(oldArm).transform : 'none';

    const lang = this.lang;
    const ui = ATELIER_I18N.ui[lang];
    const cur = this.queue[this.activeTrackIndex] || this.queue[0];
    const meta = Boolean(cur.isImported && !cur.isLocalAudio);
    const dur = cur.durationSec || 0;
    const pct = dur ? Math.min(100, (this.elapsedSec / dur) * 100) : 0;

    let statusText = ui.vinylStatusIdle;
    if (meta) {
      statusText = t(lang, '仅歌单条目 · 尚未关联音频', 'Playlist entry · No local audio');
    } else if (this.state === 'dropping') {
      statusText = ui.vinylStatusDropping;
    } else if (this.state === 'playing') {
      statusText = ui.vinylStatusPlaying;
    } else if (this.state === 'paused') {
      statusText = ui.vinylStatusPaused;
    }

    let playBtnText = ui.vinylDrop;
    if (meta) playBtnText = t(lang, '选取音频', 'Choose file');
    else if (this.state === 'dropping') playBtnText = t(lang, '取消', 'Cancel');
    else if (this.state === 'playing') playBtnText = ui.vinylPause;
    else if (this.state === 'paused') playBtnText = ui.vinylResume;

    const discOnPlatter = this.state !== 'idle';
    const tonearmEngaged = this.state === 'playing' || this.state === 'paused';
    const curSleeveSrc = ATELIER_ART.vinylSleeveSrc(cur);
    const labelBgStyle = curSleeveSrc
      ? `background-image:linear-gradient(rgba(26,19,14,0.34),rgba(26,19,14,0.34)),url('${curSleeveSrc}');background-size:cover;background-position:center;`
      : `background:${escHtml(cur.labelColor || '#C9A46A')};`;

    this.host.innerHTML = `
      <div class="modal-shell vinyl-shell" role="dialog" aria-modal="true" aria-label="${escHtml(ui.vinylHeading)}">
        <div class="modal-head">
          <div>
            <div class="modal-eyebrow">${escHtml(ui.vinylHeading)}</div>
            <div class="modal-subnote">${escHtml(ui.vinylSub)}</div>
          </div>
          <button type="button" class="studio-close-btn" data-vinyl-action="close">${escHtml(ui.close)}</button>
        </div>

        <div class="vinyl-grid">
          <div class="turntable-deck state-${this.state}">
            <div class="turntable-plinth">
              <div class="turntable-platter-well">
                <span class="af-strobe-rim" aria-hidden="true"></span>
                <span class="af-mat-rings" aria-hidden="true"></span>
                <div class="turntable-platter ${this.state === 'playing' ? 'is-spinning' : ''} ${discOnPlatter ? 'has-disc' : ''}">
                  <div class="vinyl-disc">
                    <div class="vinyl-grooves"></div>
                    <div class="vinyl-sheen"></div>
                    <div class="vinyl-label" style="${labelBgStyle}">
                      <span class="vinyl-label-ring"></span>
                      <span class="vinyl-label-text">${pad2(this.activeTrackIndex + 1)}</span>
                    </div>
                    <div class="vinyl-spindle"></div>
                    <span class="af-radius" aria-hidden="true"></span>
                  </div>
                </div>
              </div>

              <div class="tonearm-pivot ${tonearmEngaged ? 'is-engaged' : ''} ${this.state === 'dropping' ? 'is-swinging' : ''}">
                <div class="tonearm-base"><span class="af-gimbal-ring" aria-hidden="true"></span></div>
                <div class="tonearm-wand">
                  <div class="tonearm-counterweight"></div>
                  <div class="tonearm-headshell"></div>
                </div>
              </div>

              <div class="turntable-rpm-lamp ${this.state === 'playing' ? 'is-lit' : ''}">
                <span class="rpm-dot"></span>33⅓ RPM
              </div>
              <div class="af-drive" aria-hidden="true"><i></i><span>DIRECT DRIVE<br>33⅓ RPM</span></div>
              <span class="af-rest" aria-hidden="true"></span>
              <span class="af-switch" aria-hidden="true"></span>
              <span class="af-screws" aria-hidden="true"></span>
            </div>

            <div class="vinyl-now-playing">
              <div class="vinyl-status-line">${escHtml(statusText)}</div>
              <div class="vinyl-track-title">${escHtml(cur.title[lang])}</div>
              <div class="vinyl-track-meta">
                <span>${escHtml(cur.artist[lang])} · ${escHtml(cur.album[lang])}</span>
                <span class="vinyl-source-pill">${escHtml(cur.isLocalAudio ? ui.vinylLocalBadge : cur.sourceFormat || ui.vinylSynthBadge)}</span>
              </div>
              <div class="vinyl-progress-row">
                <span class="vinyl-time-cur">${formatDuration(Math.floor(this.elapsedSec))}</span>
                <div class="vinyl-prog-bar"><div class="vinyl-prog-fill" style="width:${pct.toFixed(1)}%"></div></div>
                <span class="vinyl-time-tot">${cur.isLocalAudio && !cur.durationSec ? '—' : formatDuration(dur || 180)}</span>
              </div>
              <div class="vinyl-controls">
                <button type="button" data-vinyl-action="prev" class="studio-nav-btn" aria-label="${t(lang, '上一首', 'Previous track')}">←</button>
                <button type="button" class="studio-primary-btn" data-vinyl-action="toggle-play">${escHtml(playBtnText)}</button>
                <button type="button" class="studio-nav-btn" data-vinyl-action="next">${escHtml(ui.vinylNext)}</button>
                <button type="button" class="studio-nav-btn" data-vinyl-action="eject" ${this.state === 'idle' ? 'disabled' : ''}>${escHtml(ui.vinylEject)}</button>
                <button type="button" class="studio-toggle-pill ${this.crackleOn ? 'is-on' : ''}" data-vinyl-action="crackle" aria-pressed="${this.crackleOn}">${escHtml(ui.vinylCrackle)}</button>
              </div>
            </div>
          </div>

          <div class="vinyl-side-panel">
            <div class="vinyl-section-head">
              <h4>${escHtml(ui.vinylCrateTitle)}</h4>
              <button type="button" class="studio-toggle-pill ${this.importerOpen ? 'is-on' : ''}" data-vinyl-action="toggle-import">
                ${escHtml(this.importerOpen ? ui.vinylImportClose : ui.vinylImportBtn)}
              </button>
            </div>

            ${
              this.importerOpen
                ? `
              <div class="vinyl-importer-box">
                <p class="importer-help">${escHtml(ui.vinylImportHelp)}</p>
                <textarea class="vinyl-import-textarea" rows="4" placeholder="${escHtml(ui.vinylImportPlaceholder)}">${escHtml(this.importText)}</textarea>
                <div class="importer-actions">
                  <button type="button" class="studio-primary-btn" data-vinyl-action="parse-import">${escHtml(ui.vinylParseBtn)}</button>
                  <button type="button" class="studio-nav-btn" data-vinyl-action="pick-file">${escHtml(ui.vinylChooseFile)}</button>
                  <input type="file" class="vinyl-file-input" multiple accept=".xml,.txt,.json,.csv,.m3u,.m3u8,audio/*" hidden />
                </div>
                <div class="importer-samples">
                  <button type="button" class="sample-chip" data-vinyl-action="sample" data-sample="appleXml">${escHtml(ui.vinylSampleApple)}</button>
                  <button type="button" class="sample-chip" data-vinyl-action="sample" data-sample="neteaseJson">${escHtml(ui.vinylSampleNetease)}</button>
                  <button type="button" class="sample-chip" data-vinyl-action="sample" data-sample="csv">${escHtml(ui.vinylSampleCsv)}</button>
                  <button type="button" class="sample-chip" data-vinyl-action="sample" data-sample="m3u">${escHtml(ui.vinylSampleM3u)}</button>
                </div>
                ${
                  this.importFeedback
                    ? `<div class="importer-feedback ${this.importFeedback.ok ? 'is-ok' : 'is-err'}">${escHtml(
                        this.importFeedback.ok
                          ? ui.vinylImportedCount
                              .replace('{count}', String(this.importFeedback.count ?? 0))
                              .replace(
                                '{format}',
                                this.importFeedback.isLocal
                                  ? ui.vinylLocalBadge
                                  : this.importFeedback.format || ''
                              )
                          : ui.vinylImportError
                      )}</div>`
                    : ''
                }
              </div>
            `
                : ''
            }

            <div class="vinyl-crate-row">
              ${this.queue
                .slice(0, 4)
                .map(
                  (alb, i) => `
                <button type="button" class="vinyl-sleeve-card ${i === this.activeTrackIndex ? 'is-selected' : ''} ${i === this.activeTrackIndex && this.state !== 'idle' ? 'is-slid' : ''}"
                  data-vinyl-action="select" data-index="${i}">
                  <div class="sleeve-peek-disc"></div>
                  <div class="sleeve-art">${ATELIER_ART.vinylSleeveMarkup(alb)}</div>
                  <div class="sleeve-caption">
                    <span class="sleeve-name">${escHtml(alb.title[lang])}</span>
                    <span class="sleeve-artist">${escHtml(alb.artist[lang])}</span>
                  </div>
                </button>`
                )
                .join('')}
            </div>

            <div class="vinyl-queue-head">${escHtml(ui.vinylPlaylistTitle)} (${this.queue.length})</div>
            <div class="vinyl-queue-list">
              ${this.queue
                .map((tr, i) => {
                  const isMetaOnly = Boolean(tr.isImported && !tr.isLocalAudio);
                  const durLabel = isMetaOnly
                    ? t(lang, '仅条目', 'List only')
                    : tr.isLocalAudio && !tr.durationSec
                      ? '—'
                      : formatDuration(tr.durationSec);
                  return `
                <button type="button" class="vinyl-queue-item ${i === this.activeTrackIndex ? 'is-active' : ''}"
                  data-vinyl-action="select" data-index="${i}">
                  <span class="q-idx">${pad2(i + 1)}</span>
                  <span class="q-main">
                    <strong>${escHtml(tr.title[lang])}</strong>
                    <em>${escHtml(tr.artist[lang])} · ${escHtml(tr.album[lang])}</em>
                  </span>
                  <span class="q-dur">${escHtml(durLabel)}</span>
                </button>`;
                })
                .join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    const pickup = this.host.querySelector<HTMLElement>('.tonearm-pivot');
    const playing = this.state === 'playing';
    if (pickup && !this.isReducedMotion() && oldAngle !== 'none' && this.state !== 'dropping') {
      pickup.animate([{ transform: oldAngle }, { transform: getComputedStyle(pickup).transform }], {
        duration: playing ? 200 : 380,
        easing: 'cubic-bezier(0.23,1,0.32,1)',
      });
    }
    this._startPlatterMotor();
  }

  getState(): VinylStateSnapshot {
    return {
      open: this.open,
      state: this.state,
      activeTrackIndex: this.activeTrackIndex,
      queueLength: this.queue.length,
      crackleOn: this.crackleOn,
    };
  }
}

// ==================== 3. VINTAGE 16MM MECHANICAL FILM PROJECTOR ====================

function buildReelSvg(id: string, packR: number): string {
  const cutouts = [0, 1, 2, 3, 4]
    .map((k) => {
      const a = ((k * 72 - 90) * Math.PI) / 180;
      const a1 = a - 0.46;
      const a2 = a + 0.46;
      const r1 = 18;
      const r2 = 39;
      const p = (r: number, ang: number) =>
        `${(50 + r * Math.cos(ang)).toFixed(1)},${(50 + r * Math.sin(ang)).toFixed(1)}`;
      return `<path d="M${p(r1, a1)} L${p(r2, a1)} A${r2},${r2} 0 0,1 ${p(r2, a2)} L${p(r1, a2)} A${r1},${r1} 0 0,0 ${p(r1, a1)} Z" fill="#14110f" stroke="#53422c" stroke-width="0.7"/>`;
    })
    .join('');

  return `<g class="af-reel-rotor" data-reel="${id}" transform-origin="50 50">
    <circle cx="50" cy="50" r="${packR}" fill="#1a1410" stroke="#36281c" stroke-width="1"/>
    <circle cx="50" cy="50" r="46" fill="url(#afMetalRim)" stroke="#bda06a" stroke-width="1.8"/>
    <circle cx="50" cy="50" r="42.5" fill="none" stroke="#5f4a2a" stroke-width="0.9"/>
    ${cutouts}
    <circle cx="50" cy="50" r="14" fill="url(#afBrassHub)" stroke="#3e2d17" stroke-width="1.2"/>
    <rect x="46.5" y="42" width="7" height="16" rx="1.5" fill="#d9bb80" stroke="#423018" stroke-width="0.8"/>
    <circle cx="50" cy="50" r="3.4" fill="#231a12"/>
  </g>`;
}

function buildGearSvg(cx: number, cy: number, r: number, teeth: number, cls: string): string {
  const pts: string[] = [];
  for (let i = 0; i < teeth * 2; i++) {
    const rad = i % 2 === 0 ? r + 2.2 : r - 1.2;
    const a = (i * Math.PI) / teeth;
    pts.push(`${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`);
  }
  return `<g class="${cls}" style="transform-origin:${cx}px ${cy}px">
    <polygon points="${pts.join(' ')}" fill="url(#afBrassHub)" stroke="#4c381c" stroke-width="0.8"/>
    <circle cx="${cx}" cy="${cy}" r="${(r * 0.52).toFixed(1)}" fill="#1d221c" stroke="#9e7f48" stroke-width="1"/>
    <circle cx="${cx}" cy="${cy}" r="${(r * 0.2).toFixed(1)}" fill="#e3c68a"/>
  </g>`;
}

export interface ProjectorModalDeps {
  audio: AtelierAudioEngine;
  onClose: () => void;
  onBeamChange: (lit: boolean) => void;
  onPhaseChange: (phase: ProjectorPhase) => void;
  isReducedMotion: () => boolean;
}

export interface ProjectorStateSnapshot {
  open: boolean;
  phase: ProjectorPhase;
  filmIndex: number;
  total: number;
  clatterOn: boolean;
}

export class AtelierProjectorModal {
  host: HTMLElement;
  audio: AtelierAudioEngine;
  onClose: () => void;
  onBeamChange: (lit: boolean) => void;
  onPhaseChange: (phase: ProjectorPhase) => void;
  private isReducedMotion: () => boolean;

  lang: SiteLang = 'zh';
  open = false;
  filmIndex = 0;
  phase: ProjectorPhase = 'idle';
  clatterOn = true;

  private _loadTimer: ReturnType<typeof setTimeout> | null = null;
  private _atMotorRaf = 0;
  private _atPVel = 0;
  private _atA1 = 0;
  private _atA2 = 0;
  private _atG = 0;
  private _atDash = 0;

  constructor(hostEl: HTMLElement, deps: ProjectorModalDeps) {
    this.host = hostEl;
    this.audio = deps.audio;
    this.onClose = deps.onClose;
    this.onBeamChange = deps.onBeamChange;
    this.onPhaseChange = deps.onPhaseChange;
    this.isReducedMotion = deps.isReducedMotion;
    this._bindEvents();
  }

  setLang(lang: SiteLang): void {
    this.lang = lang;
    if (this.open) this.render();
    else this.host.innerHTML = '';
  }

  show(): void {
    this.open = true;
    this.host.classList.add('is-open');
    this.host.setAttribute('aria-hidden', 'false');
    this.loadFilm(this.filmIndex);
  }

  pauseForHidden(): void {
    if (this._loadTimer) {
      clearTimeout(this._loadTimer);
      this._loadTimer = null;
    }
    cancelAnimationFrame(this._atMotorRaf);
    if (this.phase === 'loading') this.phase = 'playing';
    if (this.phase === 'playing') this.togglePlay();
  }

  hide(): void {
    if (this._loadTimer) {
      clearTimeout(this._loadTimer);
      this._loadTimer = null;
    }
    cancelAnimationFrame(this._atMotorRaf);
    this._atPVel = 0;
    this.open = false;
    this.phase = 'idle';
    this.host.classList.remove('is-open');
    this.host.setAttribute('aria-hidden', 'true');
    this.audio.setProjectorRunning(false);
    this.audio.atQuiet();
    this.onBeamChange(false);
    this.onPhaseChange('idle');
  }

  loadFilm(index: number): void {
    const films = ATELIER_I18N.films;
    this.filmIndex = ((index % films.length) + films.length) % films.length;
    if (this._loadTimer) {
      clearTimeout(this._loadTimer);
      this._loadTimer = null;
    }
    this.audio.atQuiet();
    this.phase = 'loading';
    this.audio.setProjectorRunning(false);
    this.audio.playReelLoad();
    this.onBeamChange(false);
    this.onPhaseChange('loading');
    this.render();

    this._loadTimer = setTimeout(
      () => {
        if (!this.open) return;
        this.phase = 'playing';
        this.onBeamChange(true);
        this.onPhaseChange('playing');
        this.audio.setProjectorMuted(!this.clatterOn);
        this.audio.setProjectorRunning(true);
        this.render();
      },
      this.isReducedMotion() ? 1 : 840
    );
  }

  step(delta: number): void {
    this.loadFilm(this.filmIndex + delta);
  }

  togglePlay(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.audio.setProjectorRunning(false);
      this.onBeamChange(false);
      this.onPhaseChange('paused');
      this.render();
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.onBeamChange(true);
      this.onPhaseChange('playing');
      this.audio.setProjectorMuted(!this.clatterOn);
      this.audio.setProjectorRunning(true);
      this.render();
    }
  }

  toggleClatter(): void {
    this.clatterOn = !this.clatterOn;
    this.audio.setProjectorMuted(!this.clatterOn);
    this.render();
  }

  private _startMotor(): void {
    cancelAnimationFrame(this._atMotorRaf);
    if (!this.open || this.isReducedMotion()) return;
    const svg = this.host.querySelector<SVGSVGElement>('.af-proj-svg');
    if (!svg) return;

    const rFeed = svg.querySelector<SVGGElement>('[data-reel="feed"]');
    const rTake = svg.querySelector<SVGGElement>('[data-reel="takeup"]');
    const g1 = svg.querySelector<SVGGElement>('.af-gear-upper');
    const g2 = svg.querySelector<SVGGElement>('.af-gear-lower');
    const g3 = svg.querySelector<SVGGElement>('.af-gear-drive');
    const strip = svg.querySelector<SVGPathElement>('.af-film-perfs');

    let prev = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.06, (now - prev) / 1000);
      prev = now;
      const goal = this.phase === 'playing' ? 1 : this.phase === 'loading' ? 0.42 : 0;
      this._atPVel += (goal - this._atPVel) * (1 - Math.exp(-dt * (goal > 0 ? 5.5 : 4.0)));
      if (this._atPVel > 0.008) {
        this._atA1 = (this._atA1 + dt * 175 * this._atPVel) % 360;
        this._atA2 = (this._atA2 + dt * 142 * this._atPVel) % 360;
        this._atG = (this._atG + dt * 310 * this._atPVel) % 360;
        this._atDash = (this._atDash + dt * 56 * this._atPVel) % 24;
        if (rFeed) rFeed.style.transform = `rotate(${this._atA1.toFixed(2)}deg)`;
        if (rTake) rTake.style.transform = `rotate(${this._atA2.toFixed(2)}deg)`;
        if (g1) g1.style.transform = `rotate(${this._atG.toFixed(2)}deg)`;
        if (g2) g2.style.transform = `rotate(${(-this._atG * 1.18).toFixed(2)}deg)`;
        if (g3) g3.style.transform = `rotate(${(this._atG * 0.82).toFixed(2)}deg)`;
        if (strip) strip.style.strokeDashoffset = (-this._atDash).toFixed(2);
      }
      if (this.open && (goal > 0 || this._atPVel > 0.01) && !document.hidden) {
        this._atMotorRaf = requestAnimationFrame(tick);
      }
    };
    tick(prev);
  }

  private _bindEvents(): void {
    this.host.addEventListener('click', (e) => {
      if (e.target === this.host) {
        this.onClose();
        return;
      }
      const target = e.target as HTMLElement | null;
      const btn = target?.closest<HTMLElement>('[data-proj-action]');
      if (!btn) return;
      const act = btn.dataset.projAction;
      if (act === 'close') this.onClose();
      else if (act === 'prev') this.step(-1);
      else if (act === 'next') this.step(1);
      else if (act === 'select') this.loadFilm(Number(btn.dataset.index || 0));
      else if (act === 'reload') this.loadFilm(this.filmIndex);
      else if (act === 'toggle-play') this.togglePlay();
      else if (act === 'clatter') this.toggleClatter();
    });
  }

  render(): void {
    const lang = this.lang;
    const ui = ATELIER_I18N.ui[lang];
    const films = ATELIER_I18N.films;
    const film = films[this.filmIndex];
    const idxLabel = ui.projIndexLabel
      .replace('{n}', String(this.filmIndex + 1))
      .replace('{total}', String(films.length));
    const phaseText =
      this.phase === 'loading'
        ? ui.projLoading
        : this.phase === 'paused'
          ? ui.projPaused
          : ui.projPlaying;
    const beamLit = this.phase === 'playing';
    const loading = this.phase === 'loading';
    const playLabel =
      this.phase === 'playing'
        ? t(lang, '暂停放映', 'Pause')
        : this.phase === 'paused'
          ? t(lang, '继续放映', 'Resume')
          : t(lang, '穿片中…', 'Loading…');
    const ratio = this.filmIndex / Math.max(1, films.length - 1);
    const feedPack = Math.round(35 - ratio * 10);
    const takePack = Math.round(23 + ratio * 10);

    this.host.innerHTML = `
      <article class="modal-shell proj-shell af-proj-shell phase-${this.phase}" role="dialog" aria-modal="true" aria-label="${escHtml(ui.projHeading)}" lang="${lang}">
        <div class="modal-head">
          <div>
            <div class="modal-eyebrow">${escHtml(ui.projHeading)}</div>
            <div class="modal-subnote">${escHtml(ui.projSub)}</div>
          </div>
          <button type="button" class="studio-close-btn" data-proj-action="close" aria-label="${escHtml(ui.close)}"><span>${escHtml(ui.close)}</span> ×</button>
        </div>

        <div class="proj-theatre">
          <div class="proj-rig">
            <svg class="af-proj-svg ${loading ? 'is-threading' : ''} ${beamLit ? 'is-lit' : ''}" viewBox="0 0 264 252" aria-hidden="true">
              <defs>
                <linearGradient id="afMetalRim" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stop-color="#e5cf9d"/><stop offset="48%" stop-color="#9e824f"/><stop offset="100%" stop-color="#c6ab77"/>
                </linearGradient>
                <radialGradient id="afBrassHub" cx="35%" cy="35%" r="70%">
                  <stop offset="0%" stop-color="#f2dcab"/><stop offset="60%" stop-color="#a58146"/><stop offset="100%" stop-color="#5d4421"/>
                </radialGradient>
                <linearGradient id="afEnamel" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#2c352d"/><stop offset="55%" stop-color="#1d241e"/><stop offset="100%" stop-color="#131814"/>
                </linearGradient>
                <linearGradient id="afLensBarrel" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#e4c588"/><stop offset="35%" stop-color="#9c783f"/><stop offset="72%" stop-color="#5c431f"/><stop offset="100%" stop-color="#b89455"/>
                </linearGradient>
                <radialGradient id="afLensGlass" cx="35%" cy="35%" r="70%">
                  <stop offset="0%" stop-color="${beamLit ? '#fff7dc' : '#7ca59a'}"/>
                  <stop offset="48%" stop-color="${beamLit ? '#f4c46a' : '#28423f'}"/>
                  <stop offset="100%" stop-color="${beamLit ? '#a36024' : '#101a1a'}"/>
                </radialGradient>
              </defs>

              <path d="M84,124 L62,64 L74,60 L98,124 Z" fill="#232a24" stroke="#6f5a38" stroke-width="1"/>
              <path d="M164,124 L182,64 L194,68 L178,124 Z" fill="#232a24" stroke="#6f5a38" stroke-width="1"/>

              <path class="af-film-base" d="M68,94 C78,116 98,120 112,132 C122,140 124,148 122,158 L122,184 C122,196 136,204 150,196 C164,188 176,144 188,96" fill="none" stroke="#18120e" stroke-width="5.5" stroke-linecap="round"/>
              <path class="af-film-perfs" d="M68,94 C78,116 98,120 112,132 C122,140 124,148 122,158 L122,184 C122,196 136,204 150,196 C164,188 176,144 188,96" fill="none" stroke="#d8b679" stroke-width="1.6" stroke-dasharray="2.4 3.6" stroke-linecap="butt"/>

              <g transform="translate(18,12)" class="${loading ? 'af-reel-mounting' : ''}">${buildReelSvg('feed', feedPack)}</g>
              <g transform="translate(138,14)">${buildReelSvg('takeup', takePack)}</g>

              <rect x="42" y="122" width="166" height="96" rx="4" fill="url(#afEnamel)" stroke="#7e643c" stroke-width="1.5"/>
              <rect x="48" y="128" width="154" height="84" rx="2" fill="none" stroke="#c5a265" stroke-opacity="0.22" stroke-width="1"/>
              <rect x="30" y="218" width="190" height="12" rx="2" fill="#181d18" stroke="#6c5636" stroke-width="1.2"/>
              <rect x="44" y="230" width="22" height="7" rx="1.5" fill="#0f110f"/>
              <rect x="184" y="230" width="22" height="7" rx="1.5" fill="#0f110f"/>

              <g class="af-louvres">
                ${[0, 1, 2, 3, 4]
                  .map(
                    (k) =>
                      `<rect x="58" y="${138 + k * 9}" width="32" height="4" rx="1" fill="${beamLit ? '#d89742' : '#0e120f'}" fill-opacity="${beamLit ? '0.52' : '0.9'}" stroke="#444e44" stroke-width="0.6"/>`
                  )
                  .join('')}
              </g>

              ${buildGearSvg(114, 143, 12, 10, 'af-gear-upper')}
              ${buildGearSvg(144, 157, 15, 12, 'af-gear-drive')}
              ${buildGearSvg(134, 191, 11, 10, 'af-gear-lower')}

              <rect x="115" y="156" width="14" height="24" rx="1.5" fill="#131514" stroke="#b9975a" stroke-width="1.1"/>
              <rect x="118.5" y="161" width="7" height="14" rx="0.8" fill="${beamLit ? '#ffefc2' : '#2b2520'}"/>

              <rect x="56" y="192" width="54" height="14" rx="1" fill="#191612" stroke="#9d7b45" stroke-width="0.9"/>
              <text x="83" y="202" text-anchor="middle" font-family="Consolas,monospace" font-size="7.2" letter-spacing="0.8" fill="#dfc086">16MM · IV</text>

              <rect x="208" y="148" width="18" height="36" rx="1.5" fill="url(#afLensBarrel)" stroke="#4c381c" stroke-width="1"/>
              <rect x="226" y="151" width="22" height="30" rx="1.5" fill="url(#afLensBarrel)" stroke="#4c381c" stroke-width="1"/>
              <line x1="232" y1="152" x2="232" y2="180" stroke="#473318" stroke-width="1.2"/>
              <line x1="236" y1="152" x2="236" y2="180" stroke="#473318" stroke-width="1.2"/>
              <line x1="240" y1="152" x2="240" y2="180" stroke="#473318" stroke-width="1.2"/>
              <ellipse class="af-lens-elem" cx="250" cy="166" rx="6.5" ry="13.5" fill="url(#afLensGlass)" stroke="#d9bc82" stroke-width="1.2"/>
              <ellipse cx="248.5" cy="161" rx="2" ry="4.5" fill="#ffffff" fill-opacity="${beamLit ? '0.78' : '0.32'}"/>
            </svg>

            <div class="proj-beam-cone ${beamLit ? 'is-lit' : ''}" aria-hidden="true"></div>

            <div class="proj-rig-meta">
              <span class="proj-gate-badge">${escHtml(idxLabel)}</span>
              <div class="proj-status-pill">
                <span class="proj-led ${beamLit ? 'is-lit' : ''}"></span>
                <span>${escHtml(phaseText)}</span>
              </div>
            </div>
          </div>

          <div class="proj-screen-column">
            <div class="linen-screen-roller" aria-hidden="true"></div>
            <div class="linen-screen-frame ${beamLit ? 'is-illuminated' : ''} ${loading ? 'is-unfurling' : ''}">
              <div class="screen-projection-gate">
                <div class="screen-poster-art">${ATELIER_ART.filmPosterMarkup(film)}</div>
                <div class="screen-grain-overlay" aria-hidden="true"></div>
                <div class="screen-vignette" aria-hidden="true"></div>
                <div class="screen-caption-bar">
                  <div>
                    <div class="screen-film-title">${escHtml(film.title[lang])}</div>
                    <div class="screen-film-sub">${escHtml(film.director[lang])} · ${escHtml(film.year)} · ${escHtml(film.runtime)}</div>
                  </div>
                  <span class="screen-stock-badge">${escHtml(film.stock)}</span>
                </div>
              </div>
            </div>
            <div class="linen-screen-dowel" aria-hidden="true"></div>

            <p class="proj-film-note">${escHtml(film.note[lang])}</p>

            <div class="proj-controls-row">
              <button type="button" class="studio-nav-btn" data-proj-action="prev">← ${escHtml(ui.projPrev)}</button>
              <button type="button" class="studio-primary-btn" data-proj-action="toggle-play" ${loading ? 'disabled' : ''}>${escHtml(playLabel)}</button>
              <button type="button" class="studio-nav-btn" data-proj-action="reload">${escHtml(ui.projReload)}</button>
              <button type="button" class="studio-toggle-pill ${this.clatterOn ? 'is-on' : ''}" data-proj-action="clatter" aria-pressed="${this.clatterOn}">${escHtml(ui.projClatter)}</button>
              <button type="button" class="studio-nav-btn" data-proj-action="next">${escHtml(ui.projNext)} →</button>
            </div>
          </div>
        </div>

        <div class="proj-filmstrip" role="listbox" aria-label="${t(lang, '放映片单', 'Film reels')}">
          ${films
            .map(
              (f, i) => `
            <button type="button" class="filmstrip-cell ${i === this.filmIndex ? 'is-active' : ''}"
              data-proj-action="select" data-index="${i}" aria-selected="${i === this.filmIndex}">
              <span class="cell-num">${pad2(i + 1)}</span>
              <span class="cell-title">${escHtml(f.title[lang])}</span>
              <span class="cell-year">${escHtml(f.year)}</span>
            </button>`
            )
            .join('')}
        </div>
      </article>`;

    this._startMotor();
  }

  getState(): ProjectorStateSnapshot {
    return {
      open: this.open,
      phase: this.phase,
      filmIndex: this.filmIndex,
      total: ATELIER_I18N.films.length,
      clatterOn: this.clatterOn,
    };
  }
}
