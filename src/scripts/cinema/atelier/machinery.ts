/**
 * 01 Atelier — Three Tactile Mechanical Close-Up Studies:
 * 1. AtelierBookModal — Oxblood buckram hardcover, pre-decoded artwork plates, and
 *    60fps GPU-composited 3D hinged page turn with interruptible reversal & zero DOM teardown
 * 2. AtelierVinylModal — Oiled walnut direct-drive turntable visual paired with the official
 *    NetEase Cloud Music playlist embed (on-demand mount, clean unmount on close, link/ID parser)
 * 3. AtelierProjectorModal — Olive-enamel & brass 16mm SVG mechanical rig, dual 5-cutout dynamic reels,
 *    continuous 16mm celluloid transport with meshing gears motor, optical beam cone & linen screen
 */

import {
  ATELIER_ART,
  ATELIER_I18N,
  ATELIER_NETEASE_PLAYLIST,
  getAtelierBookPlateUrls,
  type AtelierBookItem,
} from '../../../data/atelier';
import type { SiteLang } from '../../../data/site';
import type { AtelierAudioEngine } from './bus';
import { escHtml, pad2 } from './folio';
import type { ProjectorPhase } from './propfx';

function t(lang: SiteLang, zh: string, en: string): string {
  return lang === 'en' ? en : zh;
}

const decodedBookImages = new Map<string, HTMLImageElement>();

function preloadAndDecodeBookPlates(): void {
  if (typeof Image === 'undefined') return;
  for (const url of getAtelierBookPlateUrls()) {
    if (decodedBookImages.has(url)) continue;
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    decodedBookImages.set(url, img);
    if (typeof img.decode === 'function') {
      img.decode().catch(() => {});
    }
  }
}

export function parseNetEasePlaylistId(raw: string): string | null {
  const s = String(raw || '').trim();
  if (!s) return null;
  if (/^\d{4,15}$/.test(s)) return s;

  const queryMatch = s.match(/(?:playlist|outchain\/player)[^\s]*?[?&]id=(\d{4,15})/i);
  if (queryMatch) return queryMatch[1];

  const pathMatch = s.match(/music\.163\.com\/(?:#\/|m\/)?playlist\/(\d{4,15})/i);
  if (pathMatch) return pathMatch[1];

  const genericParam = s.match(/[?&]id=(\d{4,15})\b/i);
  if (genericParam) return genericParam[1];

  return null;
}

function buildNetEaseEmbedUrl(playlistId: string): string {
  const h = typeof window !== 'undefined' && window.innerWidth <= 768 ? 340 : 430;
  return `https://music.163.com/outchain/player?type=0&id=${encodeURIComponent(playlistId)}&auto=0&height=${h}`;
}

function buildNetEaseExternalUrl(playlistId: string): string {
  return `https://music.163.com/playlist?id=${encodeURIComponent(playlistId)}`;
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
  onTurnStateChange?: (turning: boolean) => void;
}

export interface BookStateSnapshot {
  open: boolean;
  closed: boolean;
  bookIndex: number;
  total: number;
  turning: boolean;
}

const BOOK_TURN_DURATION_MS = 360;

export class AtelierBookModal {
  host: HTMLElement;
  audio: AtelierAudioEngine;
  onClose: () => void;
  private isReducedMotion: () => boolean;
  private onTurnStateChange?: (turning: boolean) => void;

  lang: SiteLang = 'zh';
  open = false;
  isCoverClosed = true;
  bookIndex = 0;
  isTurning = false;
  turnDir = 0;
  turnFromIndex = 0;
  turnToIndex = 0;

  private _unfoldTimer: ReturnType<typeof setTimeout> | null = null;
  private _atOpening = false;
  private _atNext: number | null = null;
  private _atReverse = false;
  private _leafAnim: Animation | null = null;
  private _auxAnims: Animation[] = [];

  constructor(hostEl: HTMLElement, deps: BookModalDeps) {
    this.host = hostEl;
    this.audio = deps.audio;
    this.onClose = deps.onClose;
    this.isReducedMotion = deps.isReducedMotion;
    this.onTurnStateChange = deps.onTurnStateChange;
    this._bindEvents();
  }

  private _cancelLeafAnims(): void {
    if (this._leafAnim) {
      this._leafAnim.onfinish = null;
      this._leafAnim.cancel();
      this._leafAnim = null;
    }
    for (const a of this._auxAnims) {
      a.cancel();
    }
    this._auxAnims = [];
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
    preloadAndDecodeBookPlates();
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
      this.isReducedMotion() ? 1 : 360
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
    this._cancelLeafAnims();
    this._atOpening = false;
    this._atNext = null;
    this._atReverse = false;
    this.isCoverClosed = true;
    this.open = false;
    if (this.isTurning) {
      this.isTurning = false;
      this.onTurnStateChange?.(false);
    }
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
        if (!this._atReverse && this._leafAnim) {
          this._atReverse = true;
          this._atNext = null;
          this._leafAnim.reverse();
          for (const a of this._auxAnims) a.reverse();
        }
      } else if (this._atReverse && this._leafAnim) {
        this._atReverse = false;
        this._leafAnim.reverse();
        for (const a of this._auxAnims) a.reverse();
      } else {
        const candidate = this.turnToIndex + dir;
        if (candidate >= 0 && candidate < ATELIER_I18N.books.length) {
          this._atNext = candidate;
        }
      }
      return;
    }
    this.goTo(this.bookIndex + dir);
  }

  private _syncBookControls(targetIdx: number): void {
    const total = ATELIER_I18N.books.length;
    const prevBtn = this.host.querySelector<HTMLButtonElement>('[data-book-action="prev"].studio-nav-btn');
    const nextBtn = this.host.querySelector<HTMLButtonElement>('[data-book-action="next"].studio-nav-btn');
    if (prevBtn) prevBtn.disabled = !this.isCoverClosed && targetIdx === 0;
    if (nextBtn) nextBtn.disabled = !this.isCoverClosed && targetIdx === total - 1;

    this.host.querySelectorAll<HTMLButtonElement>('.book-dot').forEach((dot, idx) => {
      const act = idx === targetIdx;
      dot.classList.toggle('is-active', act);
      dot.setAttribute('aria-current', String(act));
    });

    const spread = this.host.querySelector<HTMLElement>('.book-spread-3d');
    if (spread) {
      const ratio = targetIdx / Math.max(1, total - 1);
      spread.style.setProperty('--af-lstack', `${Math.round(3 + ratio * 7)}px`);
      spread.style.setProperty('--af-rstack', `${Math.round(10 - ratio * 7)}px`);
    }
  }

  private _settleSpreadInPlace(idx: number): void {
    const books = ATELIER_I18N.books;
    const total = books.length;
    const book = books[idx];
    const stage = this.host.querySelector<HTMLElement>('.book-stage');
    const leftBody = this.host.querySelector<HTMLElement>('.book-page-left-body');
    const rightBody = this.host.querySelector<HTMLElement>('.book-page-right-body');
    const leaf = this.host.querySelector<HTMLElement>('.book-turning-leaf');
    const spreadShadow = this.host.querySelector<HTMLElement>('.book-spread-shadow');

    if (leftBody) leftBody.innerHTML = this._renderLeftPageContent(book);
    if (rightBody) rightBody.innerHTML = this._renderRightPageContent(book, idx, total);
    if (leaf) {
      leaf.hidden = true;
      leaf.style.transform = '';
    }
    if (spreadShadow) spreadShadow.style.opacity = '0';
    stage?.classList.remove('is-turning');
    this._syncBookControls(idx);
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
      this._settleSpreadInPlace(i);
      if (!reduced) {
        this.host
          .querySelector<HTMLElement>('.book-spread-3d')
          ?.animate(
            [
              { opacity: 0.68, transform: `translate3d(${this.turnDir * 12}px, 0, 0)` },
              { opacity: 1, transform: 'translate3d(0, 0, 0)' },
            ],
            { duration: 220, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)' }
          );
      }
      return;
    }

    const stage = this.host.querySelector<HTMLElement>('.book-stage');
    const leftBody = this.host.querySelector<HTMLElement>('.book-page-left-body');
    const rightBody = this.host.querySelector<HTMLElement>('.book-page-right-body');
    const leaf = this.host.querySelector<HTMLElement>('.book-turning-leaf');
    const frontBody = leaf?.querySelector<HTMLElement>('.leaf-front-body');
    const backBody = leaf?.querySelector<HTMLElement>('.leaf-back-body');
    const frontShade = leaf?.querySelector<HTMLElement>('.leaf-front-shade');
    const backShade = leaf?.querySelector<HTMLElement>('.leaf-back-shade');
    const spreadShadow = this.host.querySelector<HTMLElement>('.book-spread-shadow');

    if (!stage || !leftBody || !rightBody || !leaf || !frontBody || !backBody) {
      this.bookIndex = i;
      this.render();
      return;
    }

    const books = ATELIER_I18N.books;
    const total = books.length;
    const leftBook = this.turnDir > 0 ? books[this.turnFromIndex] : books[this.turnToIndex];
    const rightIdx = this.turnDir > 0 ? this.turnToIndex : this.turnFromIndex;
    const rightBook = books[rightIdx];

    leftBody.innerHTML = this._renderLeftPageContent(leftBook);
    rightBody.innerHTML = this._renderRightPageContent(rightBook, rightIdx, total);

    if (this.turnDir > 0) {
      frontBody.innerHTML = this._renderRightPageContent(
        books[this.turnFromIndex],
        this.turnFromIndex,
        total
      );
      backBody.innerHTML = this._renderLeftPageContent(books[this.turnToIndex]);
    } else {
      frontBody.innerHTML = this._renderRightPageContent(
        books[this.turnToIndex],
        this.turnToIndex,
        total
      );
      backBody.innerHTML = this._renderLeftPageContent(books[this.turnFromIndex]);
    }

    this.isTurning = true;
    this.onTurnStateChange?.(true);
    this._cancelLeafAnims();
    stage.classList.add('is-turning');
    leaf.hidden = false;
    this._syncBookControls(i);

    // Pure compositor-thread GPU animations (transform + opacity only, zero per-frame JS work)
    const forward = this.turnDir > 0;
    const timing: KeyframeAnimationOptions = {
      duration: BOOK_TURN_DURATION_MS,
      easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)',
      fill: 'forwards',
    };

    const leafFrames: Keyframe[] = forward
      ? [
          { transform: 'translate3d(0, 0, 0.5px) rotateY(0deg)' },
          { transform: 'translate3d(0, 0, 2.5px) rotateY(-90deg)', offset: 0.5 },
          { transform: 'translate3d(0, 0, 0.5px) rotateY(-180deg)' },
        ]
      : [
          { transform: 'translate3d(0, 0, 0.5px) rotateY(-180deg)' },
          { transform: 'translate3d(0, 0, 2.5px) rotateY(-90deg)', offset: 0.5 },
          { transform: 'translate3d(0, 0, 0.5px) rotateY(0deg)' },
        ];

    const anim = leaf.animate(leafFrames, timing);
    this._leafAnim = anim;

    if (frontShade) {
      this._auxAnims.push(
        frontShade.animate(
          forward
            ? [{ opacity: 0 }, { opacity: 0.22, offset: 0.48 }, { opacity: 0 }]
            : [{ opacity: 0 }, { opacity: 0.16, offset: 0.62 }, { opacity: 0 }],
          timing
        )
      );
    }
    if (backShade) {
      this._auxAnims.push(
        backShade.animate(
          forward
            ? [{ opacity: 0 }, { opacity: 0.18, offset: 0.62 }, { opacity: 0 }]
            : [{ opacity: 0 }, { opacity: 0.22, offset: 0.48 }, { opacity: 0 }],
          timing
        )
      );
    }
    if (spreadShadow) {
      this._auxAnims.push(
        spreadShadow.animate([{ opacity: 0 }, { opacity: 0.16, offset: 0.5 }, { opacity: 0 }], timing)
      );
    }

    anim.onfinish = () => {
      if (!this.open || this._leafAnim !== anim) return;
      const completedForward = !this._atReverse;
      this._cancelLeafAnims();
      if (completedForward) this.bookIndex = i;
      this.isTurning = false;
      this.turnDir = 0;
      const next = this._atNext;
      this._atNext = null;
      this._settleSpreadInPlace(this.bookIndex);
      this.onTurnStateChange?.(false);
      if (next != null && next !== this.bookIndex) {
        this.goTo(next);
      }
    };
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
    const currentBook = books[this.bookIndex];

    const ratio = this.bookIndex / Math.max(1, books.length - 1);
    const lStack = Math.round(3 + ratio * 7);
    const rStack = Math.round(10 - ratio * 7);

    this.host.innerHTML = `
      <div class="modal-shell book-shell" role="dialog" aria-modal="true" aria-label="${escHtml(ui.navBook)}">
        <div class="modal-head">
          <div>
            <div class="modal-eyebrow">${escHtml(ui.navBook)} · EX LIBRIS</div>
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
              <div class="book-page-left-body">${this._renderLeftPageContent(currentBook)}</div>
              <div class="page-gutter-shadow left"></div>
            </div>
            <div class="book-page book-page-right" data-book-action="next" title="${escHtml(ui.bookNext)}">
              <div class="book-page-right-body">${this._renderRightPageContent(currentBook, this.bookIndex, total)}</div>
              <div class="page-gutter-shadow right"></div>
            </div>
            <div class="book-spread-shadow" aria-hidden="true"></div>
            <div class="book-spine-crease"></div>
            <div class="book-turning-leaf" hidden aria-hidden="true">
              <div class="leaf-face leaf-front">
                <div class="leaf-front-body"></div>
                <div class="leaf-shade leaf-front-shade"></div>
              </div>
              <div class="leaf-face leaf-back">
                <div class="leaf-back-body"></div>
                <div class="leaf-shade leaf-back-shade"></div>
              </div>
            </div>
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
        duration: 380,
        easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)',
      }).onfinish = () => openHinge.remove();
      spread.animate(
        [{ transform: 'translate3d(-8%, 0, 0) rotateX(2.5deg)' }, { transform: 'translate3d(0, 0, 0)' }],
        { duration: 360, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)' }
      );
    } else {
      this._atOpening = false;
    }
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

// ==================== 2. WALNUT DIRECT-DRIVE VINYL CONSOLE (NETEASE PLAYLIST) ====================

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
  spinning: boolean;
  playlistId: string;
  playlistUrl: string;
  crackleOn: boolean;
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
  spinning = true;
  crackleOn = false;
  playlistId = ATELIER_NETEASE_PLAYLIST.neteasePlaylistId;
  inputDraft = '';
  inputError = false;

  private _atRotor = 0;
  private _atSpeed = 0;
  private _atAngle = 0;

  constructor(hostEl: HTMLElement, deps: VinylModalDeps) {
    this.host = hostEl;
    this.audio = deps.audio;
    this.portal = deps.portal;
    this.onClose = deps.onClose;
    this.onToast = deps.onToast;
    this.onPlayStateChange = deps.onPlayStateChange;
    this.onLabelColorChange = deps.onLabelColorChange;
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
    this.spinning = true;
    this.inputError = false;
    this.onLabelColorChange(ATELIER_NETEASE_PLAYLIST.labelColor);
    this.onPlayStateChange(this.spinning);
    this.host.classList.add('is-open');
    this.host.setAttribute('aria-hidden', 'false');
    this.render();
  }

  pauseOnHidden(): void {
    cancelAnimationFrame(this._atRotor);
    if (this.crackleOn) {
      this.audio.setVinylAmbientCrackle(false);
    }
  }

  private _unmountNetEaseIframe(): void {
    const iframe = this.host.querySelector<HTMLIFrameElement>('.vinyl-netease-iframe');
    if (iframe) {
      iframe.src = 'about:blank';
      iframe.remove();
    }
  }

  hide(): void {
    cancelAnimationFrame(this._atRotor);
    this._atSpeed = 0;
    this._unmountNetEaseIframe();
    this.audio.setVinylAmbientCrackle(false);
    this.audio.stopVinylPlayback();
    this.audio.atQuiet();
    this.onPlayStateChange(false);
    this.spinning = false;
    this.crackleOn = false;
    this.open = false;
    this.host.classList.remove('is-open');
    this.host.setAttribute('aria-hidden', 'true');
    // Unmount modal body cleanly so the NetEase outchain player stops immediately
    this.host.innerHTML = '';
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
      const drive = this.spinning;
      this._atSpeed +=
        ((drive ? 200 : 0) - this._atSpeed) * (1 - Math.exp(-dt * (drive ? 5.2 : 3.6)));
      this._atAngle = (this._atAngle + dt * this._atSpeed) % 360;
      face.style.rotate = `${this._atAngle.toFixed(2)}deg`;
      grooves.style.rotate = `${this._atAngle.toFixed(2)}deg`;
      if (this.open && (drive || this._atSpeed > 0.35) && !document.hidden) {
        this._atRotor = requestAnimationFrame(tick);
      }
    };
    tick(prev);
  }

  toggleSpin(): void {
    if (!this.open) return;
    this.spinning = !this.spinning;
    if (this.spinning) {
      this.audio.playStylusDrop();
      if (this.crackleOn) this.audio.setVinylAmbientCrackle(true);
    } else {
      this.audio.playUiTick();
      this.audio.setVinylAmbientCrackle(false);
    }
    this.onPlayStateChange(this.spinning);
    this._syncTurntableVisuals();
  }

  toggleCrackle(): void {
    if (!this.open) return;
    this.crackleOn = !this.crackleOn;
    this.audio.setVinylAmbientCrackle(this.crackleOn && this.spinning);
    this._syncTurntableVisuals();
  }

  private _syncTurntableVisuals(): void {
    const ui = ATELIER_I18N.ui[this.lang];
    const deck = this.host.querySelector<HTMLElement>('.turntable-deck');
    const plinth = this.host.querySelector<HTMLElement>('.turntable-plinth');
    const arm = this.host.querySelector<HTMLElement>('.tonearm-pivot');
    const statusLine = this.host.querySelector<HTMLElement>('.vinyl-status-line');
    const spinBtn = this.host.querySelector<HTMLButtonElement>(
      'button.vinyl-spin-btn[data-vinyl-action="toggle-spin"]'
    );
    const crackleBtn = this.host.querySelector<HTMLButtonElement>('[data-vinyl-action="crackle"]');
    const toggleLabel = this.spinning ? ui.vinylStopBtn : ui.vinylSpinBtn;

    if (deck) {
      deck.classList.toggle('state-playing', this.spinning);
      deck.classList.toggle('state-idle', !this.spinning);
    }
    if (plinth) {
      plinth.setAttribute('aria-label', toggleLabel);
      plinth.setAttribute('aria-pressed', String(this.spinning));
    }
    if (arm) {
      arm.classList.toggle('is-engaged', this.spinning);
    }
    if (statusLine) {
      statusLine.textContent = this.spinning ? ui.vinylStatusSpinning : ui.vinylStatusReady;
    }
    if (spinBtn) {
      spinBtn.textContent = toggleLabel;
    }
    if (crackleBtn) {
      crackleBtn.classList.toggle('is-on', this.crackleOn);
      crackleBtn.setAttribute('aria-pressed', String(this.crackleOn));
    }
    this._startPlatterMotor();
  }

  applyPlaylistInput(raw: string): boolean {
    const parsedId = parseNetEasePlaylistId(raw);
    const ui = ATELIER_I18N.ui[this.lang];
    if (!parsedId) {
      this.inputError = true;
      const errEl = this.host.querySelector<HTMLElement>('.vinyl-netease-error');
      if (errEl) {
        errEl.textContent = ui.vinylNeteaseInvalid;
        errEl.hidden = false;
      }
      return false;
    }

    this.playlistId = parsedId;
    this.inputDraft = '';
    this.inputError = false;
    this.spinning = true;
    this.audio.playStylusDrop();
    this.onPlayStateChange(true);

    const iframe = this.host.querySelector<HTMLIFrameElement>('.vinyl-netease-iframe');
    if (iframe) {
      iframe.src = buildNetEaseEmbedUrl(this.playlistId);
    }
    const extLinks = this.host.querySelectorAll<HTMLAnchorElement>('[data-netease-ext-link]');
    const nextExtUrl = buildNetEaseExternalUrl(this.playlistId);
    extLinks.forEach((a) => {
      a.href = nextExtUrl;
    });
    const idBadge = this.host.querySelector<HTMLElement>('[data-netease-id-badge]');
    if (idBadge) idBadge.textContent = `ID · ${this.playlistId}`;
    const input = this.host.querySelector<HTMLInputElement>('.vinyl-netease-input');
    if (input) input.value = '';
    const errEl = this.host.querySelector<HTMLElement>('.vinyl-netease-error');
    if (errEl) errEl.hidden = true;
    const resetBtn = this.host.querySelector<HTMLButtonElement>('[data-vinyl-action="reset-playlist"]');
    if (resetBtn) {
      resetBtn.hidden = this.playlistId === ATELIER_NETEASE_PLAYLIST.neteasePlaylistId;
    }
    this._syncTurntableVisuals();
    this.onToast(ui.vinylNeteaseSwitched.replace('{id}', this.playlistId));
    return true;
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
      else if (act === 'toggle-spin' || act === 'toggle-plinth') this.toggleSpin();
      else if (act === 'crackle') this.toggleCrackle();
      else if (act === 'reset-playlist') {
        this.applyPlaylistInput(ATELIER_NETEASE_PLAYLIST.neteasePlaylistId);
      }
    });

    this.host.addEventListener('keydown', (e) => {
      const target = e.target as HTMLElement | null;
      if (!target?.matches('.turntable-plinth')) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.toggleSpin();
      }
    });

    this.host.addEventListener('submit', (e) => {
      const form = (e.target as HTMLElement | null)?.closest<HTMLFormElement>('.vinyl-netease-form');
      if (!form) return;
      e.preventDefault();
      const input = form.querySelector<HTMLInputElement>('.vinyl-netease-input');
      this.applyPlaylistInput(input ? input.value : this.inputDraft);
    });

    this.host.addEventListener('input', (e) => {
      const target = e.target as HTMLInputElement | null;
      if (target && target.classList.contains('vinyl-netease-input')) {
        this.inputDraft = target.value;
        if (this.inputError) {
          this.inputError = false;
          const errEl = this.host.querySelector<HTMLElement>('.vinyl-netease-error');
          if (errEl) errEl.hidden = true;
        }
      }
    });
  }

  render(): void {
    const lang = this.lang;
    const ui = ATELIER_I18N.ui[lang];
    const cfg = ATELIER_NETEASE_PLAYLIST;
    const embedUrl = buildNetEaseEmbedUrl(this.playlistId);
    const externalUrl =
      this.playlistId === cfg.neteasePlaylistId && cfg.neteasePlaylistUrl
        ? cfg.neteasePlaylistUrl
        : buildNetEaseExternalUrl(this.playlistId);
    const isDefault = this.playlistId === cfg.neteasePlaylistId;

    this.host.innerHTML = `
      <div class="modal-shell vinyl-shell vinyl-netease-shell" role="dialog" aria-modal="true" aria-label="${escHtml(ui.vinylHeading)}">
        <div class="modal-head">
          <div>
            <div class="modal-eyebrow">${escHtml(ui.vinylHeading)}</div>
            <div class="modal-subnote">${escHtml(ui.vinylSub)}</div>
          </div>
          <button type="button" class="studio-close-btn" data-vinyl-action="close">${escHtml(ui.close)}</button>
        </div>

        <div class="vinyl-grid vinyl-netease-grid">
          <div class="turntable-deck ${this.spinning ? 'state-playing' : 'state-idle'}">
            <div class="turntable-plinth" data-vinyl-action="toggle-plinth" role="button" tabindex="0" aria-pressed="${this.spinning}" aria-label="${escHtml(this.spinning ? ui.vinylStopBtn : ui.vinylSpinBtn)}">
              <div class="turntable-platter-well">
                <span class="af-strobe-rim" aria-hidden="true"></span>
                <span class="af-mat-rings" aria-hidden="true"></span>
                <div class="turntable-platter has-disc">
                  <div class="vinyl-disc">
                    <div class="vinyl-grooves"></div>
                    <div class="vinyl-sheen"></div>
                    <div class="vinyl-label" style="background:radial-gradient(circle at 32% 30%, #d56a4f, ${escHtml(cfg.labelColor)} 62%, #6d261a 100%);">
                      <span class="vinyl-label-ring"></span>
                      <span class="vinyl-label-text">163</span>
                    </div>
                    <div class="vinyl-spindle"></div>
                    <span class="af-radius" aria-hidden="true"></span>
                  </div>
                </div>
              </div>

              <div class="tonearm-pivot ${this.spinning ? 'is-engaged' : ''}">
                <div class="tonearm-base"><span class="af-gimbal-ring" aria-hidden="true"></span></div>
                <div class="tonearm-wand">
                  <div class="tonearm-counterweight"></div>
                  <div class="tonearm-headshell"></div>
                </div>
              </div>

              <div class="af-drive" aria-hidden="true"><i></i><span>DIRECT DRIVE<br>33⅓ RPM</span></div>
              <span class="af-rest" aria-hidden="true"></span>
              <span class="af-switch" aria-hidden="true"></span>
              <span class="af-screws" aria-hidden="true"></span>
            </div>

            <div class="vinyl-now-playing">
              <div class="vinyl-status-line">${escHtml(this.spinning ? ui.vinylStatusSpinning : ui.vinylStatusReady)}</div>
              <div class="vinyl-track-title">${escHtml(cfg.title[lang])}</div>
              <div class="vinyl-track-meta">
                <span>${escHtml(cfg.subtitle[lang])}</span>
                <span class="vinyl-source-pill" data-netease-id-badge>ID · ${escHtml(this.playlistId)}</span>
              </div>
              <div class="vinyl-controls vinyl-netease-controls">
                <button type="button" class="studio-primary-btn vinyl-spin-btn" data-vinyl-action="toggle-spin">${escHtml(this.spinning ? ui.vinylStopBtn : ui.vinylSpinBtn)}</button>
                <button type="button" class="studio-toggle-pill ${this.crackleOn ? 'is-on' : ''}" data-vinyl-action="crackle" aria-pressed="${this.crackleOn}">${escHtml(ui.vinylCrackle)}</button>
              </div>
            </div>
          </div>

          <div class="vinyl-side-panel vinyl-netease-panel">
            <div class="vinyl-section-head">
              <h4>${escHtml(ui.vinylNeteaseTitle)}</h4>
              <div class="vinyl-netease-head-actions">
                <button type="button" class="studio-nav-btn vinyl-netease-reset" data-vinyl-action="reset-playlist" ${isDefault ? 'hidden' : ''}>${escHtml(ui.vinylNeteaseReset)}</button>
                <a class="vinyl-netease-inline-link" data-netease-ext-link href="${escHtml(externalUrl)}" target="_blank" rel="noopener noreferrer">${escHtml(ui.vinylNeteaseOpen)}</a>
              </div>
            </div>

            <form class="vinyl-netease-form" novalidate>
              <input
                type="text"
                class="vinyl-netease-input"
                value="${escHtml(this.inputDraft)}"
                placeholder="${escHtml(ui.vinylNeteaseInputPlaceholder)}"
                aria-label="${escHtml(ui.vinylNeteaseInputPlaceholder)}"
                autocomplete="off"
                spellcheck="false"
              />
              <button type="submit" class="studio-primary-btn vinyl-netease-submit">${escHtml(ui.vinylNeteaseApply)}</button>
            </form>
            <div class="vinyl-netease-error" role="alert" ${this.inputError ? '' : 'hidden'}>${this.inputError ? escHtml(ui.vinylNeteaseInvalid) : ''}</div>

            <div class="vinyl-netease-frame">
              <iframe
                class="vinyl-netease-iframe"
                title="${escHtml(ui.vinylNeteaseTitle)}"
                src="${escHtml(embedUrl)}"
                frameborder="0"
                marginwidth="0"
                marginheight="0"
                loading="lazy"
                referrerpolicy="no-referrer-when-downgrade"
                allow="autoplay; encrypted-media"
              ></iframe>
            </div>
            <p class="vinyl-netease-hint">${escHtml(ui.vinylNeteaseHint)}</p>
          </div>
        </div>
      </div>
    `;

    this._startPlatterMotor();
  }

  getState(): VinylStateSnapshot {
    return {
      open: this.open,
      spinning: this.spinning,
      playlistId: this.playlistId,
      playlistUrl: buildNetEaseExternalUrl(this.playlistId),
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
