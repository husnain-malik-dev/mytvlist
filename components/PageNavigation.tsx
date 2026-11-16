import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

type PageNavigationProps = {
  page: number;
  totalPages: number;
  /** Builds the href for a given page number. */
  hrefForPage: (page: number) => string;
  summary?: string;
};

export default function PageNavigation({ page, totalPages, hrefForPage, summary }: PageNavigationProps) {
  if (totalPages <= 1) return null;

  const linkClass =
    "inline-flex h-9 items-center gap-1 rounded-full border border-border px-4 text-[13px] text-foreground/90 transition-colors hover:border-foreground/25 hover:bg-secondary";

  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-between">
      {page > 1 ? (
        <Link rel="prev" className={linkClass} href={hrefForPage(page - 1)}>
          <ChevronLeft className="-ml-1 h-4 w-4" aria-hidden="true" />
          Previous
        </Link>
      ) : (
        <span />
      )}
      <span className="font-mono text-xs text-muted-foreground">{summary ?? `${page} / ${totalPages}`}</span>
      {page < totalPages ? (
        <Link rel="next" className={linkClass} href={hrefForPage(page + 1)}>
          Next
          <ChevronRight className="-mr-1 h-4 w-4" aria-hidden="true" />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

export function parsePageParam(value?: string | string[], max = Number.MAX_SAFE_INTEGER) {
  const rawValue = Array.isArray(value) ? value[0] : value;
  return Math.min(max, Math.max(1, Number.parseInt(rawValue || "1", 10) || 1));
}
