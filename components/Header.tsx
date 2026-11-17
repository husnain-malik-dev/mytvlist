import Link from "next/link";
import { SignInButton, Show, UserButton } from "@clerk/nextjs";
import { currentUser } from "@clerk/nextjs/server";
import GenreDropdown from "./GenreDropdown";
import { Logo } from "./Logo";
import MobileSearch from "./MobileSearch";
import MobileTabBar from "./MobileTabBar";
import { NavLink } from "./NavLink";
import SearchInput from "./SearchInput";
import { Button } from "./ui/button";

async function Header() {
  const user = await currentUser();
  const profileIdentifier = user ? encodeURIComponent(user.username || user.id) : "";
  const listHref = profileIdentifier ? `/my-list/${profileIdentifier}` : "/sign-in";
  const upNextHref = user ? "/up-next" : `/sign-in?redirect_url=${encodeURIComponent("/up-next")}`;

  return (
    <>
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
    <MobileTabBar listHref={listHref} upNextHref={upNextHref} />
    </>
  );
}

export default Header;
