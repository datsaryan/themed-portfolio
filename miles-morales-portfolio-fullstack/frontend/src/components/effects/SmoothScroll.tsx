import { useEffect } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

/**
 * Inertial smooth scrolling (Lenis). It drives the real window scroll, so
 * everything that reads scroll position (framer-motion's useScroll, the sticky
 * mission stack, ScrollWebFall, the hero parallax) keeps working unchanged.
 *
 * - Disabled for visitors with prefers-reduced-motion.
 * - Touch devices keep native momentum scrolling (Lenis only smooths wheel/trackpad).
 * - Scrollable panels (project dossier, web overlay) opt out with data-lenis-prevent.
 */

let lenis: Lenis | null = null;

/** Smooth-scroll to a selector, element, or pixel offset. Falls back to native smooth scroll. */
export function scrollToTarget(target: string | HTMLElement | number): void {
  if (lenis) {
    lenis.scrollTo(target, { duration: 1.4 });
    return;
  }
  if (typeof target === 'number') {
    window.scrollTo({ top: target, behavior: 'smooth' });
    return;
  }
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  el?.scrollIntoView({ behavior: 'smooth' });
}

export function SmoothScroll(): null {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const instance = new Lenis({
      lerp: 0.1, // lower = floatier, higher = snappier
      smoothWheel: true,
    });
    lenis = instance;

    let rafId = requestAnimationFrame(function raf(time) {
      instance.raf(time);
      rafId = requestAnimationFrame(raf);
    });

    return () => {
      cancelAnimationFrame(rafId);
      instance.destroy();
      if (lenis === instance) lenis = null;
    };
  }, []);

  return null;
}
