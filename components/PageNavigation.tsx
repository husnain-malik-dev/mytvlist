import Link from "next/link";

type PageNavigationProps = {
  page: number;
  totalPages: number;
  /** Builds the href for a given page number. */
  hrefForPage: (page: number) => string;
  summary?: string;
};

export default function PageNavigation({ page, totalPages, hrefForPage, summary }: PageNavigationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label="Pagination"
      className="mt-7 flex items-center justify-between border-t border-border/70 pt-5"
    >
      {page > 1 ? (
        <Link
          rel="prev"
          className="rounded-full border border-border px-4 py-2 text-xs font-bold text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
          href={hrefForPage(page - 1)}
        >
          Previous
        </Link>
      ) : (
        <span />
      )}
      <span className="text-xs font-semibold text-muted-foreground">
        {summary ?? `Page ${page} of ${totalPages}`}
      </span>
      {page < totalPages ? (
        <Link
          rel="next"
          className="rounded-full border border-primary/40 px-4 py-2 text-xs font-bold text-primary transition-colors hover:bg-primary/10"
          href={hrefForPage(page + 1)}
        >
          Next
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
