export const FORUM_PAGE_SIZE = 20;
export const FORUM_TITLE_MAX_LENGTH = 200;
export const FORUM_BODY_MAX_LENGTH = 10_000;
export const FORUM_REPLY_MAX_LENGTH = 2_000;
export const FORUM_MAX_REPLY_DEPTH = 2;

export type ForumSort = "new" | "active";

export type ForumActionResult =
  | { ok: true; postId?: string; commentId?: string; score?: number }
  | {
      ok: false;
      message: string;
      fieldErrors?: Record<string, string>;
    };

export const FORUM_REPORT_REASONS = ["spam", "harassment", "spoiler", "illegal", "other"] as const;

export type ForumUserSummary = {
  id: string;
  userName: string | null;
  imageUrl: string | null;
};

export type ForumTitleSnapshot = {
  mediaType: "movie" | "tv";
  id: number;
  title: string;
  posterPath: string | null;
};

export type ForumPostSummary = {
  id: string;
  title: string;
  bodyText: string | null;
  imageString: string | null;
  linkedMediaType: string | null;
  linkedMediaId: number | null;
  linkedMediaTitle: string | null;
  linkedMediaPoster: string | null;
  score: number;
  viewerVote: number;
  createdAt: string;
  lastActivityAt: string;
  editedAt: string | null;
  deletedAt: string | null;
  user: ForumUserSummary | null;
  replyCount: number;
};

export type ForumReply = {
  id: string;
  text: string;
  score: number;
  viewerVote: number;
  depth: number;
  createdAt: string;
  editedAt: string | null;
  deletedAt: string | null;
  user: ForumUserSummary | null;
  parentId: string | null;
};

export type ForumReplyNode = ForumReply & { replies: ForumReplyNode[] };

export function extractTiptapText(value: string | null | undefined): string {
  if (!value) return "";

  try {
    const parsed: unknown = JSON.parse(value);
    return normalizeForumText(readTiptapNode(parsed));
  } catch {
    return normalizeForumText(value);
  }
}

function readTiptapNode(value: unknown): string {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object") return "";

  if (Array.isArray(value)) {
    return value.map(readTiptapNode).filter(Boolean).join("\n");
  }

  const record = value as Record<string, unknown>;
  if (typeof record.text === "string") return record.text;

  const content = Array.isArray(record.content)
    ? record.content.map(readTiptapNode).filter(Boolean).join("\n")
    : "";

  return content;
}

export function normalizeForumText(value: string): string {
  return value.replace(/\r\n?/g, "\n").replace(/[ \t]+\n/g, "\n").trim();
}

export function getForumCursor(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value || "").trim();
}

export function encodeForumCursor(date: Date, id: string): string {
  return encodeURIComponent(`${date.toISOString()}|${id}`);
}

export function decodeForumCursor(value: string | null): { date: Date; id: string } | null {
  if (!value) return null;
  try {
    const [dateValue, id] = decodeURIComponent(value).split("|");
    if (!dateValue || !id) return null;
    const date = new Date(dateValue);
    return Number.isNaN(date.getTime()) ? null : { date, id };
  } catch {
    return null;
  }
}

export function buildForumReplyTree(replies: ForumReply[]): ForumReplyNode[] {
  const nodes = new Map<string, ForumReplyNode>();
  const roots: ForumReplyNode[] = [];

  for (const reply of replies) nodes.set(reply.id, { ...reply, replies: [] });

  for (const node of nodes.values()) {
    const parent = node.parentId ? nodes.get(node.parentId) : undefined;
    if (parent) parent.replies.push(node);
    else roots.push(node);
  }

  const sortByCreatedAt = (a: ForumReplyNode, b: ForumReplyNode) =>
    a.createdAt.localeCompare(b.createdAt);

  roots.sort(sortByCreatedAt);
  for (const node of nodes.values()) node.replies.sort(sortByCreatedAt);

  return roots;
}

export function toForumUserSummary(user: {
  id: string;
  userName: string | null;
  imageUrl: string | null;
} | null): ForumUserSummary | null {
  if (!user) return null;
  return { id: user.id, userName: user.userName, imageUrl: user.imageUrl };
}

/**
 * Vote toggling: voting the same direction again clears the vote.
 * Returns the vote to store (0 = none) and how much the score changes.
 */
export function getVoteTransition(existing: number | null | undefined, requested: number) {
  const previous = existing || 0;
  const next = previous === requested ? 0 : requested;
  return { next, delta: next - previous };
}
