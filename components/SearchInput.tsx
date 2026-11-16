"use client";

import {
  type FormEvent,
  type KeyboardEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Loader2, Search, Star } from "lucide-react";
import { Input } from "@/components/ui/input";
import getImagePath from "@/lib/getImagePath";
import { getTitlePath } from "@/lib/routes";
import { SearchSuggestion } from "@/typings";

const MIN_QUERY_LENGTH = 2;
const MAX_QUERY_LENGTH = 50;
const DEBOUNCE_MS = 280;

type SuggestionsResponse = {
  results?: SearchSuggestion[];
};

type SearchInputProps = {
  autoFocus?: boolean;
  inputClassName?: string;
  mobileDropdown?: boolean;
  onEscape?: () => void;
  onNavigate?: () => void;
};

function SearchInput({
  autoFocus = false,
  inputClassName,
  mobileDropdown = false,
  onEscape,
  onNavigate,
}: SearchInputProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);
  const requestId = useRef(0);

  useEffect(() => {
    const normalizedQuery = query.trim();
    const currentRequest = ++requestId.current;

    if (normalizedQuery.length < MIN_QUERY_LENGTH) {
      setSuggestions([]);
      setActiveIndex(-1);
      setIsLoading(false);
      setHasError(false);
      setIsOpen(false);
      return;
    }

    const controller = new AbortController();
    setSuggestions([]);
    setActiveIndex(-1);
    setHasError(false);
    setIsLoading(true);
    setIsOpen(true);

    const timeoutId = window.setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/search/suggestions?query=${encodeURIComponent(normalizedQuery)}`,
          {
            signal: controller.signal,
            headers: { Accept: "application/json" },
          },
        );

        if (!response.ok) throw new Error("Suggestion request failed");

        const data = (await response.json()) as SuggestionsResponse;
        if (currentRequest !== requestId.current) return;

        setSuggestions(Array.isArray(data.results) ? data.results : []);
        setIsLoading(false);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        if (currentRequest !== requestId.current) return;

        setSuggestions([]);
        setHasError(true);
        setIsLoading(false);
      }
    }, DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [query]);

  function navigateToSuggestion(suggestion: SearchSuggestion) {
    requestId.current += 1;
    setQuery("");
    setSuggestions([]);
    setActiveIndex(-1);
    setIsOpen(false);
    onNavigate?.();
    router.push(getTitlePath(suggestion.mediaType, suggestion.title, suggestion.id));
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedQuery = query.trim();

    if (activeIndex >= 0 && suggestions[activeIndex]) {
      navigateToSuggestion(suggestions[activeIndex]);
      return;
    }

    if (
      normalizedQuery.length < MIN_QUERY_LENGTH ||
      normalizedQuery.length > MAX_QUERY_LENGTH
    ) {
      return;
    }

    setIsOpen(false);
    onNavigate?.();
    router.push(`/search/${encodeURIComponent(normalizedQuery)}`);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setIsOpen(false);
      setActiveIndex(-1);
      onEscape?.();
      return;
    }

    if (!suggestions.length) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((index) => (index + 1) % suggestions.length);
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((index) =>
        index <= 0 ? suggestions.length - 1 : index - 1,
      );
    }
  }

  const showDropdown = isOpen && query.trim().length >= MIN_QUERY_LENGTH;

  return (
    <form onSubmit={submitSearch} className="relative w-full">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        type="search"
        maxLength={MAX_QUERY_LENGTH}
        value={query}
        autoComplete="off"
        aria-label="Search movies and TV shows"
        aria-autocomplete="list"
        aria-controls="search-suggestions"
        aria-expanded={showDropdown}
        aria-activedescendant={
          activeIndex >= 0 ? `search-suggestion-${activeIndex}` : undefined
        }
        placeholder="Search"
        autoFocus={autoFocus}
        className={`h-9 pl-9 pr-3 text-[13px] [&::-webkit-search-cancel-button]:hidden ${inputClassName || ""}`}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={handleKeyDown}
        onFocus={() => {
          if (query.trim().length >= MIN_QUERY_LENGTH) setIsOpen(true);
        }}
        onBlur={() => {
          window.setTimeout(() => setIsOpen(false), 150);
        }}
      />

      {showDropdown && (
        <div
          className={
            mobileDropdown
              ? "absolute left-1/2 right-auto top-full z-[80] mt-2 w-[calc(100vw-1.5rem)] max-w-[360px] -translate-x-1/2 overflow-hidden rounded-2xl border border-border bg-popover/95 p-1.5 text-popover-foreground shadow-[0_24px_64px_-16px_rgba(0,0,0,0.8)] backdrop-blur-xl animate-in fade-in-0 slide-in-from-top-1 duration-200"
              : "absolute right-0 top-full z-[80] mt-2 w-[min(380px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-border bg-popover/95 p-1.5 text-popover-foreground shadow-[0_24px_64px_-16px_rgba(0,0,0,0.8)] backdrop-blur-xl animate-in fade-in-0 slide-in-from-top-1 duration-200"
          }
        >
          {isLoading && (
            <div className="flex items-center gap-2 px-3 py-4 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Searching…
            </div>
          )}

          {!isLoading && hasError && (
            <p className="px-3 py-4 text-xs text-muted-foreground">
              Suggestions are unavailable. Press Enter to search instead.
            </p>
          )}

          {!isLoading && !hasError && suggestions.length === 0 && (
            <p className="px-3 py-4 text-xs text-muted-foreground">
              No movies or shows found.
            </p>
          )}

          {!isLoading && !hasError && suggestions.length > 0 && (
            <ul id="search-suggestions" role="listbox" aria-label="Search suggestions">
              {suggestions.map((suggestion, index) => (
                <li key={`${suggestion.mediaType}-${suggestion.id}`}>
                  <button
                    id={`search-suggestion-${index}`}
                    type="button"
                    role="option"
                    aria-selected={activeIndex === index}
                    className={`flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left transition-colors duration-150 ${
                      activeIndex === index
                        ? "bg-accent"
                        : "hover:bg-accent/70"
                    }`}
                    onMouseDown={(event) => {
                      event.preventDefault();
                      navigateToSuggestion(suggestion);
                    }}
                  >
                    {suggestion.posterPath ? (
                      <Image
                        src={getImagePath(suggestion.posterPath, false, "w185")}
                        alt=""
                        width={32}
                        height={48}
                        className="h-12 w-8 shrink-0 rounded-md object-cover"
                      />
                    ) : (
                      <span className="flex h-12 w-8 shrink-0 items-center justify-center rounded-md bg-secondary text-[10px] text-muted-foreground">
                        N/A
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-foreground">
                        {suggestion.title}
                      </span>
                      <span className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                        <span>{suggestion.mediaType === "tv" ? "Series" : "Movie"}</span>
                        {suggestion.voteAverage > 0 && (
                          <span className="flex items-center gap-1 font-mono text-[11px] text-rating">
                            <Star className="h-2.5 w-2.5 fill-current" />
                            {suggestion.voteAverage.toFixed(1)}
                          </span>
                        )}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </form>
  );
}

export default SearchInput;
