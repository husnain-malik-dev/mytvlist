"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ShowDetailCard from "./ShowDetailCard";
import { Cast, Movie } from "@/typings";

interface ShowDetailSliderProps {
  title: string;
  movies: (Movie | Cast)[];
}

/** Native, snap-scrolling rail: trackpad/touch scrolling feels like the OS. */
const ShowDetailSlider = ({ title, movies }: ShowDetailSliderProps) => {
  const railRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const update = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;
    setCanPrev(rail.scrollLeft > 4);
    setCanNext(rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 4);
  }, []);

  useEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [update, movies]);

  const scrollBy = (direction: 1 | -1) => {
    const rail = railRef.current;
    if (!rail) return;
    rail.scrollBy({ left: direction * rail.clientWidth * 0.85, behavior: "smooth" });
  };

  if (!movies?.length) return null;

  return (
    <section className="mt-14">
      <header className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">{title}</h2>
        <div className="hidden items-center md:flex">
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            disabled={!canPrev}
            aria-label={`Scroll ${title} back`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent"
          >
            <ChevronLeft className="h-[18px] w-[18px]" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            disabled={!canNext}
            aria-label={`Scroll ${title} forward`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent"
          >
            <ChevronRight className="h-[18px] w-[18px]" />
          </button>
        </div>
      </header>
      <div
        ref={railRef}
        onScroll={update}
        className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-1 pb-2 scrollbar-hide sm:gap-4"
        style={
          canNext
            ? {
                WebkitMaskImage: "linear-gradient(90deg, #000 calc(100% - 64px), transparent)",
                maskImage: "linear-gradient(90deg, #000 calc(100% - 64px), transparent)",
              }
            : undefined
        }
      >
        {movies.map((item, index) => (
          <ShowDetailCard key={`${item.id}-${index}`} item={item} />
        ))}
      </div>
    </section>
  );
};

export default ShowDetailSlider;
