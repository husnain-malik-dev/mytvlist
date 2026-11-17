import { Star } from "lucide-react";
import type { RatingSummary as Summary } from "@/lib/reviews";

/** Community score: average of every list rating plus a 1–10 histogram. */
export default function RatingSummary({ summary }: { summary: Summary }) {
  const max = Math.max(1, ...summary.counts);
  return (
    <div className="flex items-end gap-5">
      <div className="shrink-0">
        <p className="flex items-center gap-1.5 font-mono text-3xl tracking-tight text-foreground">
          <Star className="h-5 w-5 fill-rating text-rating" aria-hidden="true" />
          {summary.average !== null ? summary.average.toFixed(1) : "—"}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {summary.count > 0
            ? `${summary.count.toLocaleString()} ${summary.count === 1 ? "rating" : "ratings"} on mytvlist`
            : "No ratings yet"}
        </p>
      </div>
      {summary.count > 0 && (
        <ol className="flex h-12 items-end gap-[3px]" aria-label="Rating distribution">
          {summary.counts.map((count, index) => (
            <li
              key={index}
              className={`w-2.5 rounded-sm sm:w-3 ${count > 0 ? "bg-foreground/45" : "bg-foreground/10"}`}
              style={{ height: `${Math.max(6, (count / max) * 100)}%` }}
              aria-label={`${index + 1} out of 10: ${count} ${count === 1 ? "rating" : "ratings"}`}
              title={`${index + 1}/10 · ${count}`}
            >
              <span className="sr-only">{count}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
