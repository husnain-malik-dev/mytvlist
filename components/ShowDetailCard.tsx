"use client";
import { useState } from "react";
import getImagePath from "@/lib/getImagePath";
import Image from "next/image";
import Link from "next/link";
import { FaHeart, FaRegHeart } from "react-icons/fa";
import { Cast, Movie } from "@/typings";
import { getTitlePath } from "@/lib/routes";

const ShowDetailCard = ({ item, likeBtn }: { item: Movie | Cast; likeBtn: boolean }) => {
  const [like, setLike] = useState(false);
  const isCastMember = "character" in item && !item.title;

  const toggleLike = () => {
    setLike(!like);
  };

  return (
    <div className="w-[160px] sm:w-[200px] md:w-[240px] lg:w-[280px] inline-block cursor-pointer relative p-2 mr-4">
      <Image
        className="w-full h-auto block"
        src={getImagePath(item.backdrop_path || item.profile_path, true)}
        alt={`${item.title || item.name || "Cast member"} image`}
        width={500}
        height={300}
      />
      <div className="absolute top-0 left-0 w-full h-full hover:bg-black/80 opacity-0 hover:opacity-100 text-white rounded-xl">
        <p className="white-space-normal text-xs md:text-sm font-bold flex justify-center items-center h-full text-center">
          {isCastMember ? (
            <span>{item.character || item.name}</span>
          ) : (
            <Link href={getTitlePath(item.name ? "tv" : "movie", item.name ?? item.title, item.id)}>
              {item.title || item.name}
            </Link>
          )}
        </p>
        {likeBtn && (
          <button
            type="button"
            onClick={toggleLike}
            aria-label={like ? "Unlike show" : "Like show"}
            aria-pressed={like}
          >
            {like ? (
              <FaHeart className="absolute top-4 left-4 text-gray-300" aria-hidden="true" />
            ) : (
              <FaRegHeart className="absolute top-4 left-4 text-gray-300" aria-hidden="true" />
            )}
          </button>
        )}
      </div>
    </div>
  );
};

export default ShowDetailCard;
