import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { getMovieGenres } from "@/lib/getMovies";

async function GenreDropdown() {
  let genres: Awaited<ReturnType<typeof getMovieGenres>> = [];

  try {
    genres = await getMovieGenres();
  } catch {
    // Already logged by the TMDB client; render the menu without genres.
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center text-muted-foreground transition-colors hover:text-foreground">
        Genre <ChevronDown className="ml-1 h-3.5 w-3.5" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="max-h-80 overflow-y-auto">
        <DropdownMenuLabel>Movie genres</DropdownMenuLabel>
        <DropdownMenuSeparator />

        {genres.map((genre) => (
          <DropdownMenuItem className="cursor-pointer" key={genre.id}>
            <Link href={`/genre/${genre.id}`} className="w-full">
              {genre.name}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default GenreDropdown;
