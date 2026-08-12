import Image from "next/image";
import Link from "next/link";
import GenreDropdown from "./GenreDropdown";
import MobileSearch from "./MobileSearch";
import SearchInput from "./SearchInput";
import Logo from "../public/Logo.svg";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Menu } from "lucide-react";
import {
  SignInButton,
  SignedIn,
  SignedOut,
  UserButton,
} from "@clerk/nextjs";
import { currentUser } from "@clerk/nextjs/server";
import { Button } from "./ui/button";

async function Header() {
  const user = await currentUser();
  const profileIdentifier = user
    ? encodeURIComponent(user.username || user.id)
    : "";

  const navigationItems = [
    {
      href: profileIdentifier ? `/my-list/${profileIdentifier}` : "/sign-in",
      label: "TV List",
    },
    { href: "/forums", label: "Forums" },
  ];

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/[0.06] bg-background/75 text-foreground shadow-[0_8px_30px_rgba(0,0,0,0.12)] backdrop-blur-xl">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="flex h-[72px] items-center justify-between gap-4">
          <Link href="/" aria-label="My TV List home" className="shrink-0">
            <Image
              src={Logo}
              width={112}
              height={53}
              alt="My TV List Logo"
              className="h-9 w-auto dark:invert"
              priority
            />
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3 md:gap-5">
            <div className="hidden items-center gap-5 text-sm font-semibold text-muted-foreground md:flex">
              {navigationItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="transition-colors hover:text-foreground"
                >
                  {item.label}
                </Link>
              ))}

              <GenreDropdown />
            </div>

            <div className="hidden w-32 md:block lg:w-56">
              <SearchInput />
            </div>

            <div className="md:hidden">
              <MobileDropdown profileIdentifier={profileIdentifier} />
            </div>

            <div className="md:hidden">
              <MobileSearch />
            </div>

            <SignedOut>
              <SignInButton>
                <Button
                  variant="outline"
                  className="h-9 rounded-full border-border/80 px-4 text-xs font-bold"
                >
                  Sign in
                </Button>
              </SignInButton>
            </SignedOut>

            <SignedIn>
              <UserButton />
            </SignedIn>
          </nav>
        </div>

      </div>
    </header>
  );
}

export default Header;

async function MobileDropdown({
  profileIdentifier,
}: {
  profileIdentifier: string;
}) {
  const mobileItems = [
    {
      href: profileIdentifier ? `/my-list/${profileIdentifier}` : "/sign-in",
      label: "TV List",
    },
    { href: "/forums", label: "Forums" },
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Open navigation menu"
        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border/80 text-muted-foreground transition-colors hover:text-foreground"
      >
        <Menu className="h-4 w-4" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuLabel>Explore</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {mobileItems.map((item) => (
          <DropdownMenuItem key={item.href} className="cursor-pointer">
            <Link href={item.href} className="w-full">
              {item.label}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
