"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/** Header link that marks the current section with the brand's amber dot. */
export function NavLink({ href, children, match }: { href: string; children: React.ReactNode; match?: string }) {
  const pathname = usePathname();
  const prefix = match ?? href;
  const active = prefix !== "/" && (pathname === prefix || pathname.startsWith(`${prefix}/`));

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative px-1 py-2 text-sm transition-colors duration-200",
        active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
      <span
        aria-hidden="true"
        className={cn(
          "absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-signal transition-all duration-300 ease-out",
          active ? "scale-100 opacity-100" : "scale-0 opacity-0",
        )}
      />
    </Link>
  );
}
