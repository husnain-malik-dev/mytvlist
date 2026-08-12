"use client";

import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import { ArrowLeft, ArrowRight, Play, Star } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { Movie } from "@/typings";
import getImagePath from "@/lib/getImagePath";
import { getTitlePath } from "@/lib/routes";

Autoplay.globalOptions = { delay: 8000 };

function CarouselBanner({ movies }: { movies: Movie[] }) {
  const [emblaRef, emblaApi] = useEmblaCarousel(
    { loop: true, duration: 28 },
    [Autoplay()],
  );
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

  if (!movies?.length) {
    return (
      <section className="flex min-h-[420px] items-end bg-gradient-to-br from-slate-950 to-background px-4 pb-12 pt-[72px] sm:px-6 lg:px-10">
        <div className="mx-auto w-full max-w-[1440px]">
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-primary">
            My TV List
          </p>
          <h1 className="mt-3 max-w-xl font-display text-4xl font-extrabold tracking-tight sm:text-6xl">
            Find your next favorite story.
          </h1>
        </div>
      </section>
    );
  }

  return (
    <section className="relative overflow-hidden bg-background pt-[72px]">
      <div className="embla" ref={emblaRef}>
        <div className="embla__container flex">
          {movies.map((movie, index) => {
            const title = movie.title || movie.name || "Untitled";
            const year = movie.release_date?.slice(0, 4) || movie.first_air_date?.slice(0, 4);

            return (
              <article
                key={movie.id}
                className="relative min-w-0 flex-[0_0_100%] overflow-hidden"
              >
                <div className="relative min-h-[530px] w-full sm:min-h-[590px] lg:min-h-[650px]">
                  <Image
                    src={getImagePath(movie.backdrop_path, false, "w1280")}
                    alt={`${title} backdrop`}
                    fill
                    priority={index === 0}
                    className="object-cover object-center"
                    sizes="100vw"
                  />
                  <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(7,9,18,0.96)_0%,rgba(7,9,18,0.78)_30%,rgba(7,9,18,0.18)_70%,rgba(7,9,18,0.16)_100%)]" />
                  <div className="absolute inset-0 bg-[linear-gradient(0deg,hsl(var(--background))_0%,transparent_32%,rgba(7,9,18,0.08)_100%)]" />

                  <div className="relative mx-auto flex min-h-[530px] max-w-[1440px] items-end px-4 pb-24 sm:min-h-[590px] sm:px-6 sm:pb-28 lg:min-h-[650px] lg:px-10 lg:pb-32">
                    <div className="max-w-2xl">
                      <p className="mb-4 flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.28em] text-primary">
                        <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                        Featured this week
                      </p>
                      <h1 className="font-display text-4xl font-extrabold leading-[0.98] tracking-[-0.04em] text-white sm:text-6xl lg:text-7xl">
                        {title}
                      </h1>

                      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-semibold text-white/75">
                        {year && <span>{year}</span>}
                        <span className="h-1 w-1 rounded-full bg-white/40" />
                        <span className="flex items-center gap-1.5 text-primary">
                          <Star className="h-3.5 w-3.5 fill-current" />
                          {movie.vote_average ? movie.vote_average.toFixed(1) : "New"}
                        </span>
                        <span className="rounded border border-white/20 px-1.5 py-0.5 text-[10px] uppercase tracking-widest text-white/70">
                          Movie
                        </span>
                      </div>

                      <p className="mt-5 line-clamp-3 max-w-xl text-sm leading-6 text-white/70 sm:text-base">
                        {movie.overview || "Discover the story everyone is talking about."}
                      </p>

                      <div className="mt-7 flex flex-wrap items-center gap-3">
                        <Link
                          href={getTitlePath("movie", movie.title || movie.name, movie.id)}
                          className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-extrabold text-primary-foreground shadow-lg shadow-primary/20 transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                        >
                          <Play className="h-4 w-4 fill-current" />
                          View details
                        </Link>
                        <span className="text-xs font-semibold text-white/45">
                          Curated for your watchlist
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-8 z-10">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-10">
        <div className="pointer-events-auto flex items-center gap-2" aria-label="Hero slides">
          {movies.map((movie, index) => (
            <button
              key={movie.id}
              type="button"
              aria-label={`Show slide ${index + 1}: ${movie.title || movie.name}`}
              aria-current={selectedIndex === index}
              onClick={() => emblaApi?.scrollTo(index)}
              className={`h-1.5 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                selectedIndex === index ? "w-8 bg-primary" : "w-2 bg-white/35"
              }`}
            />
          ))}
        </div>

        <div className="pointer-events-auto hidden items-center gap-2 sm:flex">
          <button
            type="button"
            onClick={scrollPrev}
            aria-label="Previous featured title"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/20 text-white backdrop-blur transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={scrollNext}
            aria-label="Next featured title"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/20 text-white backdrop-blur transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
        </div>
      </div>
    </section>
  );
}

export default CarouselBanner;
