import type { Metadata } from "next";
import CarouselBanner from "@/components/CarouselBanner";
import MoviesCarouselClient from "@/components/MoviesCarouselClient";
import {
  getTrendingMovies,
  getPopularMovies,
  getTopRatedMovies,
  getTrendingTv,
  getPopularTv,
  getTopRatedTv,
  getUpcomingMovies,
} from "@/lib/getMovies";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  // Fetch all movie and TV data in parallel for better performance
  const results = await Promise.allSettled([
    getTrendingMovies(),
    getTopRatedMovies(),
    getPopularMovies(),
    getTrendingTv(),
    getPopularTv(),
    getTopRatedTv(),
    getUpcomingMovies(),
  ]);

  const [
    trendingMovies,
    topRatedMovies,
    popularMovies,
    trendingTv,
    popularTv,
    topRatedTv,
    upcomingMovies,
  ] = results.map((result) =>
    result.status === "fulfilled" ? result.value : [],
  );

  return (
    <main className="min-h-screen bg-background">
      <h1 className="sr-only">My TV List — discover and track movies and TV shows</h1>
      <CarouselBanner movies={upcomingMovies} />

      <div className="relative z-10 mx-auto max-w-[1320px] px-4 pb-24 sm:px-6 lg:px-8">
        <MoviesCarouselClient
          trendingMovies={trendingMovies}
          topRatedMovies={topRatedMovies}
          popularMovies={popularMovies}
          trendingTv={trendingTv}
          topRatedTv={topRatedTv}
          popularTv={popularTv}
        />
      </div>
    </main>
  );
}
