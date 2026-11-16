"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import useEmblaCarousel from "embla-carousel-react";
import Link from "next/link";
import clsx from "clsx";
import { Movie } from "@/typings";
import MovieCard from "./MovieCard";
import { getTitlePath } from "@/lib/routes";

interface MoviesCarouselProps {
  title?: string;
  movies: Movie[];
  onToggle?: () => void;
  isMovie?: boolean;
  showToggle?: boolean;
  className?: string;
}

function MoviesCarousel({
  title,
  movies,
  onToggle,
  isMovie = true,
  showToggle = true,
  className,
}: MoviesCarouselProps) {
  const [emblaRef, embla] = useEmblaCarousel({
    align: "start",
    dragFree: true,
    containScroll: "trimSnaps",
    duration: 30,
  });
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);

  const scrollPrev = useCallback(() => embla?.scrollPrev(), [embla]);
  const scrollNext = useCallback(() => embla?.scrollNext(), [embla]);

  useEffect(() => {
    if (!embla) return;
    const update = () => {
      setCanPrev(embla.canScrollPrev());
      setCanNext(embla.canScrollNext());
    };
    update();
    embla.on("select", update).on("reInit", update).on("scroll", update);
    return () => {
      embla.off("select", update).off("reInit", update).off("scroll", update);
    };
  }, [embla]);

  // Jump back to the start when the rail switches between movies and series.
  useEffect(() => {
    embla?.scrollTo(0, true);
  }, [embla, isMovie]);

  if (!movies?.length) return null;

  return (
    <section className={clsx("mt-14 md:mt-16", className)}>
      <header className="mb-4 flex items-center justify-between gap-4">
        {title && <h2 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">{title}</h2>}

        <div className="flex items-center gap-3">
          {showToggle && onToggle && (
            <div role="tablist" aria-label="Show movies or series" className="flex rounded-full bg-secondary p-0.5 text-[13px]">
              {[
                { label: "Movies", active: isMovie },
                { label: "Series", active: !isMovie },
              ].map((option) => (
                <button
                  key={option.label}
                  type="button"
                  role="tab"
                  aria-selected={option.active}
                  onClick={() => !option.active && onToggle()}
                  className={clsx(
                    "rounded-full px-3 py-1 transition-[background-color,color] duration-200",
                    option.active ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}

          <div className="hidden items-center md:flex">
            <button
              type="button"
              onClick={scrollPrev}
              disabled={!canPrev}
              aria-label={`Scroll ${title || "titles"} back`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <ChevronLeft className="h-[18px] w-[18px]" />
            </button>
            <button
              type="button"
              onClick={scrollNext}
              disabled={!canNext}
              aria-label={`Scroll ${title || "titles"} forward`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <ChevronRight className="h-[18px] w-[18px]" />
            </button>
          </div>
        </div>
      </header>

      <div
        className="embla -mx-1 px-1"
        ref={emblaRef}
        style={
          canNext
            ? {
                WebkitMaskImage: "linear-gradient(90deg, #000 calc(100% - 64px), transparent)",
                maskImage: "linear-gradient(90deg, #000 calc(100% - 64px), transparent)",
              }
            : undefined
        }
      >
        <div className="embla__container gap-3 sm:gap-4">
          {movies.map((movie) => (
            <div
              key={movie.id}
              className="embla__slide flex-[0_0_40%] sm:flex-[0_0_24%] md:flex-[0_0_19%] lg:flex-[0_0_15.5%] xl:flex-[0_0_13.6%]"
            >
              <Link
                href={getTitlePath(movie.name ? "tv" : "movie", movie.name ?? movie.title, movie.id)}
                className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <MovieCard movie={movie} />
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default MoviesCarousel;
