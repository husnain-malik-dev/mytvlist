import type { Metadata } from "next";
import CarouselBanner from "@/components/CarouselBanner";
import MoviesCarouselClient from "@/components/MoviesCarouselClient";
import {
  getComingSoonMovies,
  getComingSoonTv,
  getHeroSlides,
  getNoteworthyTv,
  labelNewMovies,
  type HeroSlide,
} from "@/lib/home-feed";
import {
  getHighestRated,
  getNewMovies,
  getTrendingAll,
  getTrendingMovies,
  getTrendingTv,
  getUpcomingMovies,
} from "@/lib/getMovies";
import type { Movie } from "@/typings";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const settled = <T,>(result: PromiseSettledResult<T>, fallback: T) =>
  result.status === "fulfilled" ? result.value : fallback;

export default async function HomePage() {
  // Everything in parallel; any one feed failing just leaves its row empty.
  const [trendingAll, trendingMovies, trendingTv, highestRatedMovies, highestRatedTv, newMovies, upcomingMovies] = (
    await Promise.allSettled([
      getTrendingAll(),
      getTrendingMovies(),
      getTrendingTv(),
      getHighestRated("movie"),
      getHighestRated("tv"),
      getNewMovies(),
      getUpcomingMovies(),
    ])
  ).map((result) => settled<Movie[]>(result, []));

  // Hero: this week's top trending movies and series.
  const slides: HeroSlide[] = await getHeroSlides(trendingAll).catch(() => []);
  // New & noteworthy never repeats what the hero already features.
  const featured = new Set(slides.map((slide) => slide.id));
  const [noteworthyTv, comingSoonTv] = await Promise.all([
    getNoteworthyTv(featured).catch(() => [] as Movie[]),
    getComingSoonTv().catch(() => [] as Movie[]),
  ]);

  return (
    <main className="min-h-screen bg-background">
      <h1 className="sr-only">My TV List — discover and track movies and TV shows</h1>
      <CarouselBanner slides={slides} />

      <div className="relative z-10 mx-auto max-w-[1320px] px-4 pb-24 sm:px-6 lg:px-8">
        <MoviesCarouselClient
          trendingMovies={trendingMovies}
          trendingTv={trendingTv}
          highestRatedMovies={highestRatedMovies}
          highestRatedTv={highestRatedTv}
          newMovies={labelNewMovies(newMovies, featured)}
          noteworthyTv={noteworthyTv}
          comingSoonMovies={getComingSoonMovies(upcomingMovies)}
          comingSoonTv={comingSoonTv}
        />
      </div>
    </main>
  );
}
