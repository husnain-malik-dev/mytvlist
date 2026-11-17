"use client";

import { useState } from "react";
import MoviesCarousel from "./MoviesCarousel";
import { Movie } from "@/typings";

type MoviesCarouselClientProps = {
  trendingMovies: Movie[];
  trendingTv: Movie[];
  highestRatedMovies: Movie[];
  highestRatedTv: Movie[];
  newMovies: Movie[];
  noteworthyTv: Movie[];
  comingSoonMovies: Movie[];
  comingSoonTv: Movie[];
};

/** Home page rows, each with its own Movies / Series toggle. */
const MoviesCarouselClient = ({
  trendingMovies,
  trendingTv,
  highestRatedMovies,
  highestRatedTv,
  newMovies,
  noteworthyTv,
  comingSoonMovies,
  comingSoonTv,
}: MoviesCarouselClientProps) => {
  // true = Movies, false = Series, one per row.
  const [showMovies, setShowMovies] = useState([true, true, true, true]);

  const handleToggle = (index: number) => {
    setShowMovies((prev) => prev.map((value, i) => (i === index ? !value : value)));
  };

  return (
    <>
      <MoviesCarousel
        movies={showMovies[0] ? trendingMovies : trendingTv}
        title="Trending this week"
        onToggle={() => handleToggle(0)}
        isMovie={showMovies[0]}
      />
      <MoviesCarousel
        movies={showMovies[1] ? highestRatedMovies : highestRatedTv}
        title="Highest rated"
        onToggle={() => handleToggle(1)}
        isMovie={showMovies[1]}
      />
      <MoviesCarousel
        movies={showMovies[2] ? newMovies : noteworthyTv}
        title="New & noteworthy"
        onToggle={() => handleToggle(2)}
        isMovie={showMovies[2]}
      />
      <MoviesCarousel
        movies={showMovies[3] ? comingSoonMovies : comingSoonTv}
        title="Coming soon"
        onToggle={() => handleToggle(3)}
        isMovie={showMovies[3]}
      />
    </>
  );
};

export default MoviesCarouselClient;
