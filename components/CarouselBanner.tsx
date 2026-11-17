"use client";

import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import Link from "next/link";
import type { HeroSlide } from "@/lib/home-feed";
import { tmdbBackdropSrcSet, tmdbUrlForSize } from "@/lib/tmdb-image-loader";
import { getTitlePath } from "@/lib/routes";
import { cn } from "@/lib/utils";

const SLIDE_MS = 8000;
/** Hero: this week's top trending movies and series. */
function CarouselBanner({ slides }: { slides: HeroSlide[] }) {
  const movies = slides ?? [];
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true, duration: 38 }, [
    Autoplay({ delay: SLIDE_MS, stopOnInteraction: false, stopOnMouseEnter: true }),
  ]);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => setSelectedIndex(emblaApi.selectedScrollSnap());
    onSelect();
    emblaApi.on("select", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi]);

  if (!movies.length) {
    return (
      <section className="px-4 pb-10 pt-32 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1320px]">
          <h1 className="max-w-xl text-4xl font-semibold tracking-tight sm:text-6xl">
            Keep track of everything you watch.
          </h1>
        </div>
      </section>
    );
  }

  return (
    <section className="group/hero relative overflow-hidden" aria-roledescription="carousel" aria-label="Featured titles">
      <div className="embla" ref={emblaRef}>
        <div className="embla__container">
          {movies.map((movie, index) => {
            const title = movie.title;
            const isActive = selectedIndex === index;
            const facts = [movie.year, ...movie.genres, movie.lengthLabel].filter(Boolean) as string[];

            return (
              <article
                key={movie.id}
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${movies.length}: ${title}`}
                className="relative min-w-0 flex-[0_0_100%]"
              >
                <div className="relative h-[min(82vh,760px)] min-h-[540px] w-full">
                  {/* Plain <img> with an explicit srcset: TMDB serves the size each
                      screen needs (up to the original). See tmdbBackdropSrcSet. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={tmdbUrlForSize(movie.backdropPath, "w1280")}
                    srcSet={tmdbBackdropSrcSet(movie.backdropPath)}
                    sizes="100vw"
                    alt=""
                    loading={index === 0 ? "eager" : "lazy"}
                    fetchPriority={index === 0 ? "high" : "auto"}
                    decoding="async"
                    className={cn(
                      "absolute inset-0 h-full w-full object-cover object-[center_25%] motion-safe:transition-transform motion-safe:[transition-duration:9000ms] motion-safe:ease-out",
                      isActive ? "motion-safe:scale-[1.02]" : "scale-100",
                    )}
                  />
                  {/* Two quiet fades: legibility on the left, and into the page at the bottom. */}
                  <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(10,10,11,0.88)_0%,rgba(10,10,11,0.55)_38%,rgba(10,10,11,0)_72%)]" />
                  <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-background to-transparent" />

                  <div className="relative mx-auto flex h-full max-w-[1320px] items-end px-4 pb-24 sm:px-6 sm:pb-28 lg:px-8">
                    <div
                      className={cn(
                        "max-w-xl transition-[opacity,transform] duration-700 ease-out",
                        isActive ? "translate-y-0 opacity-100 delay-150" : "translate-y-3 opacity-0",
                      )}
                    >
                      <p className="flex items-center gap-2 text-[13px] text-white/60">
                        <span className="h-1.5 w-1.5 rounded-full bg-signal" aria-hidden="true" />
                        #{movie.rank} Trending this week
                      </p>
                      <h2 className="mt-3 text-4xl font-semibold leading-[1.02] tracking-[-0.03em] text-white sm:text-6xl">
                        {title}
                      </h2>
                      <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-white/70">
                        <span className="sr-only">{movie.mediaType === "movie" ? "Movie" : "Series"}: </span>
                        {facts.map((fact, factIndex) => (
                          <span key={fact} className="inline-flex items-center gap-2">
                            {factIndex > 0 && <span aria-hidden="true" className="text-white/35">·</span>}
                            <span className={factIndex === 0 ? "font-mono" : undefined}>{fact}</span>
                          </span>
                        ))}
                        {movie.voteAverage !== null && (
                          <span className="inline-flex items-center gap-2">
                            {facts.length > 0 && <span aria-hidden="true" className="text-white/35">·</span>}
                            <span className="inline-flex items-center gap-1 font-mono text-rating">
                              <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                              {movie.voteAverage.toFixed(1)}
                            </span>
                          </span>
                        )}
                      </p>
                      {movie.overview && (
                        <p className="mt-4 line-clamp-3 max-w-lg text-[15px] leading-relaxed text-white/70">
                          {movie.overview}
                        </p>
                      )}
                      <div className="mt-7">
                        <Link
                          href={getTitlePath(movie.mediaType, title, movie.id)}
                          tabIndex={isActive ? 0 : -1}
                          className="inline-flex h-11 items-center rounded-full bg-white px-6 text-sm font-medium text-black transition-[background-color,transform] duration-200 hover:bg-white/85 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
                        >
                          View details
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-10 z-10">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="pointer-events-auto flex items-center gap-1.5">
            {movies.map((movie, index) => (
              <button
                key={movie.id}
                type="button"
                aria-label={`Show ${movie.title}`}
                aria-current={selectedIndex === index}
                onClick={() => emblaApi?.scrollTo(index)}
                className="group/dot relative h-6 w-9 focus-visible:outline-none"
              >
                <span className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 overflow-hidden rounded-full bg-white/20 transition-colors group-hover/dot:bg-white/35">
                  {selectedIndex === index && (
                    <span
                      key={`${movie.id}-${selectedIndex}`}
                      className="absolute inset-0 origin-left rounded-full bg-white group-hover/hero:[animation-play-state:paused]"
                      style={{ animation: `progress ${SLIDE_MS}ms linear both` }}
                    />
                  )}
                </span>
              </button>
            ))}
          </div>

          <div className="pointer-events-auto hidden items-center gap-1 sm:flex">
            <button
              type="button"
              onClick={scrollPrev}
              aria-label="Previous"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={scrollNext}
              aria-label="Next"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default CarouselBanner;
