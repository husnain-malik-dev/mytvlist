"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Horizontal tab row that hints when more tabs are off-screen: a soft fade plus
 * a small arrow on whichever side has hidden tabs. Tapping the arrow scrolls.
 */
export default function StatusTabsScroller({ children }: { children: ReactNode }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const update = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 2);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    // Keep the active tab in view (e.g. after picking "Dropped" on a phone)
    // by scrolling only this row, never the page.
    const active = el.querySelector<HTMLElement>('[aria-current="true"]');
    if (active && active.offsetLeft + active.offsetWidth > el.clientWidth) {
      el.scrollLeft = active.offsetLeft - 24;
      update();
    }
    return () => observer.disconnect();
  }, [update]);

  const scroll = (direction: 1 | -1) => {
    scrollRef.current?.scrollBy({ left: direction * 160, behavior: "smooth" });
  };

  return (
    <nav aria-label="Filter by status" className="relative border-b border-border">
      <div ref={scrollRef} onScroll={update} className="overflow-x-auto scrollbar-hide">
        <div className="flex min-w-max gap-5 sm:gap-6">{children}</div>
      </div>

      <div
        className={cn(
          "pointer-events-none absolute inset-y-0 left-0 flex items-center bg-gradient-to-r from-background via-background/90 to-transparent pr-6 transition-opacity duration-200",
          canLeft ? "opacity-100" : "opacity-0",
        )}
      >
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          onClick={() => scroll(-1)}
          className={cn("flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-foreground", canLeft && "pointer-events-auto")}
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>

      <div
        className={cn(
          "pointer-events-none absolute inset-y-0 right-0 flex items-center bg-gradient-to-l from-background via-background/90 to-transparent pl-6 transition-opacity duration-200",
          canRight ? "opacity-100" : "opacity-0",
        )}
      >
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          onClick={() => scroll(1)}
          className={cn("flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-foreground", canRight && "pointer-events-auto")}
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </nav>
  );
}
