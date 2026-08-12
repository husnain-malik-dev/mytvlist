import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import TvList from "./TvList";
import { currentUser } from "@clerk/nextjs/server";
import prisma from "../../db/prisma";
import { getAuthenticatedDatabaseUser } from "@/lib/auth";

type PageProps = {
  params: { id: string };
  searchParams?: { page?: string | string[] };
};

const PAGE_SIZE = 25;

async function Page({ params, searchParams }: PageProps) {
  const viewer = await currentUser();
  let user = await prisma.user.findFirst({
    where: {
      OR: [{ userName: params.id }, { id: params.id }],
    },
  });

  const isOwnProfile =
    !!viewer && (params.id === viewer.id || params.id === viewer.username);

  if (!user && isOwnProfile) {
    user = (await getAuthenticatedDatabaseUser()).databaseUser;
  }

  if (!user) notFound();

  const rawPage = searchParams?.page;
  const requestedPage = Array.isArray(rawPage) ? rawPage[0] : rawPage;
  const page = Math.max(1, Number.parseInt(requestedPage || "1", 10) || 1);
  const skip = (page - 1) * PAGE_SIZE;

  const [userLists, total] = await prisma.$transaction([
    prisma.userlist.findMany({
      where: { userId: user.id },
      orderBy: { id: "asc" },
      skip,
      take: PAGE_SIZE,
    }),
    prisma.userlist.count({ where: { userId: user.id } }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const profilePath = `/my-list/${encodeURIComponent(params.id)}`;
  const viewerId = viewer?.id || "";

  return (
    <div className="my-28 mx-6 sm:mx-12 md:mx-24 lg:mx-40">
      <Table>
        <TableCaption>
          A list of {params.id}&apos;s TV/Movies ({total} total).
        </TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[1px] sm:w-[100px] sm:text-base">#</TableHead>
            <TableHead className="sm:text-base">Image</TableHead>
            <TableHead className="sm:text-base">Title</TableHead>
            <TableHead className="sm:text-base">Score</TableHead>
            <TableHead className="hidden items-center sm:flex sm:text-base">Type</TableHead>
            <TableHead className="sm:text-base">Episodes</TableHead>
            {viewerId === user.id && <TableHead className="sm:text-base" />}
          </TableRow>
        </TableHeader>
        <TableBody>
          {userLists.length > 0 ? (
            userLists.map((userList, index) => (
              <TvList
                key={userList.id}
                userId={userList.userId}
                mediaType={userList.mediaType}
                showId={userList.showId}
                i={skip + index + 1}
                showRating={userList.showRating}
                viewerId={viewerId}
              />
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={7} className="py-20 text-center text-2xl font-semibold sm:text-3xl md:text-4xl">
                No Shows Added in the List!
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between">
          {page > 1 ? (
            <Link className="text-purple-400 hover:text-purple-300" href={`${profilePath}?page=${page - 1}`}>
              Previous
            </Link>
          ) : (
            <span />
          )}
          <span className="text-sm text-gray-400">
            Page {page} of {totalPages}
          </span>
          {page < totalPages ? (
            <Link className="text-purple-400 hover:text-purple-300" href={`${profilePath}?page=${page + 1}`}>
              Next
            </Link>
          ) : (
            <span />
          )}
        </div>
      )}
    </div>
  );
}

export default Page;
