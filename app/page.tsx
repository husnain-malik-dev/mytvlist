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
    <main className="min-h-screen">
      <CarouselBanner movies={upcomingMovies} />

      <section className="relative z-10 md:-mt-48 px-4 md:px-8 lg:px-12">
        <MoviesCarouselClient
          trendingMovies={trendingMovies}
          topRatedMovies={topRatedMovies}
          popularMovies={popularMovies}
          trendingTv={trendingTv}
          topRatedTv={topRatedTv}
          popularTv={popularTv}
        />
      </section>
    </main>
  );
}
