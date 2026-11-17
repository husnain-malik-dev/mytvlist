import Link from "next/link";
import { Menu } from "lucide-react";
import { SignInButton, Show, UserButton } from "@clerk/nextjs";
import { currentUser } from "@clerk/nextjs/server";
import GenreDropdown from "./GenreDropdown";
import { Logo } from "./Logo";
import MobileSearch from "./MobileSearch";
import { NavLink } from "./NavLink";
import SearchInput from "./SearchInput";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

async function Header() {
  const user = await currentUser();
  const profileIdentifier = user ? encodeURIComponent(user.username || user.id) : "";
  const listHref = profileIdentifier ? `/my-list/${profileIdentifier}` : "/sign-in";
  const upNextHref = user ? "/up-next" : `/sign-in?redirect_url=${encodeURIComponent("/up-next")}`;

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-border/60 bg-background/70 backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="My TV List home" className="shrink-0 rounded-lg transition-opacity hover:opacity-80">
          <Logo />
        </Link>

        <nav aria-label="Main" className="flex items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-5 md:flex">
            <NavLink href={upNextHref} match="/up-next">Up next</NavLink>
            <NavLink href={listHref} match="/my-list">My list</NavLink>
            <NavLink href="/forums">Forums</NavLink>
            <GenreDropdown />
          </div>

          <div className="ml-3 hidden w-44 transition-[width] duration-300 ease-out focus-within:w-72 md:block lg:w-52 lg:focus-within:w-80">
            <SearchInput />
          </div>

          <div className="md:hidden">
            <MobileSearch />
          </div>
          <div className="md:hidden">
            <MobileMenu listHref={listHref} upNextHref={upNextHref} />
          </div>

          <Show when="signed-out">
            <SignInButton>
              <Button size="sm" className="ml-1">Sign in</Button>
            </SignInButton>
          </Show>

          <Show when="signed-in">
            <div className="ml-1 flex h-8 w-8 items-center justify-center">
              <UserButton />
            </div>
          </Show>
        </nav>
      </div>
    </header>
  );
}

export default Header;

function MobileMenu({ listHref, upNextHref }: { listHref: string; upNextHref: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Open navigation menu"
        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
      >
        <Menu className="h-[18px] w-[18px]" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-48">
        <DropdownMenuItem asChild>
          <Link href={upNextHref}>Up next</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={listHref}>My list</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/forums">Forums</Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
