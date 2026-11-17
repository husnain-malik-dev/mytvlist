"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, House, MessagesSquare, PlayCircle, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type Tab = { href: string; label: string; icon: LucideIcon; match: string };

/**
 * Phone navigation: a fixed bottom bar, reachable by thumb, with the current
 * section marked by the brand's amber dot (same idea as NavLink on desktop).
 */
export default function MobileTabBar({ listHref, upNextHref }: { listHref: string; upNextHref: string }) {
  const pathname = usePathname();
  const tabs: Tab[] = [
    { href: "/", label: "Home", icon: House, match: "/" },
    { href: upNextHref, label: "Up next", icon: PlayCircle, match: "/up-next" },
    { href: listHref, label: "My list", icon: Bookmark, match: "/my-list" },
    { href: "/forums", label: "Forums", icon: MessagesSquare, match: "/forums" },
  ];

  const isActive = (match: string) =>
    match === "/" ? pathname === "/" : pathname === match || pathname.startsWith(`${match}/`);

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-background/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl backdrop-saturate-150 md:hidden"
    >
      <ul className="mx-auto grid h-16 max-w-md grid-cols-4">
        {tabs.map(({ href, label, icon: Icon, match }) => {
          const active = isActive(match);
          return (
            <li key={label}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-full flex-col items-center justify-center gap-1 text-[11px] transition-colors active:scale-[0.96]",
                  active ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.25 : 1.75} aria-hidden="true" />
                {label}
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-1.5 h-1 w-1 rounded-full bg-signal transition-[opacity,transform] duration-300",
                    active ? "scale-100 opacity-100" : "scale-0 opacity-0",
                  )}
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
