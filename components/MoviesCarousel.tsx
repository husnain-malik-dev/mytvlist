"use client";

import { useCallback } from "react";
import { ArrowLeft, ArrowRight, Film, Tv } from "lucide-react";
import { Movie } from "@/typings";
import MovieCard from "./MovieCard";
import { Switch } from "@/components/ui/switch";
import useEmblaCarousel from "embla-carousel-react";
import Link from "next/link";
import clsx from "clsx";
import { getTitlePath } from "@/lib/routes";

interface MoviesCarouselProps {
  title?: string;
  movies: Movie[];
  isVertical?: boolean;
  onToggle?: () => void;
  isMovie?: boolean;
  showToggle?: boolean;
  className?: string;
}

function MoviesCarousel({
  title,
  movies,
  onToggle,
  isMovie,
  showToggle = true,
  className,
}: MoviesCarouselProps) {
  const [emblaRef, embla] = useEmblaCarousel({
    loop: false,
    align: "start",
    dragFree: true,
    containScroll: "trimSnaps",
  });

  const scrollPrev = useCallback(() => embla?.scrollPrev(), [embla]);
  const scrollNext = useCallback(() => embla?.scrollNext(), [embla]);

  if (!movies?.length) return null;

  return (
    <section className={clsx("mt-12 md:mt-16", className)}>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3 sm:flex-nowrap sm:gap-4">
        <div className="min-w-0">
          <p className="mb-1 text-[10px] font-extrabold uppercase tracking-[0.28em] text-primary">
            Discover
          </p>
          {title && (
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              {title}
            </h2>
          )}
        </div>

        {showToggle && onToggle && (
          <div className="flex max-w-full shrink-0 items-center gap-2 rounded-full border border-border/70 bg-secondary/55 p-1">
            <span className="hidden pl-2 text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground sm:inline">
              Explore
            </span>
            <div className="flex shrink-0 items-center gap-1">
              <Film aria-hidden="true" className={clsx("h-3.5 w-3.5 shrink-0", isMovie ? "text-primary" : "text-muted-foreground")} />
              <Switch
                checked={!isMovie}
                onCheckedChange={onToggle}
                aria-label="Toggle between movies and TV shows"
                className="h-6 w-11 shrink-0 data-[state=checked]:bg-primary data-[state=unchecked]:bg-border"
              />
              <Tv aria-hidden="true" className={clsx("h-3.5 w-3.5 shrink-0", !isMovie ? "text-primary" : "text-muted-foreground")} />
            </div>
          </div>
        )}
      </header>

      <div className="relative">
        <button
          type="button"
          onClick={scrollPrev}
          aria-label={`Previous ${title || "titles"}`}
          className="absolute -left-3 top-[42%] z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border/70 bg-background/90 text-foreground shadow-lg backdrop-blur transition hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:flex"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>

        <div className="embla overflow-hidden" ref={emblaRef}>
          <div className="embla__container flex gap-3 sm:gap-4">
            {movies.map((movie) => (
              <div
                key={movie.id}
                className="embla__slide flex-[0_0_42%] sm:flex-[0_0_25%] md:flex-[0_0_20%] lg:flex-[0_0_17%] xl:flex-[0_0_14.5%]"
              >
                <Link
                  href={getTitlePath(
                    movie.name ? "tv" : "movie",
                    movie.name ?? movie.title,
                    movie.id,
                  )}
                  className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  <MovieCard movie={movie} />
                </Link>
              </div>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={scrollNext}
          aria-label={`Next ${title || "titles"}`}
          className="absolute -right-3 top-[42%] z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border/70 bg-background/90 text-foreground shadow-lg backdrop-blur transition hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:flex"
        >
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}

export default MoviesCarousel;
