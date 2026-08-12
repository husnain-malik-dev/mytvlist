import getImagePath from "@/lib/getImagePath";
import CarouselBanner from "./CarouselBanner";
import { getPopularMovies } from "@/lib/getMovies";

async function Banner() {
  const movies = await getPopularMovies();

  return (
    <div className="">
      <CarouselBanner movies={movies} />
    </div>
  );
}

export default Banner;
