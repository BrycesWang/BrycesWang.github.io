/**
 * Reversible Critically-Damped Golden Dolly between Act 00 (Opening) and Act 01 (Atelier).
 * Shares a single physical scroll coordinate with wheel, touch, keyboard, history and room camera.
 */

import { CHAPTER_IDS, type ChapterId } from '../../data/site';
import { onReducedMotionChange, prefersReducedMotion } from './runtime';

export interface DollyState {
  goal: 0 | 1;
  start: number;
  t: number;
  duration: number;
  raf: number;
}

export interface TravelContext {
  indexOfAct(val: ChapterId | string | number): number;
  measureIfDirty(): void;
  getSpan(): number;
  getWasSolo(): boolean;
  getActiveAct(): number;
  isModalCovering(): boolean;
  isToolsMenuOpen(): boolean;
  queueSync(): void;
}

export interface TravelController {
  runGoldenDolly(targetId: ChapterId | string | number): boolean;
  cancelDolly(): void;
  getDolly(): DollyState | null;
}

const clamp = (x: number, lo = 0, hi = 1): number => Math.max(lo, Math.min(hi, x));

export function createGoldenDollyController(ctx: TravelContext): TravelController {
  let dolly: DollyState | null = null;

  function cancelDolly(): void {
    if (dolly) cancelAnimationFrame(dolly.raf);
    dolly = null;
    window.studioProgress = null;
    ctx.queueSync();
  }

  function runGoldenDolly(targetId: ChapterId | string | number): boolean {
    const goal = ctx.indexOfAct(targetId);
    if (goal !== 0 && goal !== 1) return false;
    ctx.measureIfDirty();
    const span = ctx.getSpan();
    if (
      ctx.getWasSolo() ||
      document.body.classList.contains('standalone-mode') ||
      ctx.isModalCovering() ||
      window.scrollY > span + 2
    ) {
      return false;
    }
    if (dolly?.goal === goal) return true;

    cancelDolly();
    const start = clamp(window.scrollY / span);
    if (Math.abs(start - goal) < 0.001) return false;

    if (goal === 1) {
      window.__ATELIER__?.setChapterActive(true);
    } else {
      window.ensureHeroLoop?.();
    }

    const reduced = prefersReducedMotion();
    const state: DollyState = {
      goal,
      start,
      t: performance.now(),
      duration: reduced ? 0 : Math.max(160, 730 * Math.pow(Math.abs(goal - start), 0.68)),
      raf: 0,
    };
    dolly = state;

    const move = (ms: number) => {
      if (state !== dolly) return;
      if (document.hidden || ctx.isModalCovering()) {
        cancelDolly();
        return;
      }
      const isReduced = prefersReducedMotion();
      const t = state.duration && !isReduced ? clamp((ms - state.t) / state.duration) : 1;
      const v = t * t * (3 - 2 * t);
      const p = start + (goal - start) * v;
      ctx.measureIfDirty();
      window.scrollTo({ top: Math.round(ctx.getSpan() * p), behavior: 'instant' });
      if (t === 1) {
        dolly = null;
        window.studioProgress = null;
      }
      window.syncStudioScroll?.();
      ctx.queueSync();
      if (t < 1) {
        state.raf = requestAnimationFrame(move);
      } else if (goal === 0) {
        window.__ATELIER__?.setChapterActive(false);
      }
    };

    if (state.duration) state.raf = requestAnimationFrame(move);
    else move(state.t);
    return true;
  }

  window.enterAtelier = runGoldenDolly;

  window.addEventListener(
    'wheel',
    (ev) => {
      if (
        ev.defaultPrevented ||
        !ev.cancelable ||
        ev.ctrlKey ||
        ev.metaKey ||
        ctx.isModalCovering() ||
        document.body.classList.contains('standalone-mode') ||
        ctx.isToolsMenuOpen()
      ) {
        return;
      }
      if (Math.abs(ev.deltaX) > Math.abs(ev.deltaY) || Math.abs(ev.deltaY) < 0.5) return;
      ctx.measureIfDirty();
      const span = ctx.getSpan();
      if (window.scrollY > span + 1 && !dolly) return;
      const goal: 0 | 1 = ev.deltaY > 0 ? 1 : 0;
      if (!dolly && ((goal === 1 && window.scrollY >= span - 1) || (goal === 0 && window.scrollY <= 0))) {
        return;
      }
      if (runGoldenDolly(goal === 1 ? 'sec-home' : 'top')) {
        ev.preventDefault();
      }
    },
    { passive: false }
  );

  let touching = false;
  let touchY = 0;

  window.addEventListener(
    'touchstart',
    (ev) => {
      touching = false;
      ctx.measureIfDirty();
      if (
        ev.touches.length !== 1 ||
        ctx.isModalCovering() ||
        ctx.getWasSolo() ||
        window.scrollY > ctx.getSpan() + 1
      ) {
        return;
      }
      cancelDolly();
      touching = true;
      touchY = ev.touches[0].clientY;
    },
    { passive: true }
  );

  window.addEventListener(
    'touchend',
    (ev) => {
      if (!touching || ev.touches.length || !ev.changedTouches[0]) return;
      touching = false;
      const d = touchY - ev.changedTouches[0].clientY;
      const span = ctx.getSpan();
      if (Math.abs(d) > 28 && window.scrollY > 1 && window.scrollY < span - 1) {
        runGoldenDolly(d > 0 ? 'sec-home' : 'top');
      }
    },
    { passive: true }
  );

  window.addEventListener(
    'touchcancel',
    () => {
      touching = false;
    },
    { passive: true }
  );

  window.addEventListener('keydown', (ev) => {
    if (ev.defaultPrevented || ev.ctrlKey || ev.altKey || ev.metaKey || ctx.isModalCovering() || ctx.getWasSolo()) {
      return;
    }
    if (ev.key === 'Escape' && dolly) {
      cancelDolly();
      return;
    }
    const target = ev.target as HTMLElement | null;
    if (target?.closest?.('textarea,input,select,[contenteditable=true],[role=slider]')) return;
    if (ev.key === ' ' && target?.closest?.('button,a')) return;
    if (ev.key === 'Home' || ev.key === 'End') {
      cancelDolly();
      return;
    }
    ctx.measureIfDirty();
    if (window.scrollY > ctx.getSpan() + 1) return;

    const next = ['PageDown', 'ArrowDown', ' '].includes(ev.key) && !ev.shiftKey;
    const prev = ['PageUp', 'ArrowUp'].includes(ev.key) || (ev.shiftKey && ev.key === ' ');
    if ((next || prev) && runGoldenDolly(next ? 'sec-home' : 'top')) {
      ev.preventDefault();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelDolly();
      window.__ATELIER__?.pauseAudioOnLeave?.();
    } else if (ctx.getActiveAct() === 1) {
      window.__ATELIER__?.restoreAudioOnEnter?.();
    }
  });

  onReducedMotionChange((reduced) => {
    if (reduced && dolly) {
      const to = dolly.goal;
      cancelDolly();
      runGoldenDolly(CHAPTER_IDS[to]);
    }
    window.ensureHeroLoop?.();
  });

  return {
    runGoldenDolly,
    cancelDolly,
    getDolly: () => dolly,
  };
}
