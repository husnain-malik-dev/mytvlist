import Link from "next/link";
import { ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
      <DropdownMenuTrigger className="group inline-flex items-center gap-1 px-1 py-2 text-sm text-muted-foreground outline-none transition-colors hover:text-foreground data-[state=open]:text-foreground">
        Genres
        <ChevronDown className="h-3.5 w-3.5 transition-transform duration-300 ease-out group-data-[state=open]:rotate-180" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" sideOffset={10} className="w-[340px] p-2">
        <DropdownMenuLabel>Movie genres</DropdownMenuLabel>
        <div className="grid grid-cols-2 gap-0.5">
          {genres.map((genre) => (
            <DropdownMenuItem key={genre.id} asChild className="cursor-pointer">
              <Link href={`/genre/${genre.id}`}>{genre.name}</Link>
            </DropdownMenuItem>
          ))}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default GenreDropdown;
