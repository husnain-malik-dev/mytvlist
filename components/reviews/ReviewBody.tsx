"use client";

import { useState } from "react";
import { EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

/** Longer than this gets clamped with "Read more". */
const CLAMP_CHARS = 420;

/**
 * Review text with two industry-standard guards: spoilers are blurred until
 * the reader opts in, and long reviews are clamped with "Read more".
 */
export default function ReviewBody({ body, containsSpoilers, clampLines = 6 }: { body: string; containsSpoilers: boolean; clampLines?: number }) {
  const [revealed, setRevealed] = useState(!containsSpoilers);
  const [expanded, setExpanded] = useState(false);
  const isLong = body.length > CLAMP_CHARS || body.split("\n").length > clampLines;

  if (!revealed) {
    return (
      <div className="relative mt-3 overflow-hidden rounded-xl">
        <p aria-hidden="true" className="select-none whitespace-pre-line text-[15px] leading-relaxed text-foreground/80 blur-[6px] line-clamp-3">
          {body}
        </p>
        <div className="absolute inset-0 flex items-center justify-center bg-background/40">
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-background/90 px-4 py-2 text-[13px] text-foreground transition-colors hover:bg-secondary"
          >
            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
            Contains spoilers · Show
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-3">
      <p
        className={cn("whitespace-pre-line break-words text-[15px] leading-relaxed text-foreground/85", isLong && !expanded && "line-clamp-6")}
        style={isLong && !expanded ? { WebkitLineClamp: clampLines } : undefined}
      >
        {body}
      </p>
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          className="mt-1.5 text-[13px] text-foreground underline-offset-4 hover:underline"
        >
          {expanded ? "Show less" : "Read more"}
        </button>
      )}
    </div>
  );
}
