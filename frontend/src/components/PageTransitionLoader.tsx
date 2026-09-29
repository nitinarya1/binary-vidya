'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import BinaryLoadingCircle from './BinaryLoadingCircle';

function NavigationWatcher() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isNavigating, setIsNavigating] = useState(false);

  // Turn off loading once navigation completes
  useEffect(() => {
    setIsNavigating(false);
  }, [pathname, searchParams]);

  // Listen for clicks on links that navigate away
  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;

    const handleClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement).closest('a');
      if (!target || !target.href) return;

      // Ignore external links, downloads, hash links on the same page, or new tab clicks
      if (
        target.target === '_blank' ||
        target.hasAttribute('download') ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }

      try {
        const url = new URL(target.href, window.location.href);
        const isInternal = url.origin === window.location.origin;
        const isCurrentPage =
          url.pathname === window.location.pathname &&
          url.search === window.location.search;

        if (isInternal && !isCurrentPage && !url.hash.startsWith('#')) {
          // If the page takes more than 100ms to switch, show the binary circle
          timer = setTimeout(() => {
            setIsNavigating(true);
          }, 100);
        }
      } catch {
        // invalid URL
      }
    };

    window.addEventListener('click', handleClick, { capture: true });
    window.addEventListener('popstate', () => setIsNavigating(false));

    return () => {
      window.removeEventListener('click', handleClick, { capture: true });
      if (timer) clearTimeout(timer);
    };
  }, []);

  if (!isNavigating) return null;

  return <BinaryLoadingCircle fullscreen={true} />;
}

export default function PageTransitionLoader() {
  return (
    <Suspense fallback={null}>
      <NavigationWatcher />
    </Suspense>
  );
}
