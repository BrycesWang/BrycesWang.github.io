// Client-side Motion, Bilingual State, Editorial Theme, Matrix Telemetry & Native Dialogs

const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/_#';
const THEME_STORAGE_KEY = 'folio.theme.v1';
let scrambleTimer: number | undefined;

export function scrambleTelemetry(targetText: string) {
  const el = document.getElementById('telemetry-readout');
  const dockEl = document.getElementById('dock-telemetry');
  if (dockEl) {
    dockEl.textContent = targetText.replace(/^\/\s*/, '');
  }
  if (!el) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.textContent = targetText;
    return;
  }

  window.clearInterval(scrambleTimer);
  let iter = 0;
  scrambleTimer = window.setInterval(() => {
    el.textContent = targetText
      .split('')
      .map((ch, idx) => {
        if (ch === ' ') return ' ';
        if (idx < iter) return targetText[idx];
        return SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
      })
      .join('');
    iter += 1.7;
    if (iter >= targetText.length) {
      el.textContent = targetText;
      window.clearInterval(scrambleTimer);
    }
  }, 22);
}

export function getSiteLang(): 'zh' | 'en' {
  return document.documentElement.dataset.lang === 'en' ? 'en' : 'zh';
}

export function setSiteLang(nextLang: 'zh' | 'en') {
  const html = document.documentElement;
  if (html.dataset.lang === nextLang) return;

  html.classList.add('is-switching-lang');
  window.setTimeout(() => {
    html.dataset.lang = nextLang;
    html.lang = nextLang === 'en' ? 'en' : 'zh-CN';
    try {
      localStorage.setItem('site-lang', nextLang);
    } catch {}

    const url = new URL(window.location.href);
    if (nextLang === 'en') {
      url.searchParams.set('lang', 'en');
    } else {
      url.searchParams.delete('lang');
    }
    window.history.replaceState({}, '', url.toString());

    scrambleTelemetry(nextLang === 'zh' ? '/ LANG // ZH_CN' : '/ LANG // EN_US');
    window.dispatchEvent(new CustomEvent('site:langchange', { detail: { lang: nextLang } }));
    window.dispatchEvent(new CustomEvent('fin:lang', { detail: { lang: nextLang } }));

    requestAnimationFrame(() => {
      html.classList.remove('is-switching-lang');
    });
  }, 85);
}

export function getEditorialTheme(): 'paper' | 'night' {
  return document.documentElement.dataset.theme === 'night' ? 'night' : 'paper';
}

export function setEditorialTheme(theme: 'paper' | 'night') {
  const normalized = theme === 'night' ? 'night' : 'paper';
  document.documentElement.dataset.theme = normalized;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, normalized);
  } catch {}
  syncThemeButtons(normalized);
}

export function toggleEditorialTheme() {
  setEditorialTheme(getEditorialTheme() === 'night' ? 'paper' : 'night');
}

function syncThemeButtons(theme: 'paper' | 'night') {
  const isNight = theme === 'night';
  document.querySelectorAll<HTMLElement>('[data-theme-toggle]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(isNight));
    const zhLabel = btn.querySelector<HTMLElement>('[data-theme-label-zh]');
    const enLabel = btn.querySelector<HTMLElement>('[data-theme-label-en]');
    if (zhLabel) zhLabel.textContent = isNight ? '暖纸' : '夜间';
    if (enLabel) enLabel.textContent = isNight ? 'Paper' : 'Night';
  });
}

function initLanguageControls() {
  document.querySelectorAll<HTMLElement>('[data-lang-toggle]').forEach((btn) => {
    if (btn.dataset.boundLang) return;
    btn.dataset.boundLang = '1';
    const handleToggle = (e: Event) => {
      const current = getSiteLang();
      const targetAttr = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-set-lang]')?.dataset.setLang;
      if ((targetAttr === 'zh' || targetAttr === 'en') && targetAttr !== current) {
        setSiteLang(targetAttr);
      } else {
        setSiteLang(current === 'zh' ? 'en' : 'zh');
      }
    };
    btn.addEventListener('click', handleToggle);
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleToggle(e);
      }
    });
  });
}

function initThemeControls() {
  syncThemeButtons(getEditorialTheme());
  document.querySelectorAll<HTMLElement>('[data-theme-toggle]').forEach((btn) => {
    if (btn.dataset.boundTheme) return;
    btn.dataset.boundTheme = '1';
    btn.addEventListener('click', () => toggleEditorialTheme());
  });
}

function initPointerEffects() {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  // 1. Hero 3D Multi-Layer Perspective Card (legacy homepage compatibility)
  const heroCard = document.getElementById('hero-3d-card');
  if (heroCard && !heroCard.dataset.bound3d) {
    heroCard.dataset.bound3d = '1';
    heroCard.addEventListener('pointermove', (e) => {
      const rect = heroCard.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rotY = ((px - 0.5) * 14).toFixed(2);
      const rotX = ((0.5 - py) * 12).toFixed(2);
      heroCard.style.transform = `rotateX(${rotX}deg) rotateY(${rotY}deg)`;
    });
    heroCard.addEventListener('pointerleave', () => {
      heroCard.style.transform = 'rotateX(0deg) rotateY(0deg)';
    });
  }

  // 2. Radial Spotlight Cards (legacy homepage compatibility)
  document.querySelectorAll<HTMLElement>('.spotlight-card').forEach((card) => {
    if (card.dataset.boundSpot) return;
    card.dataset.boundSpot = '1';
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(0)}px`);
      card.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(0)}px`);
    });
  });
}

function initScrollRevealAndProgress() {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
  );

  document.querySelectorAll<HTMLElement>('.scroll-reveal').forEach((el) => {
    observer.observe(el);
  });

  const sectionObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const code = (entry.target as HTMLElement).dataset.telemetrySection;
          if (code) scrambleTelemetry(code);
        }
      }
    },
    { threshold: 0.45 }
  );

  document.querySelectorAll<HTMLElement>('[data-telemetry-section]').forEach((sec) => {
    sectionObserver.observe(sec);
  });
}

function updateScrollBar() {
  const bar = document.getElementById('reading-progress-bar');
  if (!bar) return;
  const docEl = document.documentElement;
  const max = docEl.scrollHeight - docEl.clientHeight;
  const ratio = max > 20 ? Math.min(1, Math.max(0.04, window.scrollY / max)) : 0.25;
  bar.style.transform = `scaleX(${ratio.toFixed(4)})`;

  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const orb1 = document.getElementById('ambient-orb-1');
    const orb2 = document.getElementById('ambient-orb-2');
    const y = window.scrollY;
    if (orb1) orb1.style.transform = `translate3d(0, ${(y * 0.12).toFixed(1)}px, 0)`;
    if (orb2) orb2.style.transform = `translate3d(0, ${(-y * 0.1).toFixed(1)}px, 0)`;
  }
}

function initTeleportDialog() {
  const dialog = document.getElementById('teleport-dialog') as HTMLDialogElement | null;
  const input = document.getElementById('teleport-search') as HTMLInputElement | null;
  if (!dialog) return;

  const openModal = () => {
    if (!dialog.open) {
      dialog.showModal();
      if (input) {
        input.value = '';
        filterItems('');
        requestAnimationFrame(() => input.focus());
      }
    }
  };

  const filterItems = (q: string) => {
    const needle = q.trim().toLowerCase();
    dialog.querySelectorAll<HTMLElement>('[data-teleport-item]').forEach((item) => {
      const hay = (item.dataset.keywords ?? '').toLowerCase();
      item.style.display = !needle || hay.includes(needle) ? '' : 'none';
    });
  };

  document.querySelectorAll<HTMLElement>('[data-open-teleport]').forEach((btn) => {
    if (btn.dataset.boundTp) return;
    btn.dataset.boundTp = '1';
    btn.addEventListener('click', openModal);
  });

  document.querySelectorAll<HTMLElement>('[data-close-teleport]').forEach((btn) => {
    if (btn.dataset.boundTpClose) return;
    btn.dataset.boundTpClose = '1';
    btn.addEventListener('click', () => dialog.close());
  });

  if (!dialog.dataset.boundBackdrop) {
    dialog.dataset.boundBackdrop = '1';
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });
  }

  if (input && !input.dataset.boundInput) {
    input.dataset.boundInput = '1';
    input.addEventListener('input', () => filterItems(input.value));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const firstVisible = Array.from(
          dialog.querySelectorAll<HTMLAnchorElement>('a[data-teleport-item]')
        ).find((el) => el.style.display !== 'none');
        if (firstVisible) {
          dialog.close();
          firstVisible.click();
        }
      }
    });
  }
}

function initLightboxAndCodeCopy() {
  const lightbox = document.getElementById('image-lightbox') as HTMLDialogElement | null;
  const lbImg = document.getElementById('lightbox-img') as HTMLImageElement | null;
  const lbCap = document.getElementById('lightbox-caption');

  if (lightbox && !lightbox.dataset.boundLb) {
    lightbox.dataset.boundLb = '1';
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) lightbox.close();
    });
    document.getElementById('lightbox-close')?.addEventListener('click', () => lightbox.close());
  }

  document.querySelectorAll<HTMLImageElement>('.prose-blog img').forEach((img) => {
    if (img.dataset.boundZoom) return;
    img.dataset.boundZoom = '1';

    if (img.alt && !img.nextElementSibling?.classList.contains('img-auto-caption')) {
      const cap = document.createElement('span');
      cap.className = 'img-auto-caption block text-center text-xs folio-mono mb-5 opacity-70';
      cap.textContent = img.alt;
      img.insertAdjacentElement('afterend', cap);
    }

    img.addEventListener('click', () => {
      if (!lightbox || !lbImg) return;
      lbImg.src = img.currentSrc || img.src;
      lbImg.alt = img.alt || '';
      if (lbCap) lbCap.textContent = img.alt || '';
      lightbox.showModal();
    });
  });

  document.querySelectorAll<HTMLPreElement>('.prose-blog pre').forEach((pre) => {
    if (pre.dataset.boundCopy) return;
    pre.dataset.boundCopy = '1';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className =
      'absolute top-2.5 right-2.5 px-2.5 py-1 rounded-[2px] border border-[#c9a165]/30 bg-[#2a241f]/90 hover:border-[#d4725c] text-[#ede6da] text-xs folio-mono transition cursor-pointer';
    btn.textContent = 'Copy';
    btn.addEventListener('click', async () => {
      const code = pre.querySelector('code')?.innerText ?? pre.innerText;
      try {
        await navigator.clipboard.writeText(code);
        btn.textContent = 'Copied ✓';
        window.setTimeout(() => {
          btn.textContent = 'Copy';
        }, 1400);
      } catch {}
    });
    pre.appendChild(btn);
  });
}

function initHomepageInteractiveWidgets() {
  // 1. Career Stage Map Interactive Switcher (legacy homepage compatibility)
  const stageButtons = document.querySelectorAll<HTMLButtonElement>('[data-stage-btn]');
  const stagePanels = document.querySelectorAll<HTMLElement>('[data-stage-panel]');
  const stageTrackFill = document.getElementById('stage-track-fill');

  if (stageButtons.length > 0) {
    const activateStage = (index: number) => {
      stageButtons.forEach((btn, idx) => {
        const active = idx === index;
        const passed = idx <= index;
        const box = btn.querySelector<HTMLElement>('[data-stage-box]');
        const label = btn.querySelector<HTMLElement>('[data-stage-label]');
        if (box) {
          box.className = active
            ? 'w-12 h-12 rounded-2xl font-mono font-black text-xs flex items-center justify-center transition-all duration-300 bg-gradient-to-br from-orange-400 to-orange-600 text-white shadow-lg shadow-orange-500/35 scale-110 ring-4 ring-orange-200'
            : passed
              ? 'w-12 h-12 rounded-2xl font-mono font-black text-xs flex items-center justify-center transition-all duration-300 bg-slate-800 text-emerald-300 shadow'
              : 'w-12 h-12 rounded-2xl font-mono font-black text-xs flex items-center justify-center transition-all duration-300 bg-white text-slate-400 border border-slate-200 hover:border-orange-300';
        }
        if (label) {
          label.className = `text-xs font-bold mt-2 transition-colors ${active ? 'text-orange-600' : 'text-slate-700'}`;
        }
      });

      stagePanels.forEach((panel, idx) => {
        if (idx === index) {
          panel.classList.remove('hidden');
        } else {
          panel.classList.add('hidden');
        }
      });

      if (stageTrackFill && stageButtons.length > 1) {
        stageTrackFill.style.transform = `scaleX(${(index / (stageButtons.length - 1)).toFixed(3)})`;
      }
    };

    stageButtons.forEach((btn, idx) => {
      if (btn.dataset.boundStage) return;
      btn.dataset.boundStage = '1';
      btn.addEventListener('click', () => activateStage(idx));
    });

    document.querySelectorAll<HTMLButtonElement>('[data-next-stage]').forEach((nextBtn) => {
      if (nextBtn.dataset.boundNext) return;
      nextBtn.dataset.boundNext = '1';
      nextBtn.addEventListener('click', () => {
        const nextIdx = Number(nextBtn.dataset.nextStage ?? 0);
        activateStage(nextIdx);
      });
    });
  }

  // 2. Project Workbench Console Switcher (legacy homepage compatibility)
  const projSlots = document.querySelectorAll<HTMLElement>('[data-project-slot]');
  const projTerminals = document.querySelectorAll<HTMLElement>('[data-project-terminal]');
  const slotCounter = document.getElementById('workbench-slot-counter');

  if (projSlots.length > 0) {
    const activateProject = (targetId: string, flash = false) => {
      let foundIdx = 0;
      projSlots.forEach((slot, idx) => {
        const isMatch = slot.dataset.projectSlot === targetId;
        if (isMatch) foundIdx = idx;
        slot.className = isMatch
          ? 'p-4 rounded-2xl cursor-pointer transition-all duration-200 border bg-slate-900 text-white border-orange-400 shadow-lg translate-x-1'
          : 'p-4 rounded-2xl cursor-pointer transition-all duration-200 border bg-white/90 text-slate-700 border-slate-200/80 hover:border-orange-300';

        const activeTag = slot.querySelector<HTMLElement>('[data-active-indicator]');
        if (activeTag) activeTag.style.opacity = isMatch ? '1' : '0';
      });

      projTerminals.forEach((term) => {
        if (term.dataset.projectTerminal === targetId) {
          term.classList.remove('hidden');
        } else {
          term.classList.add('hidden');
        }
      });

      if (slotCounter) {
        slotCounter.textContent = `SLOT 0${foundIdx + 1} / 0${projSlots.length}`;
      }

      if (flash) {
        const wb = document.getElementById('project-workbench');
        if (wb) {
          wb.scrollIntoView({ behavior: 'smooth', block: 'center' });
          wb.classList.remove('target-flash');
          void wb.offsetWidth;
          wb.classList.add('target-flash');
        }
      }
    };

    projSlots.forEach((slot) => {
      if (slot.dataset.boundProj) return;
      slot.dataset.boundProj = '1';
      slot.addEventListener('click', () => {
        if (slot.dataset.projectSlot) activateProject(slot.dataset.projectSlot);
      });
    });

    const params = new URLSearchParams(window.location.search);
    const linkedProj = params.get('project');
    if (linkedProj) {
      activateProject(linkedProj, true);
    }
  }

  // 3. Lanyard Badges Touch/Click Flip Support (legacy homepage compatibility)
  document.querySelectorAll<HTMLElement>('[data-lanyard-badge]').forEach((unit) => {
    if (unit.dataset.boundFlip) return;
    unit.dataset.boundFlip = '1';
    unit.addEventListener('click', () => {
      unit.classList.toggle('is-flipped');
    });
  });

  // 4. Standalone Blog Filter Tabs & Search (Editorial /blog/ page)
  const filterBtns = document.querySelectorAll<HTMLButtonElement>('[data-blog-filter]');
  const postCards = document.querySelectorAll<HTMLElement>('[data-post-kind]');
  const searchInput = document.getElementById('editorial-blog-search') as HTMLInputElement | null;
  const emptyBox = document.getElementById('editorial-blog-empty');
  const leadBlock = document.getElementById('editorial-lead-wrap');
  const featuredGridSlot = document.getElementById('editorial-featured-grid-item');

  if (filterBtns.length > 0 && postCards.length > 0) {
    let activeMode = 'all';

    const applyFilter = () => {
      const needle = (searchInput?.value ?? '').trim().toLowerCase();
      const isFiltering = activeMode !== 'all' || Boolean(needle);
      let visibleCount = 0;

      if (leadBlock) {
        leadBlock.style.display = isFiltering ? 'none' : '';
      }
      if (featuredGridSlot) {
        featuredGridSlot.hidden = !isFiltering;
      }

      postCards.forEach((card) => {
        const insideHiddenFeaturedSlot = Boolean(
          featuredGridSlot && featuredGridSlot.hidden && featuredGridSlot.contains(card)
        );
        const kind = card.dataset.postKind ?? 'standalone';
        const hay = (card.dataset.searchText ?? card.textContent ?? '').toLowerCase();
        const matchKind = activeMode === 'all' || activeMode === kind;
        const matchQuery = !needle || hay.includes(needle);
        const show = matchKind && matchQuery;
        card.style.setProperty('--delay', '0ms');
        card.style.display = show ? '' : 'none';
        if (show && !insideHiddenFeaturedSlot) visibleCount++;
      });

      if (emptyBox) {
        emptyBox.hidden = !isFiltering || visibleCount > 0;
      }
    };

    filterBtns.forEach((btn) => {
      if (btn.dataset.boundFilter) return;
      btn.dataset.boundFilter = '1';
      btn.addEventListener('click', () => {
        activeMode = btn.dataset.blogFilter ?? 'all';
        filterBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        applyFilter();
      });
    });

    if (searchInput && !searchInput.dataset.boundSearch) {
      searchInput.dataset.boundSearch = '1';
      searchInput.addEventListener('input', applyFilter);
    }

    const resetBtn = document.getElementById('editorial-blog-reset');
    if (resetBtn && !resetBtn.dataset.boundReset) {
      resetBtn.dataset.boundReset = '1';
      resetBtn.addEventListener('click', () => {
        if (searchInput) searchInput.value = '';
        activeMode = 'all';
        filterBtns.forEach((b) => {
          const isAll = b.dataset.blogFilter === 'all';
          b.classList.toggle('is-active', isAll);
          b.setAttribute('aria-pressed', String(isAll));
        });
        applyFilter();
      });
    }
  }
}

export function bootPage() {
  const pageCode = document.body.dataset.pageTelemetry || '/ 001 // BOOT_HOME';
  scrambleTelemetry(pageCode);
  initLanguageControls();
  initThemeControls();
  initPointerEffects();
  initScrollRevealAndProgress();
  initTeleportDialog();
  initLightboxAndCodeCopy();
  initHomepageInteractiveWidgets();
  updateScrollBar();
}

// Global keyboard shortcut Cmd/Ctrl + K (registered once)
if (!(window as any).__kineticGlobalBound) {
  (window as any).__kineticGlobalBound = true;

  window.addEventListener(
    'scroll',
    () => {
      updateScrollBar();
    },
    { passive: true }
  );

  window.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      const dialog = document.getElementById('teleport-dialog') as HTMLDialogElement | null;
      if (!dialog) return;
      if (dialog.open) {
        dialog.close();
      } else {
        dialog.showModal();
        const input = document.getElementById('teleport-search') as HTMLInputElement | null;
        if (input) {
          input.value = '';
          input.dispatchEvent(new Event('input'));
          requestAnimationFrame(() => input.focus());
        }
      }
    }
  });

  // Preserve active data-lang & data-theme across Astro View Transitions swaps
  document.addEventListener('astro:before-swap', (ev: any) => {
    const currentLang = document.documentElement.dataset.lang || 'zh';
    const currentTheme = document.documentElement.dataset.theme || 'paper';
    if (ev.newDocument?.documentElement) {
      ev.newDocument.documentElement.dataset.lang = currentLang;
      ev.newDocument.documentElement.lang = currentLang === 'en' ? 'en' : 'zh-CN';
      ev.newDocument.documentElement.dataset.theme = currentTheme;
    }
  });
}

document.addEventListener('astro:page-load', () => {
  bootPage();
});
