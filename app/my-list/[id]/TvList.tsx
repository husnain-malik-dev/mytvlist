import React from "react";
import { TableCell, TableRow } from "@/components/ui/table";
import { getShowById } from "@/lib/getMovies";
import getImagePath from "@/lib/getImagePath";
import { getTitlePath, MediaType } from "@/lib/routes";
import Link from "next/link";
import { Trash } from "lucide-react";
import { handleDeleteFromListAction } from "@/app/actions";
import Image from "next/image";
import { ShowDetails } from "@/typings";

type TvListProps = {
  mediaType: string;
  showId: string;
  i: number;
  showRating: number;
  userId: string;
  viewerId: string;
};

function DeleteListButton({ userId, mediaType, showId }: Omit<TvListProps, "i" | "showRating" | "viewerId">) {
  return (
    <TableCell>
      <form action={handleDeleteFromListAction}>
        <input type="hidden" name="mediaType" value={mediaType} />
        <input type="hidden" name="showId" value={showId} />
        <button
          type="submit"
          aria-label="Remove show from list"
          className="rounded p-2 hover:bg-gray-700"
        >
          <Trash aria-hidden="true" />
        </button>
      </form>
    </TableCell>
  );
}

async function TvList({
  mediaType,
  showId,
  i,
  showRating,
  userId,
  viewerId,
}: TvListProps) {
  let data: ShowDetails | null = null;

  try {
    if (mediaType !== "movie" && mediaType !== "tv") throw new Error("Invalid media type");
    data = await getShowById(mediaType as MediaType, showId);
  } catch {
    return (
      <TableRow>
        <TableCell>{i}</TableCell>
        <TableCell colSpan={5} className="text-gray-400">
          This show is currently unavailable.
        </TableCell>
        {viewerId === userId && (
          <DeleteListButton userId={userId} mediaType={mediaType} showId={showId} />
        )}
      </TableRow>
    );
  }

  const title = data.name || data.title || "Untitled";

  return (
    <TableRow>
      <TableCell className="font-medium">{i}</TableCell>
      <TableCell>
        <Image
          src={getImagePath(data.poster_path, true)}
          className="h-[100px] w-[100px] object-cover"
          alt={`${title} poster`}
          width={100}
          height={100}
        />
      </TableCell>
      <TableCell>
        <Link href={getTitlePath(mediaType as MediaType, title, data.id)}>
          <span>{title}</span>
        </Link>
      </TableCell>
      <TableCell className="font-semibold sm:text-lg md:text-xl">{showRating}</TableCell>
      <TableCell className="mt-10 hidden items-center sm:flex">{mediaType.toUpperCase()}</TableCell>
      <TableCell>{data.number_of_episodes || 1}</TableCell>
      {viewerId === userId && (
        <DeleteListButton userId={userId} mediaType={mediaType} showId={showId} />
      )}
    </TableRow>
  );
}

export default TvList;
