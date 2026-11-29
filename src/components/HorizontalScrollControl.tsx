import React, { useCallback, useEffect, useRef, useState } from 'react';

export interface HorizontalScrollControlProps {
  title: string;
  subtitle?: string;
  itemCount: number;
  headerRight?: React.ReactNode;
  sectionRef?: React.RefObject<HTMLElement | null>;
  className?: string;
  children: React.ReactNode;
}

export const HorizontalScrollControl: React.FC<HorizontalScrollControlProps> = ({
  title,
  subtitle,
  itemCount,
  headerRight,
  sectionRef,
  className = '',
  children,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(itemCount > 4);
  const [pageIndex, setPageIndex] = useState(0);
  const [totalPages, setTotalPages] = useState(Math.max(1, Math.ceil(itemCount / 4)));

  const syncScrollMetrics = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;

    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(maxScroll - el.scrollLeft > 8);

    const stepWidth = Math.max(1, el.clientWidth * 0.92);
    const pages = maxScroll <= 8 ? 1 : Math.max(2, Math.round(maxScroll / stepWidth) + 1);
    setTotalPages(pages);

    if (maxScroll <= 8) {
      setPageIndex(0);
    } else {
      const ratio = el.scrollLeft / maxScroll;
      setPageIndex(Math.min(pages - 1, Math.round(ratio * (pages - 1))));
    }
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    syncScrollMetrics();
    const rafId = window.requestAnimationFrame(syncScrollMetrics);

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => syncScrollMetrics())
        : null;
    ro?.observe(el);
    window.addEventListener('resize', syncScrollMetrics);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', syncScrollMetrics);
    };
  }, [itemCount, syncScrollMetrics]);

  const slideBy = useCallback((direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;

    const firstChild = el.firstElementChild as HTMLElement | null;
    const cardStep = firstChild ? firstChild.offsetWidth + 20 : 280;
    const visibleStep = Math.max(cardStep, Math.round(el.clientWidth * 0.96));
    el.scrollBy({ left: direction * visibleStep, behavior: 'smooth' });
  }, []);

  const scrollToPage = useCallback(
    (targetPage: number) => {
      const el = trackRef.current;
      if (!el) return;
      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      const targetLeft =
        totalPages <= 1 ? 0 : (targetPage / (totalPages - 1)) * maxScroll;
      el.scrollTo({ left: targetLeft, behavior: 'smooth' });
    },
    [totalPages]
  );

  const showNavArrows = canScrollLeft || canScrollRight || itemCount > 4;

  return (
    <section
      ref={sectionRef as React.RefObject<HTMLElement>}
      className={`space-y-4 ${className}`.trim()}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-xl font-extrabold font-headline">{title}</h2>
            <span className="text-[11px] font-mono tabular-nums text-outline">
              {itemCount} {itemCount === 1 ? 'title' : 'titles'}
            </span>
          </div>
          {subtitle && (
            <p className="text-xs text-on-surface-variant">{subtitle}</p>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          {showNavArrows && (
            <div
              className="flex items-center gap-1.5"
              role="group"
              aria-label={`${title} horizontal scroll controls`}
            >
              {totalPages > 1 && (
                <div
                  className="hidden sm:flex items-center gap-1 mr-1"
                  aria-label={`${title} pages`}
                >
                  {Array.from({ length: totalPages }).map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => scrollToPage(idx)}
                      aria-label={`Slide ${title} to page ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === pageIndex
                          ? 'w-5 bg-primary'
                          : 'w-1.5 bg-outline-variant hover:bg-outline'
                      }`}
                    />
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => slideBy(-1)}
                disabled={!canScrollLeft}
                aria-label={`Scroll ${title} left`}
                className="w-8 h-8 rounded-lg bg-surface-container border border-outline-variant/30 flex items-center justify-center text-on-surface hover:border-primary/60 hover:text-primary disabled:opacity-35 disabled:pointer-events-none transition-colors"
              >
                <span className="material-symbols-outlined text-lg">chevron_left</span>
              </button>
              <button
                type="button"
                onClick={() => slideBy(1)}
                disabled={!canScrollRight}
                aria-label={`Scroll ${title} right`}
                className="w-8 h-8 rounded-lg bg-surface-container border border-outline-variant/30 flex items-center justify-center text-on-surface hover:border-primary/60 hover:text-primary disabled:opacity-35 disabled:pointer-events-none transition-colors"
              >
                <span className="material-symbols-outlined text-lg">chevron_right</span>
              </button>
            </div>
          )}

          {headerRight}
        </div>
      </div>

      <div
        className="relative group/rail"
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' && canScrollLeft) {
            e.preventDefault();
            slideBy(-1);
          } else if (e.key === 'ArrowRight' && canScrollRight) {
            e.preventDefault();
            slideBy(1);
          }
        }}
      >
        {canScrollLeft && (
          <>
            <div className="pointer-events-none hidden sm:block absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-surface via-surface/65 to-transparent z-10" />
            <button
              type="button"
              onClick={() => slideBy(-1)}
              aria-label={`Previous ${title} videos`}
              className="hidden sm:flex absolute left-2 top-[34%] -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-surface-container-high/95 border border-outline-variant/50 text-on-surface shadow-xl backdrop-blur-md items-center justify-center hover:bg-primary hover:text-on-primary hover:border-primary transition-all"
            >
              <span className="material-symbols-outlined text-2xl">chevron_left</span>
            </button>
          </>
        )}

        {canScrollRight && (
          <>
            <div className="pointer-events-none hidden sm:block absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-surface via-surface/65 to-transparent z-10" />
            <button
              type="button"
              onClick={() => slideBy(1)}
              aria-label={`Next ${title} videos`}
              className="hidden sm:flex absolute right-2 top-[34%] -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-surface-container-high/95 border border-outline-variant/50 text-on-surface shadow-xl backdrop-blur-md items-center justify-center hover:bg-primary hover:text-on-primary hover:border-primary transition-all"
            >
              <span className="material-symbols-outlined text-2xl">chevron_right</span>
            </button>
          </>
        )}

        <div
          ref={trackRef}
          onScroll={syncScrollMetrics}
          className="flex gap-5 overflow-x-auto scroll-smooth snap-x snap-mandatory no-scrollbar pb-1"
        >
          {children}
        </div>
      </div>
    </section>
  );
};
