"use client";

import Image from "next/image";
import { Loader2, Search, Star, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import getImagePath from "@/lib/getImagePath";
import type { ForumTitleSnapshot } from "@/lib/forum";
import type { SearchSuggestion } from "@/typings";

type ForumTitlePickerProps = {
  value: ForumTitleSnapshot | null;
  onChange: (value: ForumTitleSnapshot | null) => void;
};

export function ForumTitlePicker({ value, onChange }: ForumTitlePickerProps) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const requestId = useRef(0);

  useEffect(() => {
    const normalized = query.trim();
    const id = ++requestId.current;
    if (normalized.length < 2) {
      setSuggestions([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/search/suggestions?query=${encodeURIComponent(normalized)}`, {
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });
        if (!response.ok) throw new Error("Search failed");
        const data = (await response.json()) as { results?: SearchSuggestion[] };
        if (id !== requestId.current) return;
        setSuggestions(Array.isArray(data.results) ? data.results : []);
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) setSuggestions([]);
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [query]);

  if (value) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/10 p-2.5">
        <div className="flex min-w-0 items-center gap-3">
          {value.posterPath ? (
            <Image src={getImagePath(value.posterPath, false, "w185")} alt="" width={32} height={44} className="h-11 w-8 rounded object-cover" />
          ) : (
            <div className="flex h-11 w-8 items-center justify-center rounded bg-secondary text-[9px] text-muted-foreground">N/A</div>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">{value.title}</p>
            <p className="text-xs text-muted-foreground">{value.mediaType === "tv" ? "TV show" : "Movie"}</p>
          </div>
        </div>
        <button type="button" aria-label="Remove linked title" onClick={() => onChange(null)} className="rounded-full p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground">
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input
        value={query}
        onChange={(event) => { setQuery(event.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 150)}
        placeholder="Attach a movie or TV show (optional)"
        autoComplete="off"
        className="h-10 w-full rounded-xl border border-border bg-secondary/60 pl-10 pr-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
      />
      {open && query.trim().length >= 2 && (
        <div className="absolute left-0 right-0 top-full z-30 mt-2 max-h-72 overflow-y-auto rounded-xl border border-border bg-popover p-1 shadow-2xl">
          {loading && <div className="flex items-center gap-2 px-3 py-4 text-xs text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin text-primary" />Searching titles...</div>}
          {!loading && suggestions.length === 0 && <p className="px-3 py-4 text-xs text-muted-foreground">No matching titles found.</p>}
          {!loading && suggestions.map((suggestion) => (
            <button
              type="button"
              key={`${suggestion.mediaType}-${suggestion.id}`}
              onMouseDown={(event) => {
                event.preventDefault();
                onChange({ mediaType: suggestion.mediaType, id: suggestion.id, title: suggestion.title, posterPath: suggestion.posterPath });
                setQuery("");
                setOpen(false);
              }}
              className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-secondary"
            >
              {suggestion.posterPath ? <Image src={getImagePath(suggestion.posterPath, false, "w185")} alt="" width={28} height={40} className="h-10 w-7 rounded object-cover" /> : <span className="flex h-10 w-7 items-center justify-center rounded bg-secondary text-[8px] text-muted-foreground">N/A</span>}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-semibold text-foreground">{suggestion.title}</span>
                <span className="mt-0.5 flex items-center gap-2 text-[10px] text-muted-foreground">
                  {suggestion.mediaType === "tv" ? "TV show" : "Movie"}
                  {suggestion.voteAverage > 0 && <span className="flex items-center gap-1 text-primary"><Star className="h-2.5 w-2.5 fill-current" />{suggestion.voteAverage.toFixed(1)}</span>}
                </span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
