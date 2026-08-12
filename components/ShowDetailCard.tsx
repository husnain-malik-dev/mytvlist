"use client";

import { useState } from "react";
import getImagePath from "@/lib/getImagePath";
import Image from "next/image";
import Link from "next/link";
import { Heart, Star } from "lucide-react";
import { Cast, Movie } from "@/typings";
import { getTitlePath } from "@/lib/routes";

const ShowDetailCard = ({ item, likeBtn }: { item: Movie | Cast; likeBtn: boolean }) => {
  const [like, setLike] = useState(false);
  const isCastMember = "character" in item && !item.title;
  const title = item.title || item.name || "Untitled";
  const movieItem = item as Movie;
  const imagePath = isCastMember
    ? item.profile_path || item.backdrop_path
    : movieItem.poster_path || movieItem.backdrop_path;

  return (
    <div className="group relative inline-block w-[140px] shrink-0 pr-3 sm:w-[170px] md:w-[190px]">
      <div className="relative aspect-[2/3] overflow-hidden rounded-2xl border border-border/70 bg-card shadow-lg">
        <Image
          className="object-cover transition duration-500 group-hover:scale-105"
          src={getImagePath(imagePath)}
          alt={`${title} image`}
          fill
          sizes="190px"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-3">
          {isCastMember ? (
            <>
              <p className="line-clamp-2 text-xs font-extrabold text-white">{title}</p>
              <p className="mt-1 line-clamp-1 text-[10px] text-white/65">{item.character}</p>
            </>
          ) : (
            <Link
              href={getTitlePath(item.name ? "tv" : "movie", item.name ?? item.title, item.id)}
              className="line-clamp-2 text-xs font-extrabold text-white transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {title}
            </Link>
          )}
          {!isCastMember && movieItem.vote_average > 0 && (
            <span className="mt-2 flex items-center gap-1 text-[10px] font-bold text-primary">
              <Star className="h-3 w-3 fill-current" />
              {movieItem.vote_average.toFixed(1)}
            </span>
          )}
        </div>

        {likeBtn && (
          <button
            type="button"
            onClick={() => setLike((value) => !value)}
            aria-label={like ? "Unlike title" : "Like title"}
            aria-pressed={like}
            className="absolute right-2 top-2 rounded-full bg-black/40 p-2 text-white backdrop-blur transition hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Heart className={`h-3.5 w-3.5 ${like ? "fill-current text-primary" : ""}`} />
          </button>
        )}
      </div>
    </div>
  );
};

export default ShowDetailCard;
