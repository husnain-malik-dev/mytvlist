"use client";

import Link from "next/link";
import { Check, ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type SortOption = { value: string; label: string; href: string };

export default function ListSortMenu({ options, current }: { options: SortOption[]; current: string }) {
  const active = options.find((option) => option.value === current) ?? options[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="group inline-flex h-8 min-w-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[13px] sm:px-3 text-muted-foreground outline-none transition-colors hover:bg-secondary hover:text-foreground data-[state=open]:bg-secondary data-[state=open]:text-foreground">
        <span className="hidden sm:inline">Sort:</span>
        <span className="truncate text-foreground">{active.label}</span>
        <ChevronDown className="h-3.5 w-3.5 transition-transform duration-300 ease-out group-data-[state=open]:rotate-180" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={6} className="w-48">
        {options.map((option) => (
          <DropdownMenuItem key={option.value} asChild className="cursor-pointer justify-between">
            <Link href={option.href} aria-current={option.value === current ? "true" : undefined}>
              {option.label}
              {option.value === current && <Check className="h-3.5 w-3.5 text-muted-foreground" />}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
