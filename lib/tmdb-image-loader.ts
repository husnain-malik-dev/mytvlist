/**
 * next/image loaders that let TMDB's CDN serve the right size directly.
 *
 * Next's optimizer would otherwise fetch one fixed TMDB size (e.g. w1280)
 * and stretch it across a 1920px (or 3840 device-pixel) hero, which looks
 * soft. These map the width the browser asks for to the smallest TMDB size
 * that is at least that wide, falling back to the original.
 * No imports, so it can be unit-tested.
 */

type LoaderProps = { src: string; width: number; quality?: number };

const TMDB_BASE = "https://image.tmdb.org/t/p";

/** TMDB's published sizes, smallest first. */
export const BACKDROP_SIZES = [300, 780, 1280] as const;
export const POSTER_SIZES = [92, 154, 185, 342, 500, 780] as const;

export function pickTmdbSize(width: number, sizes: readonly number[]): string {
  const match = sizes.find((size) => size >= width);
  return match ? `w${match}` : "original";
}

function tmdbUrl(src: string, size: string) {
  // Accept a bare TMDB path ("/abc.jpg") or an already-built TMDB URL.
  const path = src.startsWith(TMDB_BASE) ? src.replace(/^https:\/\/image\.tmdb\.org\/t\/p\/[^/]+/, "") : src;
  return `${TMDB_BASE}/${size}/${path.replace(/^\/+/, "")}`;
}

export function tmdbBackdropLoader({ src, width }: LoaderProps) {
  return tmdbUrl(src, pickTmdbSize(width, BACKDROP_SIZES));
}

export function tmdbPosterLoader({ src, width }: LoaderProps) {
  return tmdbUrl(src, pickTmdbSize(width, POSTER_SIZES));
}
