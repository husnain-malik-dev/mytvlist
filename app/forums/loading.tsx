import { ForumFeedSkeleton } from "@/components/ForumFeed";

export default function ForumLoading() {
  return <div className="mx-auto mt-24 max-w-4xl space-y-6 px-4 py-10 sm:px-6"><div className="h-28 animate-pulse rounded-2xl bg-card/60" /><div className="h-48 animate-pulse rounded-2xl bg-card/60" /><ForumFeedSkeleton /></div>;
}
