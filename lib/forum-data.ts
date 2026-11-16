import { getPrisma } from "@/app/db/prisma";
import {
  decodeForumCursor,
  encodeForumCursor,
  extractTiptapText,
  FORUM_PAGE_SIZE,
  type ForumPostSummary,
  type ForumReply,
  type ForumSort,
  toForumUserSummary,
} from "@/lib/forum";

type FeedOptions = {
  query?: string;
  sort: ForumSort;
  cursor?: string | null;
  viewerId?: string | null;
};

const postSelect = {
  id: true,
  title: true,
  bodyText: true,
  textContent: true,
  imageString: true,
  linkedMediaType: true,
  linkedMediaId: true,
  linkedMediaTitle: true,
  linkedMediaPoster: true,
  score: true,
  createdAt: true,
  lastActivityAt: true,
  editedAt: true,
  deletedAt: true,
  user: {
    select: { id: true, userName: true, imageUrl: true },
  },
  _count: { select: { comments: { where: { deletedAt: null } } } },
} as const;

export async function getForumFeed({
  query = "",
  sort,
  cursor,
  viewerId,
}: FeedOptions): Promise<{ items: ForumPostSummary[]; nextCursor: string | null }> {
  const normalizedQuery = query.trim().slice(0, 100);
  const decodedCursor = decodeForumCursor(cursor || null);
  const activityField = sort === "active" ? "lastActivityAt" : "createdAt";

  const where = {
    deletedAt: null,
    AND: [
      ...(normalizedQuery
        ? [
            {
              OR: [
                { title: { contains: normalizedQuery, mode: "insensitive" as const } },
                { bodyText: { contains: normalizedQuery, mode: "insensitive" as const } },
                { linkedMediaTitle: { contains: normalizedQuery, mode: "insensitive" as const } },
                { user: { userName: { contains: normalizedQuery, mode: "insensitive" as const } } },
              ],
            },
          ]
        : []),
      ...(decodedCursor
        ? [
            {
              OR: [
                { [activityField]: { lt: decodedCursor.date } },
                {
                  [activityField]: decodedCursor.date,
                  id: { lt: decodedCursor.id },
                },
              ],
            },
          ]
        : []),
    ],
  };

  const posts = await getPrisma().post.findMany({
    where,
    select: postSelect,
    orderBy: [{ [activityField]: "desc" }, { id: "desc" }],
    take: FORUM_PAGE_SIZE + 1,
  });

  const hasMore = posts.length > FORUM_PAGE_SIZE;
  const pagePosts = hasMore ? posts.slice(0, FORUM_PAGE_SIZE) : posts;
  const voteMap = new Map<string, number>();

  if (viewerId && pagePosts.length > 0) {
    const votes = await getPrisma().postVote.findMany({
      where: { userId: viewerId, postId: { in: pagePosts.map((post) => post.id) } },
      select: { postId: true, value: true },
    });
    for (const vote of votes) voteMap.set(vote.postId, vote.value);
  }

  return {
    items: pagePosts.map((post) => ({
      id: post.id,
      title: post.title,
      bodyText: post.bodyText ?? extractTiptapText(post.textContent),
      imageString: post.imageString,
      linkedMediaType: post.linkedMediaType,
      linkedMediaId: post.linkedMediaId,
      linkedMediaTitle: post.linkedMediaTitle,
      linkedMediaPoster: post.linkedMediaPoster,
      score: post.score,
      viewerVote: voteMap.get(post.id) || 0,
      createdAt: post.createdAt.toISOString(),
      lastActivityAt: post.lastActivityAt.toISOString(),
      editedAt: post.editedAt?.toISOString() || null,
      deletedAt: post.deletedAt?.toISOString() || null,
      user: toForumUserSummary(post.user),
      replyCount: post._count.comments,
    })),
    nextCursor:
      hasMore && pagePosts.length > 0
        ? encodeForumCursor(
            sort === "active"
              ? pagePosts[pagePosts.length - 1].lastActivityAt
              : pagePosts[pagePosts.length - 1].createdAt,
            pagePosts[pagePosts.length - 1].id,
          )
        : null,
  };
}

export async function getForumReplies(postId: string, viewerId?: string | null): Promise<ForumReply[]> {
  const comments = await getPrisma().comment.findMany({
    where: { postId },
    select: {
      id: true,
      text: true,
      score: true,
      depth: true,
      createdAt: true,
      editedAt: true,
      deletedAt: true,
      parentId: true,
      user: { select: { id: true, userName: true, imageUrl: true } },
    },
    orderBy: { createdAt: "asc" },
    take: 300,
  });

  const voteMap = new Map<string, number>();
  if (viewerId && comments.length > 0) {
    const votes = await getPrisma().commentVote.findMany({
      where: { userId: viewerId, commentId: { in: comments.map((comment) => comment.id) } },
      select: { commentId: true, value: true },
    });
    for (const vote of votes) voteMap.set(vote.commentId, vote.value);
  }

  return comments.map((comment) => ({
    id: comment.id,
    // Deleted replies keep their place in the thread but their text (and
    // author) must never reach the browser, not even in the RSC payload.
    text: comment.deletedAt ? "" : comment.text,
    score: comment.score,
    viewerVote: voteMap.get(comment.id) || 0,
    depth: comment.depth,
    createdAt: comment.createdAt.toISOString(),
    editedAt: comment.editedAt?.toISOString() || null,
    deletedAt: comment.deletedAt?.toISOString() || null,
    parentId: comment.parentId,
    user: comment.deletedAt ? null : toForumUserSummary(comment.user),
  }));
}
