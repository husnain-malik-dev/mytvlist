"use client";

import Link from "next/link";
import { ChevronDown, ChevronRight, Clock3, Edit3, MessageCircle } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ForumDeleteDialog } from "@/components/ForumDeleteDialog";
import { ForumReplyComposer } from "@/components/ForumReplyComposer";
import { ForumVoteButtons } from "@/components/ForumVoteButtons";
import { ForumReportDialog } from "@/components/ForumReportDialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { editForumReply } from "@/app/actions";
import type { ForumReplyNode } from "@/lib/forum";

function formatAge(value: string) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(value));
}

export function ForumReplies({ replies, postId }: { replies: ForumReplyNode[]; postId: string }) {
  if (replies.length === 0) return <div className="rounded-2xl border border-dashed border-border px-5 py-10 text-center"><MessageCircle className="mx-auto h-7 w-7 text-muted-foreground" /><p className="mt-2 text-sm text-muted-foreground">No replies yet. Start the conversation.</p></div>;
  return <div className="space-y-1">{replies.map((reply) => <ReplyNode key={reply.id} reply={reply} postId={postId} />)}</div>;
}

function ReplyNode({ reply, postId }: { reply: ForumReplyNode; postId: string }) {
  const { userId } = useAuth();
  const { toast } = useToast();
  const [collapsed, setCollapsed] = useState(false);
  const [showComposer, setShowComposer] = useState(false);
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(reply.text);
  const [isSaving, setIsSaving] = useState(false);
  const profile = reply.user?.userName || reply.user?.id;
  const isDeleted = Boolean(reply.deletedAt);
  const isOwner = Boolean(userId && reply.user?.id === userId);

  async function saveEdit() {
    setIsSaving(true);
    const formData = new FormData();
    formData.set("commentId", reply.id);
    formData.set("text", text);
    const result = await editForumReply(formData);
    setIsSaving(false);
    if (!result.ok) { toast({ title: "Couldn't update reply", description: result.message, variant: "destructive" }); return; }
    setEditing(false);
    toast({ title: "Reply updated" });
    window.location.reload();
  }

  return <div className={reply.depth > 0 ? "ml-4 border-l border-border pl-3 sm:ml-8 sm:pl-4" : ""}>
    <div className={`rounded-xl px-3 py-3 transition-colors hover:bg-card/70 sm:px-4 ${isDeleted ? "opacity-70" : ""}`}>
      <div className="flex gap-3">
        <Avatar className="h-8 w-8 shrink-0"><AvatarImage src={reply.user?.imageUrl || ""} alt="" /><AvatarFallback className="bg-secondary text-xs font-medium text-muted-foreground">{(reply.user?.userName || "U").slice(0, 1).toUpperCase()}</AvatarFallback></Avatar>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground"><Link href={profile ? `/my-list/${encodeURIComponent(profile)}` : "#"} className="font-semibold text-foreground hover:text-foreground">{reply.user?.userName || "Community member"}</Link><span>·</span><span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" />{formatAge(reply.createdAt)}</span>{reply.editedAt && <span>(edited)</span>}</div>
          {editing ? <div className="mt-3 space-y-2"><textarea value={text} onChange={(event) => setText(event.target.value)} rows={3} className="w-full resize-y rounded-lg border border-border bg-secondary/50 px-3 py-2 text-sm leading-6 text-foreground outline-none focus:border-foreground/30" /><div className="flex justify-end gap-2"><Button type="button" size="sm" variant="ghost" onClick={() => { setEditing(false); setText(reply.text); }}>Cancel</Button><Button type="button" size="sm" disabled={isSaving || !text.trim()} onClick={saveEdit}>{isSaving ? "Saving..." : "Save"}</Button></div></div> : <p className="mt-2 whitespace-pre-line break-words text-sm leading-6 text-foreground">{isDeleted ? "[deleted]" : reply.text}</p>}
          {!isDeleted && !editing && <div className="mt-2 flex flex-wrap items-center gap-2"><ForumVoteButtons target="comment" targetId={reply.id} initialScore={reply.score} initialVote={reply.viewerVote} compact />{reply.depth < 2 && <Button type="button" variant="ghost" size="sm" onClick={() => setShowComposer((current) => !current)} className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"><MessageCircle className="mr-1.5 h-3.5 w-3.5" />Reply</Button>}<Button type="button" variant="ghost" size="sm" onClick={() => setCollapsed((current) => !current)} className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground">{collapsed ? <><ChevronRight className="mr-1 h-3.5 w-3.5" />Expand</> : <><ChevronDown className="mr-1 h-3.5 w-3.5" />Collapse</>}</Button>{!isOwner && <ForumReportDialog target="comment" targetId={reply.id} />}{isOwner && <div className="ml-auto flex items-center"><Button type="button" variant="ghost" size="sm" onClick={() => setEditing(true)} className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"><Edit3 className="mr-1.5 h-3.5 w-3.5" />Edit</Button><ForumDeleteDialog target="reply" targetId={reply.id} title="this reply" /></div>}</div>}
          {showComposer && <div className="mt-3"><ForumReplyComposer postId={postId} parentId={reply.id} compact onComplete={() => setShowComposer(false)} /></div>}
        </div>
      </div>
    </div>
    {!collapsed && reply.replies.length > 0 && <div className="mt-1 space-y-1">{reply.replies.map((child) => <ReplyNode key={child.id} reply={child} postId={postId} />)}</div>}
  </div>;
}
