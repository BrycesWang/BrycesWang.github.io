/**
 * 01 Atelier — Wall Prints & Expanded Editorial Poster Sheet (Posters I / II / III).
 * Shares typography & imagery between UV-locked wall prints and the close-up modal.
 */

import {
  ATELIER_CHAPTER_DIRECTORY,
  ATELIER_I18N,
  ATELIER_POSTER_LABELS,
  getAtelierAssets,
} from '../../../data/atelier';
import type { ChapterId, SiteLang } from '../../../data/site';
import type { AtelierAudioEngine } from './bus';

export function pad2(i: number): string {
  return String(i).padStart(2, '0');
}

export function escHtml(x: unknown): string {
  return String(x ?? '').replace(/[<>&"']/g, (c) => {
    if (c === '<') return '&lt;';
    if (c === '>') return '&gt;';
    if (c === '&') return '&amp;';
    if (c === '"') return '&quot;';
    return '&#39;';
  });
}

function t(lang: SiteLang, zh: string, en: string): string {
  return lang === 'en' ? en : zh;
}

/**
 * Render one of the three UV-locked wall print miniatures.
 * When `alexIdleSrc` is empty (prior to chapter warmup), renders `data-atelier-idle-img`
 * without `src` so zero premature network requests fire during 000 BOOT.
 */
export function renderWallPrint(i: number, lang: SiteLang, alexIdleSrc: string): string {
  const lbl = ATELIER_POSTER_LABELS[i];
  const ink = `<span class="af-ink">${t(lang, lbl.zh, lbl.en)}</span>`;
  const badge = `<span class="af-top">${ink}<small>${['PORTRAIT', 'NOTES', 'INDEX'][i]} &nbsp; ${['I', 'II', 'III'][i]}</small></span>`;

  const imgAttr = alexIdleSrc
    ? `src="${escHtml(alexIdleSrc)}" data-atelier-idle-img="1"`
    : `data-atelier-idle-img="1"`;

  const contents = [
    `<span class="af-person"><i></i><img alt="" draggable="false" decoding="async" ${imgAttr}><strong>Chenyu<br>Wang</strong></span>
     <span class="af-id">${t(lang, '创意技术架构师', 'Creative Technologist')}</span><span class="af-copy">${t(lang, '在上海做图形与交互。<br>读书，听黑胶，看电影。', 'Web graphics &amp; motion.<br>Books, vinyl &amp; cinema.')}</span>`,
    `<span class="af-sun"></span><span class="af-maxim">${t(lang, '声音是<br>看不见的<br>材质。', 'Sound is<br>invisible<br>texture.')}</span><span class="af-sign">Chenyu Wang</span>`,
    `<span class="af-list">${ATELIER_CHAPTER_DIRECTORY.map(
      (ch, k) =>
        `<span><b>${pad2(k)}</b><span class="af-ch-pri">${t(lang, ch.name.zh, ch.name.en)}</span><i>${t(lang, ch.name.en, ch.name.zh)}</i></span>`
    ).join('')}</span>`,
  ][i];

  const endLabels: [string, string][] = [
    ['阅读全文', 'Read profile'],
    ['读四则简语', 'Read notes'],
    ['进入目录', 'Open index'],
  ];

  return `<span aria-hidden="true" class="af-paper af-p${i}">${badge}${contents}<span class="af-end">${t(lang, endLabels[i][0], endLabels[i][1])}<b>↗</b></span></span>`;
}

function renderPosterHero(i: number, lang: SiteLang): string {
  const assets = getAtelierAssets();
  if (i === 0) {
    return `<div class="af-portrait"><i></i><img src="${escHtml(assets.alexIdle)}" alt="Chenyu Wang" draggable="false" decoding="async"><h2>Chenyu<br>Wang</h2></div>`;
  }
  if (i === 1) {
    return `<div class="af-manifest"><span class="af-sun"></span><h2>${t(lang, '声音是<br>看不见的<br>材质。', 'Sound is<br>invisible<br>texture.')}</h2><span class="af-sign">Chenyu Wang</span></div>`;
  }
  return `<div class="af-index"><h2>00—05</h2><div class="af-index-sub">${t(lang, '六章全站策展目录', 'SIX-CHAPTER EXHIBITION ATLAS')}</div><img alt="" draggable="false" decoding="async" src="${escHtml(assets.posters.poster3)}"></div>`;
}

export interface PostersModalDeps {
  audio: AtelierAudioEngine;
  onClose: () => void;
  onFrameFocus: (index: number) => void;
  onToast: (msg: string) => void;
  onJumpChapter: (targetSecId: ChapterId) => void;
}

export class AtelierPostersModal {
  host: HTMLElement;
  audio: AtelierAudioEngine;
  onClose: () => void;
  onFrameFocus: (index: number) => void;
  onToast: (msg: string) => void;
  onJumpChapter: (targetSecId: ChapterId) => void;

  lang: SiteLang = 'zh';
  activeIndex = 0;
  open = false;
  private _copiedTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(hostEl: HTMLElement, deps: PostersModalDeps) {
    this.host = hostEl;
    this.audio = deps.audio;
    this.onClose = deps.onClose;
    this.onFrameFocus = deps.onFrameFocus;
    this.onToast = deps.onToast;
    this.onJumpChapter = deps.onJumpChapter;
    this._bindEvents();
  }

  setLang(lang: SiteLang): void {
    this.lang = lang;
    if (this.open) this.render();
    else this.host.innerHTML = '';
  }

  show(index = 0): void {
    this.activeIndex = Math.max(0, Math.min(2, index));
    this.open = true;
    this.host.classList.add('is-open');
    this.host.setAttribute('aria-hidden', 'false');
    this.render();
  }

  hide(): void {
    this.open = false;
    if (this._copiedTimer) {
      clearTimeout(this._copiedTimer);
      this._copiedTimer = null;
    }
    this.host.classList.remove('is-open');
    this.host.setAttribute('aria-hidden', 'true');
  }

  step(delta: number): void {
    const total = ATELIER_I18N.posters.length;
    const next = (this.activeIndex + delta + total) % total;
    this.select(next);
  }

  select(idx: number): void {
    if (idx === this.activeIndex && this.open) return;
    this.activeIndex = Math.max(0, Math.min(2, idx));
    this.audio.playUiTick();
    this.onFrameFocus(this.activeIndex);
    this.render();
  }

  private _bindEvents(): void {
    this.host.addEventListener('click', (e) => {
      if (e.target === this.host) {
        this.onClose();
        return;
      }
      const target = e.target as HTMLElement | null;
      const btn = target?.closest<HTMLElement>('[data-poster-action]');
      if (!btn) return;
      const act = btn.dataset.posterAction;
      if (act === 'close') this.onClose();
      else if (act === 'prev') this.step(-1);
      else if (act === 'next') this.step(1);
      else if (act === 'tab') this.select(Number(btn.dataset.index || 0));
      else if (act === 'copy-email') void this._copyEmail(btn.dataset.email || '');
      else if (act === 'jump-chapter') {
        const secId = btn.dataset.targetSec as ChapterId | undefined;
        if (!secId || secId === 'sec-home') {
          this.onClose();
          return;
        }
        this.audio.playUiTick();
        this.onJumpChapter(secId);
      }
    });
  }

  private async _copyEmail(email: string): Promise<void> {
    let ok = false;
    try {
      await navigator.clipboard.writeText(email);
      ok = true;
    } catch {
      // Clipboard API unavailable; fallback below
    }
    if (!ok && this.open) {
      const ta = document.createElement('textarea');
      ta.value = email;
      ta.style.cssText = 'position:fixed;left:-9999px';
      this.host.append(ta);
      ta.select();
      try {
        ok = document.execCommand('copy');
      } catch {
        ok = false;
      }
      ta.remove();
    }
    if (this.open) {
      const ui = ATELIER_I18N.ui[this.lang];
      const btn = this.host.querySelector<HTMLButtonElement>('[data-poster-action="copy-email"]');
      if (btn && ok) {
        const orig = ui.copyEmail;
        btn.textContent = ui.posterCopied || t(this.lang, '已复制', 'Copied');
        if (this._copiedTimer) clearTimeout(this._copiedTimer);
        this._copiedTimer = setTimeout(() => {
          if (this.open && btn.isConnected) btn.textContent = orig;
        }, 1800);
      }
      btn?.focus({ preventScroll: true });
      this.audio.playUiTick();
      this.onToast(
        ok ? ui.copiedEmail : t(this.lang, '请手动复制邮箱地址', 'Please copy the address manually')
      );
    }
  }

  render(): void {
    const i = this.activeIndex;
    const lang = this.lang;
    const p = ATELIER_I18N.posters[i];
    const ui = ATELIER_I18N.ui[lang];
    const personal = ATELIER_I18N.posters[0];
    const notes = ATELIER_I18N.posters[1];

    let detail = '';
    if (i === 0) {
      detail = `
        <h3>${escHtml(personal.title[lang].split(' · ')[1] || personal.title[lang])}</h3>
        <p class="af-lead">${escHtml(personal.subtitle[lang])}</p>
        <p class="af-story">${escHtml(personal.bio[lang])}</p>
        <dl>${personal.stats
          .map((s) => `<div><dt>${escHtml(s.k[lang])}</dt><dd>${escHtml(s.v[lang])}</dd></div>`)
          .join('')}
          <div><dt>${t(lang, '兴趣', 'Interests')}</dt><dd>${t(lang, '阅读、黑胶唱片与电影', 'Books, records and cinema')}</dd></div>
        </dl>
        <div class="af-contacts">${personal.socials
          .map(
            (s) =>
              `<a class="poster-link-pill" href="${escHtml(s.url)}" target="_blank" rel="noopener noreferrer">${escHtml(s.label)} <span>${escHtml(s.handle)} ↗</span></a>`
          )
          .join('')}
          <div><a href="mailto:${escHtml(personal.email)}">${escHtml(personal.email)} ↗</a><button type="button" data-poster-action="copy-email" data-email="${escHtml(personal.email)}">${escHtml(ui.copyEmail)}</button></div>
        </div>`;
    } else if (i === 1) {
      detail = `
        <h3>${escHtml(notes.title[lang])}</h3>
        <p class="af-lead">${escHtml(notes.subtitle[lang])}</p>
        <ol>${notes.aphorisms
          .map((a) => `<li><em>${escHtml(a.num)}</em><span>${escHtml(a[lang])}</span></li>`)
          .join('')}</ol>`;
    } else {
      detail = `
        <h3>${t(lang, '全站目录', 'Chapter index')}</h3>
        <p class="af-lead af-dir-lead">${t(lang, '点击任意篇章直达对应场景，或返回书房继续漫游。', 'Select any chapter to jump directly, or return to the study.')}</p>
        <div class="af-directory">${ATELIER_CHAPTER_DIRECTORY.map(
          (ch, k) => `<button type="button" class="poster-chapter-btn ${k === 1 ? 'is-current' : ''}" data-poster-action="jump-chapter" data-target-sec="${ch.secId}">
            <b>${pad2(k)}</b><span><strong>${t(lang, ch.name.zh, ch.name.en)}</strong> <i>${t(lang, ch.name.en, ch.name.zh)}</i><small>${t(lang, ch.desc.zh, ch.desc.en)}</small></span><em>${k === 1 ? t(lang, '返回', 'Stay') : '↗'}</em>
          </button>`
        ).join('')}</div>`;
    }

    this.host.innerHTML = `<article class="modal-shell poster-shell af-sheet af-type${i}" role="dialog" aria-modal="true" aria-label="${escHtml(p.badge[lang])}" lang="${lang}">
      <div class="af-mast">
        <div class="poster-tabs" role="tablist">${ATELIER_POSTER_LABELS.map(
          (lbl, k) =>
            `<button type="button" role="tab" class="poster-tab ${k === i ? 'is-active' : ''}" data-poster-action="tab" data-index="${k}" aria-selected="${i === k}"><small>${['I', 'II', 'III'][k]}</small> ${t(lang, lbl.zh, lbl.en)}</button>`
        ).join('')}</div>
        <button type="button" class="studio-close-btn" data-poster-action="close" aria-label="${escHtml(ui.close)}"><span>${escHtml(ui.close)}</span> ×</button>
      </div>
      <div class="af-body">
        <div class="af-front">
          <div class="af-label"><span>${t(lang, ATELIER_POSTER_LABELS[i].zh, ATELIER_POSTER_LABELS[i].en)}</span><small>${['PORTRAIT', 'STUDIO NOTES', 'CHAPTERS'][i]} &nbsp; / &nbsp; ${pad2(i + 1)}</small></div>
          ${renderPosterHero(i, lang)}
        </div>
        <div class="af-editorial">${detail}</div>
      </div>
      <footer>
        <button type="button" data-poster-action="prev">← &nbsp; ${escHtml(ui.posterPrev)}</button>
        <span>${t(lang, '滚轮、方向键或滑动切换', 'Scroll, arrows or swipe')}</span>
        <button type="button" data-poster-action="next">${escHtml(ui.posterNext)} &nbsp; →</button>
      </footer>
    </article>`;
  }
}
