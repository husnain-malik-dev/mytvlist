import CarouselBanner from "@/components/CarouselBanner";
import { getUpcomingMovies } from "@/lib/getMovies";

async function CarouselBannerWrapper() {
  const movies = await getUpcomingMovies();

  return <CarouselBanner movies={movies} />;
}

export default CarouselBannerWrapper;
