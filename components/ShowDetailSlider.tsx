"use client";
import React from "react";
import ShowDetailCard from "./ShowDetailCard";
import { MdChevronLeft, MdChevronRight } from "react-icons/md";
import { Cast, Movie } from "@/typings";

interface ShowDetailSliderProps {
  title: string;
  movies: (Movie | Cast)[];
  rowID: number;
  likeBtn: boolean;
}

const ShowDetailSlider = ({ title, movies, rowID, likeBtn }: ShowDetailSliderProps) => {
  const slideLeft = () => {
    var slider = document.getElementById("slider" + rowID);
    if (slider) {
      slider.scrollLeft = slider.scrollLeft - 500;
    }
  };
  const slideRight = () => {
    var slider = document.getElementById("slider" + rowID);
    if (slider) {
      slider.scrollLeft = slider.scrollLeft + 500;
    }
  };



  return (
    <>
      <h2 className="font-display py-2 text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
        {title}
      </h2>
      <div className="group relative flex items-center">
        <button
          type="button"
          onClick={slideLeft}
          aria-label={`Previous ${title}`}
          className="absolute left-0 z-10 hidden cursor-pointer rounded-full bg-background/80 text-foreground opacity-50 transition hover:opacity-100 group-hover:block"
        >
          <MdChevronLeft size={40} aria-hidden="true" />
        </button>
        <div
          id={"slider" + rowID}
          className="relative h-full w-full touch-pan-x overscroll-x-contain overflow-x-auto whitespace-nowrap scroll-smooth scrollbar-hide"
        >
          {(movies ?? []).map((item, id) => (
                <ShowDetailCard key={id} item={item} likeBtn={likeBtn} />
          ))}
        </div>
        <button
          type="button"
          onClick={slideRight}
          aria-label={`Next ${title}`}
          className="absolute right-0 z-10 hidden cursor-pointer rounded-full bg-background/80 text-foreground opacity-50 transition hover:opacity-100 group-hover:block"
        >
          <MdChevronRight size={40} aria-hidden="true" />
        </button>
      </div>
    </>
  );
};

export default ShowDetailSlider;


