import type { SiteLang } from '../../../data/site';
import { prefersReducedMotion } from '../runtime';
import { getSiteLang } from '../store';
import type { FolioController } from './folio';
import type {
  CloseReaderOptions,
  FolioArticleRecord,
  JournalModalBridge,
  OpenArticleOptions,
  ReaderTheme,
} from './types';

export interface ReaderController {
  openArticle(id?: string, triggerEl?: HTMLElement | null, opts?: OpenArticleOptions): void;
  closeReaderModal(opts?: CloseReaderOptions): void;
  toggleReaderTheme(): void;
  setReaderLang(lang: SiteLang): void;
  syncSiteLang(lang: SiteLang): void;
}

interface OpenerRef {
  kind: 'story' | 'column' | 'id';
  id: string;
}

export function createReaderController(
  folio: FolioController,
  bridge: JournalModalBridge
): ReaderController {
  let activeArticleId: string | null = null;
  let readerTheme: ReaderTheme = 'paper';
  let readerLang: SiteLang = window.siteLang === 'en' ? 'en' : getSiteLang();

  const flight = {
    layer: null as HTMLElement | null,
    ownsLayer: false,
    anims: [] as Animation[],
    timer: 0,
    opener: null as OpenerRef | null,
    savedScrollY: 0,
    tocHeadings: [] as HTMLElement[],
    scrollRaf: 0,
    tocTouched: false,
    modalBound: false,
  };

  function getFlightLayer(): HTMLElement {
    const portalLayer = document.getElementById('j-flight-layer');
    if (portalLayer) {
      portalLayer.innerHTML = '';
      portalLayer.hidden = false;
      flight.layer = portalLayer;
      flight.ownsLayer = false;
      return portalLayer;
    }
    const created = document.createElement('div');
    created.id = 'j-flight-layer';
    created.setAttribute('aria-hidden', 'true');
    document.body.appendChild(created);
    flight.layer = created;
    flight.ownsLayer = true;
    return created;
  }

  function cancelReaderFlight(): void {
    if (flight.timer) {
      window.clearTimeout(flight.timer);
      flight.timer = 0;
    }
    for (const a of flight.anims) {
      try {
        a.cancel();
      } catch {
        // Ignore already finished
      }
    }
    flight.anims.length = 0;
    if (flight.layer) {
      flight.layer.innerHTML = '';
      if (flight.ownsLayer) {
        flight.layer.remove();
      } else {
        flight.layer.hidden = true;
      }
      flight.layer = null;
      flight.ownsLayer = false;
    }
    const coverEl = document.getElementById('jr-cover');
    const titleEl = document.getElementById('reader-article-title');
    const bodyEl = document.getElementById('reader-article-body');
    const leadEl = document.getElementById('reader-article-lead');
    const modal = document.getElementById('reader-modal');
    if (coverEl) coverEl.style.visibility = '';
    if (titleEl) titleEl.style.visibility = '';
    if (bodyEl) bodyEl.style.opacity = '';
    if (leadEl) leadEl.style.opacity = '';
    if (modal) modal.style.opacity = '';
  }

  function isRectVisible(rect: DOMRect | null): rect is DOMRect {
    return Boolean(
      rect &&
        rect.width > 12 &&
        rect.height > 12 &&
        rect.bottom > 0 &&
        rect.top < window.innerHeight &&
        rect.right > 0 &&
        rect.left < window.innerWidth
    );
  }

  function resolveOpenerNode(): HTMLElement | null {
    const last = bridge.getLastTrigger();
    if (last && last.isConnected && last.offsetParent !== null) {
      return last;
    }
    const op = flight.opener;
    if (!op) return null;
    if (op.kind === 'story') return folio.getCard(op.id);
    if (op.kind === 'column') return folio.getColumnTrigger(op.id);
    if (op.kind === 'id') return document.getElementById(op.id);
    return null;
  }

  function captureOpener(
    triggerEl: HTMLElement | null | undefined,
    articleId: string,
    fromColumnId: string | null
  ): void {
    const active = document.activeElement;
    const el =
      triggerEl && triggerEl.nodeType === 1
        ? triggerEl
        : active instanceof HTMLElement
          ? active
          : null;

    if (fromColumnId) {
      const colBtn = folio.getColumnTrigger(fromColumnId);
      bridge.setLastTrigger(colBtn || el);
      flight.opener = { kind: 'column', id: fromColumnId };
      return;
    }
    if (el?.dataset?.jStory) {
      bridge.setLastTrigger(el);
      flight.opener = { kind: 'story', id: el.dataset.jStory };
      return;
    }
    if (el?.id) {
      bridge.setLastTrigger(el);
      flight.opener = { kind: 'id', id: el.id };
      return;
    }
    if (el && el !== document.body && el.closest('button, a')) {
      bridge.setLastTrigger(el);
      flight.opener = null;
      return;
    }
    const matchingCard = folio.getCard(articleId);
    if (matchingCard) {
      bridge.setLastTrigger(matchingCard);
      flight.opener = { kind: 'story', id: articleId };
    } else {
      bridge.setLastTrigger(el);
      flight.opener = null;
    }
  }

  function syncReaderChrome(): void {
    const modal = document.getElementById('reader-modal');
    const label = document.getElementById('reader-theme-label');
    const themeBtn = document.getElementById('reader-theme-btn');
    const closeBtn = document.getElementById('reader-close-btn');
    const zhBtn = document.getElementById('reader-lang-zh');
    const enBtn = document.getElementById('reader-lang-en');
    const tocBtn = document.getElementById('jr-index');
    const permalinkBtn = document.getElementById('reader-permalink-btn') as HTMLAnchorElement | null;
    const permalinkLabel = document.getElementById('reader-permalink-label');
    const langGroup = modal?.querySelector('.reader-lang-group') ?? null;

    if (modal) {
      modal.setAttribute('data-theme', readerTheme);
      modal.setAttribute('lang', readerLang === 'en' ? 'en' : 'zh-CN');
    }
    if (zhBtn) {
      zhBtn.classList.toggle('is-active', readerLang === 'zh');
      zhBtn.setAttribute('aria-pressed', String(readerLang === 'zh'));
    }
    if (enBtn) {
      enBtn.classList.toggle('is-active', readerLang === 'en');
      enBtn.setAttribute('aria-pressed', String(readerLang === 'en'));
    }
    if (langGroup) {
      langGroup.setAttribute('aria-label', folio.strings('文章语言', 'Article language', readerLang));
    }
    if (label) {
      label.textContent =
        readerTheme === 'night'
          ? folio.strings('暖纸', 'Paper', readerLang)
          : folio.strings('夜间', 'Night', readerLang);
    }
    if (themeBtn) {
      const tip =
        readerTheme === 'night'
          ? folio.strings('切换为暖纸阅读', 'Switch to warm paper', readerLang)
          : folio.strings('切换为夜间阅读', 'Switch to night mode', readerLang);
      themeBtn.title = tip;
      themeBtn.setAttribute('aria-label', tip);
      themeBtn.setAttribute('aria-pressed', String(readerTheme === 'night'));
    }
    if (closeBtn) {
      const span = closeBtn.querySelector('span');
      if (span) span.textContent = folio.strings('返回', 'Back', readerLang);
      closeBtn.setAttribute(
        'aria-label',
        folio.strings('返回杂志列表', 'Back to journal', readerLang)
      );
    }
    if (tocBtn) {
      const span = tocBtn.querySelector('span');
      if (span) span.textContent = folio.strings('目录', 'Contents', readerLang);
      tocBtn.setAttribute(
        'aria-label',
        folio.strings('展开或收起文章目录', 'Toggle article contents', readerLang)
      );
    }
    if (permalinkLabel) {
      permalinkLabel.textContent = folio.strings('独立页', 'Full page', readerLang);
    }
    if (permalinkBtn) {
      const art = folio.article(activeArticleId);
      if (art) {
        permalinkBtn.href = readerLang === 'en' ? `${art.permalink}?lang=en` : art.permalink;
      }
      const tip = folio.strings('在独立文章页打开', 'Open standalone article page', readerLang);
      permalinkBtn.title = tip;
      permalinkBtn.setAttribute('aria-label', tip);
    }
  }

  function setReaderTocOpen(open: boolean, manual = false): void {
    const toc = document.getElementById('jr-toc');
    const btn = document.getElementById('jr-index');
    if (!toc || !btn) return;
    if (manual) flight.tocTouched = true;
    const hasItems = flight.tocHeadings.length > 0;
    const next = Boolean(open && hasItems);
    toc.hidden = !next;
    btn.hidden = !hasItems;
    btn.setAttribute('aria-expanded', String(next));
  }

  function buildReaderToc(): void {
    const bodyEl = document.getElementById('reader-article-body');
    const toc = document.getElementById('jr-toc');
    if (!bodyEl || !toc) return;
    const headings = Array.from(bodyEl.querySelectorAll<HTMLElement>('h2'));
    flight.tocHeadings = headings;
    if (!headings.length) {
      toc.innerHTML = '';
      setReaderTocOpen(false);
      return;
    }
    headings.forEach((h, idx) => {
      h.id = `jr-sec-${idx + 1}`;
      h.setAttribute('tabindex', '-1');
    });
    const label = folio.strings('目录索引', 'Contents', readerLang);
    const stripPrefix = (s: string) =>
      s.replace(/^(?:[一二三四五六七八九十百]+[、.．]\s*|\d+[.、)）]\s*)/, '').trim() || s;
    toc.setAttribute('aria-label', label);
    toc.innerHTML =
      `<p class="jr-toc-label">${folio.esc(label)}</p>` +
      `<div class="jr-toc-list">${headings
        .map(
          (h, idx) =>
            `<button type="button" class="jr-toc-link${idx === 0 ? ' is-active' : ''}" data-jr-target="${h.id}"${
              idx === 0 ? ' aria-current="true"' : ''
            }>` +
            `<span>${String(idx + 1).padStart(2, '0')}</span>` +
            `<span>${folio.esc(stripPrefix((h.textContent || '').trim()))}</span>` +
            `</button>`
        )
        .join('')}</div>`;
    if (!flight.tocTouched) {
      setReaderTocOpen(window.innerWidth >= 1240, false);
    } else {
      const btn = document.getElementById('jr-index');
      setReaderTocOpen(btn ? btn.getAttribute('aria-expanded') === 'true' : false, false);
    }
  }

  function syncActiveToc(pane: HTMLElement): void {
    const headings = flight.tocHeadings;
    const toc = document.getElementById('jr-toc');
    if (!pane || !toc || !headings.length) return;
    const paneTop = pane.getBoundingClientRect().top;
    let activeIdx = 0;
    for (let i = 0; i < headings.length; i++) {
      if (headings[i].getBoundingClientRect().top - paneTop <= 130) {
        activeIdx = i;
      }
    }
    const maxScroll = pane.scrollHeight - pane.clientHeight;
    if (maxScroll > 0 && pane.scrollTop >= maxScroll - 16) {
      activeIdx = headings.length - 1;
    }
    toc.querySelectorAll<HTMLElement>('.jr-toc-link').forEach((btn, idx) => {
      const on = idx === activeIdx;
      btn.classList.toggle('is-active', on);
      if (on) btn.setAttribute('aria-current', 'true');
      else btn.removeAttribute('aria-current');
    });
  }

  function syncReaderProgressNow(): void {
    const pane = document.getElementById('reader-scroll-pane');
    const fill = document.getElementById('reader-progress-fill');
    const track = fill?.parentElement ?? null;
    const readout = document.getElementById('jr-progress-num');
    if (!pane || !fill) return;
    const maxScroll = pane.scrollHeight - pane.clientHeight;
    const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, pane.scrollTop / maxScroll)) : 1;
    const pct = Math.round(ratio * 100);
    fill.style.transform = `scaleX(${ratio.toFixed(4)})`;
    if (track) track.setAttribute('aria-valuenow', String(pct));
    if (readout) readout.textContent = `${pct}%`;
    syncActiveToc(pane);
  }

  function updateReaderProgress(): void {
    syncReaderProgressNow();
    if (flight.scrollRaf) return;
    flight.scrollRaf = requestAnimationFrame(() => {
      flight.scrollRaf = 0;
      syncReaderProgressNow();
    });
  }

  function renderReaderContent(preserveScroll: boolean): void {
    if (!activeArticleId) return;
    const article = folio.article(activeArticleId) || folio.articles[0];
    if (!article) return;

    const pane = document.getElementById('reader-scroll-pane');
    let scrollRatio = 0;
    if (preserveScroll && pane && pane.scrollHeight > pane.clientHeight) {
      scrollRatio = pane.scrollTop / (pane.scrollHeight - pane.clientHeight);
    }

    const breadcrumbEl = document.getElementById('reader-breadcrumb');
    const metaEl = document.getElementById('reader-meta-strip');
    const titleEl = document.getElementById('reader-article-title');
    const leadEl = document.getElementById('reader-article-lead');
    const coverEl = document.getElementById('jr-cover');
    const bodyEl = document.getElementById('reader-article-body');
    const footerEl = document.getElementById('reader-article-footer');

    if (breadcrumbEl) {
      breadcrumbEl.textContent = `${folio.pick(article.badge, readerLang)} · ${article.date}`;
    }

    if (metaEl) {
      metaEl.innerHTML =
        `<span class="jr-meta-badge">${folio.esc(folio.pick(article.badge, readerLang))}</span>` +
        `<time datetime="${folio.esc(article.date)}">${folio.esc(article.date)}</time>` +
        `<span>${folio.esc(folio.time(article, readerLang))}</span>`;
    }

    if (titleEl) titleEl.textContent = folio.pick(article.title, readerLang);
    if (leadEl) leadEl.textContent = folio.pick(article.excerpt, readerLang);

    if (coverEl) {
      if (article.plate || folio.plates[article.id]) {
        const col = article.columnId ? folio.columns[article.columnId] : null;
        const captionLeft = col
          ? `${col.code} · ${folio.pick(col.title, readerLang)}`
          : folio.strings('纸间 · 独立随笔插画', 'Folio · Essay Plate', readerLang);
        coverEl.innerHTML =
          `${folio.plate(article, true, true)}` +
          `<figcaption><span>${folio.esc(captionLeft)}</span><span>${folio.esc(article.date)}</span></figcaption>`;
      } else {
        coverEl.innerHTML = '';
      }
    }

    if (bodyEl) bodyEl.innerHTML = folio.pick(article.body, readerLang);

    buildReaderToc();

    if (footerEl) {
      const ordered = folio.articles;
      const idx = ordered.findIndex((a) => a.id === article.id);
      const prevArt = idx > 0 ? ordered[idx - 1] : null;
      const nextArt = idx >= 0 && idx < ordered.length - 1 ? ordered[idx + 1] : null;
      const rel = folio.related(article.id);
      const col = article.columnId ? folio.columns[article.columnId] : null;
      const prevTxt = folio.strings('较新一篇', 'Newer', readerLang);
      const nextTxt = folio.strings('较早一篇', 'Older', readerLang);
      const relHead = folio.strings('延伸阅读', 'Related reading', readerLang);
      const backTxt = folio.strings('返回杂志目录', 'Back to Folio', readerLang);
      const fullPageTxt = folio.strings('打开独立文章页 ↗', 'Open standalone page ↗', readerLang);
      const fullHref = readerLang === 'en' ? `${article.permalink}?lang=en` : article.permalink;

      footerEl.innerHTML =
        `<div class="jr-pager">` +
        (prevArt
          ? `<button type="button" class="jr-page-btn" data-jr-open="${folio.esc(prevArt.id)}">` +
            `<small>← ${folio.esc(prevTxt)} · ${folio.esc(prevArt.date)}</small>` +
            `<strong>${folio.esc(folio.pick(prevArt.title, readerLang))}</strong>` +
            `</button>`
          : '<span></span>') +
        (nextArt
          ? `<button type="button" class="jr-page-btn jr-page-btn--next" data-jr-open="${folio.esc(nextArt.id)}">` +
            `<small>${folio.esc(nextTxt)} · ${folio.esc(nextArt.date)} →</small>` +
            `<strong>${folio.esc(folio.pick(nextArt.title, readerLang))}</strong>` +
            `</button>`
          : '<span></span>') +
        `</div>` +
        (rel.length
          ? `<section class="jr-related" aria-label="${folio.esc(relHead)}">` +
            `<div class="jr-related-head">` +
            `<h3>${folio.esc(relHead)}</h3>` +
            (col
              ? `<button type="button" class="reader-ctrl-btn" data-jr-column="${folio.esc(col.id)}">${folio.esc(
                  folio.strings('查看所属专栏目录', 'Open series syllabus', readerLang)
                )}</button>`
              : '') +
            `</div>` +
            `<div class="jr-related-grid">${rel
              .map(
                (item) =>
                  `<button type="button" class="jr-related-card" data-jr-open="${folio.esc(item.id)}">` +
                  `${folio.plate(item, false, true)}` +
                  `<span><small>${folio.esc(folio.pick(item.badge, readerLang))} · ${folio.esc(
                    folio.time(item, readerLang)
                  )}</small>` +
                  `<strong>${folio.esc(folio.splitTitle(item, readerLang).major)}</strong></span>` +
                  `</button>`
              )
              .join('')}</div>` +
            `</section>`
          : '') +
        `<div class="jr-footer-bar">` +
        `<button type="button" class="reader-ctrl-btn" data-jr-close>← ${folio.esc(backTxt)}</button>` +
        `<a class="reader-ctrl-btn reader-permalink-btn" href="${folio.esc(fullHref)}">${folio.esc(fullPageTxt)}</a>` +
        `</div>`;
    }

    syncReaderChrome();

    if (pane) {
      if (preserveScroll) {
        const maxScroll = Math.max(0, pane.scrollHeight - pane.clientHeight);
        pane.scrollTop = Math.round(scrollRatio * maxScroll);
      } else {
        pane.scrollTop = 0;
      }
      if (flight.scrollRaf) {
        cancelAnimationFrame(flight.scrollRaf);
        flight.scrollRaf = 0;
      }
      syncReaderProgressNow();
    }
  }

  function runSharedOpenFlight(
    sourceRects: { plate: DOMRect | null; title: DOMRect | null },
    article: FolioArticleRecord
  ): void {
    const modal = document.getElementById('reader-modal');
    const coverEl = document.getElementById('jr-cover');
    const coverPlate = coverEl?.querySelector<HTMLElement>('.j-plate') ?? null;
    const titleEl = document.getElementById('reader-article-title');
    const bodyEl = document.getElementById('reader-article-body');
    const leadEl = document.getElementById('reader-article-lead');
    if (!modal || prefersReducedMotion()) return;

    const destPlateRect = coverPlate ? coverPlate.getBoundingClientRect() : null;
    const destTitleRect = titleEl ? titleEl.getBoundingClientRect() : null;
    const plateUrl = folio.plates[article.id] || article.plate || '';
    const canFlyPlate = Boolean(
      plateUrl && isRectVisible(sourceRects.plate) && isRectVisible(destPlateRect)
    );
    const canFlyTitle = Boolean(isRectVisible(sourceRects.title) && isRectVisible(destTitleRect));

    const easeOut = 'cubic-bezier(0.23, 1, 0.32, 1)';
    if (!canFlyPlate && !canFlyTitle) {
      if (bodyEl && typeof bodyEl.animate === 'function') {
        const fade = bodyEl.animate([{ opacity: 0.35 }, { opacity: 1 }], {
          duration: 160,
          easing: easeOut,
        });
        flight.anims.push(fade);
      }
      return;
    }

    const layer = getFlightLayer();
    const pending: Array<Promise<unknown>> = [];

    if (leadEl && typeof leadEl.animate === 'function') {
      flight.anims.push(
        leadEl.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 190, easing: easeOut })
      );
    }

    if (bodyEl && typeof bodyEl.animate === 'function') {
      flight.anims.push(
        bodyEl.animate([{ opacity: 0.15 }, { opacity: 1 }], {
          duration: 210,
          delay: 40,
          easing: easeOut,
          fill: 'backwards',
        })
      );
    }

    if (canFlyPlate && sourceRects.plate && destPlateRect && coverEl) {
      const sr = sourceRects.plate;
      const dr = destPlateRect;
      const ghost = document.createElement('div');
      ghost.className = 'j-flight-plate';
      ghost.style.left = `${dr.left}px`;
      ghost.style.top = `${dr.top}px`;
      ghost.style.width = `${dr.width}px`;
      ghost.style.height = `${dr.height}px`;
      const img = document.createElement('img');
      img.src = plateUrl;
      img.alt = '';
      ghost.appendChild(img);
      layer.appendChild(ghost);
      coverEl.style.visibility = 'hidden';

      const dx = sr.left - dr.left;
      const dy = sr.top - dr.top;
      const sx = sr.width / Math.max(1, dr.width);
      const sy = sr.height / Math.max(1, dr.height);
      const a = ghost.animate(
        [
          { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})` },
          { transform: 'translate3d(0, 0, 0) scale(1, 1)' },
        ],
        { duration: 280, easing: easeOut, fill: 'forwards' }
      );
      flight.anims.push(a);
      pending.push(a.finished.catch(() => {}));
    }

    if (canFlyTitle && sourceRects.title && destTitleRect && titleEl) {
      const sr = sourceRects.title;
      const dr = destTitleRect;
      const ghostTitle = document.createElement('div');
      ghostTitle.className = 'j-flight-title';
      ghostTitle.textContent = titleEl.textContent || '';
      const cs = getComputedStyle(titleEl);
      ghostTitle.style.left = `${dr.left}px`;
      ghostTitle.style.top = `${dr.top}px`;
      ghostTitle.style.width = `${dr.width}px`;
      ghostTitle.style.fontFamily = cs.fontFamily;
      ghostTitle.style.fontSize = cs.fontSize;
      ghostTitle.style.color = cs.color;
      layer.appendChild(ghostTitle);
      titleEl.style.visibility = 'hidden';

      const dx = sr.left - dr.left;
      const dy = sr.top - dr.top;
      const scale = Math.min(1.08, Math.max(0.65, sr.width / Math.max(1, dr.width)));
      const a = ghostTitle.animate(
        [
          { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${scale})`, opacity: 0.78 },
          { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
        ],
        { duration: 240, easing: easeOut, fill: 'forwards' }
      );
      flight.anims.push(a);
      pending.push(a.finished.catch(() => {}));
    }

    const settle = () => {
      if (flight.layer !== layer) return;
      cancelReaderFlight();
    };
    flight.timer = window.setTimeout(settle, 400);
    Promise.all(pending).then(settle);
  }

  function bindReaderEvents(): void {
    if (flight.modalBound) return;
    flight.modalBound = true;

    const modal = document.getElementById('reader-modal');
    if (!modal) return;

    const pane = document.getElementById('reader-scroll-pane');
    pane?.addEventListener('scroll', updateReaderProgress, { passive: true });

    modal.addEventListener('click', (e) => {
      const target = e.target as HTMLElement | null;
      const btn = target?.closest<HTMLButtonElement>('button');
      if (!btn) return;

      if (btn.hasAttribute('data-jr-close') || btn.id === 'reader-close-btn') {
        closeReaderModal();
        return;
      }
      if (btn.dataset.jrLang === 'zh' || btn.dataset.jrLang === 'en') {
        setReaderLang(btn.dataset.jrLang);
        return;
      }
      if (btn.hasAttribute('data-jr-theme') || btn.id === 'reader-theme-btn') {
        toggleReaderTheme();
        return;
      }
      if (btn.id === 'jr-index') {
        const toc = document.getElementById('jr-toc');
        setReaderTocOpen(toc ? toc.hidden : false, true);
        return;
      }
      if (btn.dataset.jrTarget) {
        const targetHeading = document.getElementById(btn.dataset.jrTarget);
        const scrollPane = document.getElementById('reader-scroll-pane');
        if (targetHeading && scrollPane) {
          const offset =
            targetHeading.getBoundingClientRect().top -
            scrollPane.getBoundingClientRect().top +
            scrollPane.scrollTop -
            16;
          scrollPane.scrollTo({
            top: Math.max(0, offset),
            behavior: prefersReducedMotion() ? 'instant' : 'smooth',
          });
          if (window.innerWidth < 1240) setReaderTocOpen(false, true);
          syncReaderProgressNow();
          folio.focus(targetHeading);
        }
        return;
      }
      if (btn.dataset.jrOpen) {
        openArticle(btn.dataset.jrOpen, null, { inReader: true });
        return;
      }
      if (btn.dataset.jrColumn) {
        const colId = btn.dataset.jrColumn;
        closeReaderModal({ instant: true });
        folio.openColumn(colId);
      }
    });

    // Capture-phase keyboard handler: mobile TOC dismiss, Escape close, Tab focus trap
    document.addEventListener(
      'keydown',
      (e) => {
        if (!modal.classList.contains('is-open')) return;
        if (e.key === 'Escape') {
          const toc = document.getElementById('jr-toc');
          if (window.innerWidth < 1240 && toc && !toc.hidden) {
            e.preventDefault();
            e.stopImmediatePropagation();
            setReaderTocOpen(false, true);
            folio.focus(document.getElementById('jr-index'));
            return;
          }
          e.preventDefault();
          e.stopImmediatePropagation();
          closeReaderModal();
          return;
        }
        if (e.key === 'Tab') {
          const focusables = Array.from(
            modal.querySelectorAll<HTMLElement>(
              'button:not([disabled]):not([hidden]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
            )
          ).filter((el) => el.offsetParent !== null);
          if (!focusables.length) return;
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (e.shiftKey) {
            if (document.activeElement === first || !modal.contains(document.activeElement)) {
              e.preventDefault();
              last.focus();
            }
          } else if (document.activeElement === last || !modal.contains(document.activeElement)) {
            e.preventDefault();
            first.focus();
          }
        }
      },
      true
    );
  }

  function openArticle(
    id?: string,
    triggerEl?: HTMLElement | null,
    opts: OpenArticleOptions = {}
  ): void {
    bindReaderEvents();
    cancelReaderFlight();

    const modal = document.getElementById('reader-modal');
    if (!modal) return;
    const alreadyOpen = modal.classList.contains('is-open');
    const inReader = Boolean(opts.inReader && alreadyOpen);

    let fromColumnId: string | null = null;
    const infoEl = document.getElementById('info-modal');
    if (!inReader && infoEl && infoEl.classList.contains('is-open')) {
      fromColumnId = bridge.getActiveColumnId();
      infoEl.classList.remove('is-open');
      infoEl.setAttribute('aria-hidden', 'true');
      bridge.clearActiveColumn();
    }

    const article =
      (id ? folio.article(id) : null) || folio.feature || folio.articles[0] || null;
    if (!article) return;

    let sourceRects: { plate: DOMRect | null; title: DOMRect | null } = {
      plate: null,
      title: null,
    };
    if (!inReader) {
      if (!alreadyOpen) {
        flight.savedScrollY = window.scrollY;
        captureOpener(triggerEl, article.id, fromColumnId);
        flight.tocTouched = false;
      }
      const sourceCard =
        triggerEl?.dataset?.jStory
          ? triggerEl
          : !fromColumnId
            ? folio.getCard(article.id)
            : null;
      if (sourceCard) {
        const pEl = sourceCard.querySelector<HTMLElement>('.j-plate');
        const tEl = sourceCard.querySelector<HTMLElement>('.v2-blog-row-title');
        sourceRects = {
          plate: pEl ? pEl.getBoundingClientRect() : null,
          title: tEl ? tEl.getBoundingClientRect() : null,
        };
      }
      readerLang = window.siteLang === 'en' ? 'en' : getSiteLang();
    }

    activeArticleId = article.id;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    renderReaderContent(false);
    bridge.syncBodyScrollLock();

    if (!inReader) {
      runSharedOpenFlight(sourceRects, article);
    } else if (!prefersReducedMotion()) {
      const measure = modal.querySelector<HTMLElement>('.reader-measure');
      if (measure && typeof measure.animate === 'function') {
        const swap = measure.animate([{ opacity: 0.45 }, { opacity: 1 }], {
          duration: 150,
          easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
        });
        flight.anims.push(swap);
      }
    }

    const closeBtn = document.getElementById('reader-close-btn');
    const scrollPane = document.getElementById('reader-scroll-pane');
    folio.focus(closeBtn || scrollPane || document.getElementById('reader-article-title'));
  }

  function closeReaderModal(opts: CloseReaderOptions = {}): void {
    const modal = document.getElementById('reader-modal');
    if (!modal || !modal.classList.contains('is-open')) return;

    cancelReaderFlight();

    const pane = document.getElementById('reader-scroll-pane');
    const closingArticle = folio.article(activeArticleId);
    const coverPlate = document.querySelector<HTMLElement>('#jr-cover .j-plate');
    const titleEl = document.getElementById('reader-article-title');
    const srcPlateRect = coverPlate ? coverPlate.getBoundingClientRect() : null;
    const srcTitleRect = titleEl ? titleEl.getBoundingClientRect() : null;
    const titleText = titleEl?.textContent || '';
    const titleStyle = titleEl ? getComputedStyle(titleEl) : null;
    const nearTop = !pane || pane.scrollTop < 260;

    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    activeArticleId = null;
    bridge.syncBodyScrollLock();

    if (Math.abs(window.scrollY - flight.savedScrollY) > 1) {
      window.scrollTo({ top: flight.savedScrollY, behavior: 'instant' });
    }

    const instant = Boolean(opts.instant);
    if (!instant && !prefersReducedMotion() && nearTop && closingArticle) {
      const destCard = folio.getCard(closingArticle.id);
      const destPlate = destCard?.querySelector<HTMLElement>('.j-plate') ?? null;
      const destTitle = destCard?.querySelector<HTMLElement>('.v2-blog-row-title') ?? null;
      const destPlateRect = destPlate ? destPlate.getBoundingClientRect() : null;
      const destTitleRect = destTitle ? destTitle.getBoundingClientRect() : null;
      const plateUrl = folio.plates[closingArticle.id] || closingArticle.plate || '';

      if (plateUrl && isRectVisible(destPlateRect) && isRectVisible(srcPlateRect)) {
        const layer = getFlightLayer();
        const easeOut = 'cubic-bezier(0.23, 1, 0.32, 1)';
        const pending: Array<Promise<unknown>> = [];

        const ghost = document.createElement('div');
        ghost.className = 'j-flight-plate';
        ghost.style.left = `${destPlateRect.left}px`;
        ghost.style.top = `${destPlateRect.top}px`;
        ghost.style.width = `${destPlateRect.width}px`;
        ghost.style.height = `${destPlateRect.height}px`;
        const img = document.createElement('img');
        img.src = plateUrl;
        img.alt = '';
        ghost.appendChild(img);
        layer.appendChild(ghost);

        const dx = srcPlateRect.left - destPlateRect.left;
        const dy = srcPlateRect.top - destPlateRect.top;
        const sx = srcPlateRect.width / Math.max(1, destPlateRect.width);
        const sy = srcPlateRect.height / Math.max(1, destPlateRect.height);
        const a = ghost.animate(
          [
            { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`, opacity: 0.96 },
            { transform: 'translate3d(0, 0, 0) scale(1, 1)', opacity: 1 },
          ],
          { duration: 220, easing: easeOut, fill: 'forwards' }
        );
        flight.anims.push(a);
        pending.push(a.finished.catch(() => {}));

        if (destTitle && isRectVisible(destTitleRect) && isRectVisible(srcTitleRect) && titleStyle) {
          const destColor = getComputedStyle(destTitle).color || '#27231f';
          const gt = document.createElement('div');
          gt.className = 'j-flight-title';
          gt.textContent = titleText;
          gt.style.left = `${destTitleRect.left}px`;
          gt.style.top = `${destTitleRect.top}px`;
          gt.style.width = `${destTitleRect.width}px`;
          gt.style.fontFamily = titleStyle.fontFamily;
          gt.style.fontSize = titleStyle.fontSize;
          gt.style.color = destColor;
          layer.appendChild(gt);

          const tdx = srcTitleRect.left - destTitleRect.left;
          const tdy = srcTitleRect.top - destTitleRect.top;
          const ta = gt.animate(
            [
              { transform: `translate3d(${tdx}px, ${tdy}px, 0)`, opacity: 0.85 },
              { transform: 'translate3d(0, 0, 0)', opacity: 0 },
            ],
            { duration: 180, easing: easeOut, fill: 'forwards' }
          );
          flight.anims.push(ta);
          pending.push(ta.finished.catch(() => {}));
        }

        const settleClose = () => {
          if (flight.layer !== layer) return;
          cancelReaderFlight();
        };
        flight.timer = window.setTimeout(settleClose, 320);
        Promise.all(pending).then(settleClose);
      }
    }

    const focusTarget = resolveOpenerNode();
    if (focusTarget) {
      folio.focus(focusTarget);
    }
    bridge.setLastTrigger(null);
    flight.opener = null;
  }

  function toggleReaderTheme(): void {
    readerTheme = readerTheme === 'paper' ? 'night' : 'paper';
    syncReaderChrome();
  }

  function setReaderLang(lang: SiteLang): void {
    readerLang = lang === 'en' ? 'en' : 'zh';
    renderReaderContent(true);
  }

  function syncSiteLang(lang: SiteLang): void {
    const modal = document.getElementById('reader-modal');
    if (modal?.classList.contains('is-open') && activeArticleId) {
      readerLang = lang === 'en' ? 'en' : 'zh';
      renderReaderContent(true);
    }
  }

  return {
    openArticle,
    closeReaderModal,
    toggleReaderTheme,
    setReaderLang,
    syncSiteLang,
  };
}
