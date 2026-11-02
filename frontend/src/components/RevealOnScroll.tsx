'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Fades sections up as they scroll into view, and cascades the children of
 * any element marked data-reveal-stagger. Only content that starts BELOW the
 * fold is animated, so nothing visible on load ever flickers or hides, and
 * pages stay fully readable without JavaScript (and for search engines).
 */
export default function RevealOnScroll() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const fold = window.innerHeight;
    const targets = new Set<HTMLElement>();
    document.querySelectorAll<HTMLElement>('section, [data-reveal]').forEach((el) => {
      // Skip sections nested inside another animated section
      if (el.parentElement?.closest('section, [data-reveal]')) return;
      if (el.getBoundingClientRect().top > fold) targets.add(el);
    });
    document.querySelectorAll<HTMLElement>('[data-reveal-stagger]').forEach((grid) => {
      if (grid.getBoundingClientRect().top <= fold) return;
      Array.from(grid.children).forEach((child, i) => {
        const el = child as HTMLElement;
        el.style.transitionDelay = `${Math.min(i, 8) * 70}ms`;
        targets.add(el);
      });
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target as HTMLElement;
          el.classList.add('reveal-in');
          observer.unobserve(el);
          // Once shown, drop the reveal classes and delay so the element's own
          // (faster) hover transitions apply again
          window.setTimeout(() => {
            el.classList.remove('reveal', 'reveal-in');
            el.style.removeProperty('transition-delay');
          }, 1400);
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );

    targets.forEach((el) => {
      el.classList.add('reveal');
      observer.observe(el);
    });

    return () => observer.disconnect();
  }, [pathname]);

  return null;
}
