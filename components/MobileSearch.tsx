"use client";

import { useState } from "react";
import { Search, X } from "lucide-react";
import SearchInput from "./SearchInput";

function MobileSearch() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={isOpen ? "Close search" : "Open search"}
        aria-expanded={isOpen}
        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        onClick={() => setIsOpen((open) => !open)}
      >
        {isOpen ? <X className="h-[18px] w-[18px]" /> : <Search className="h-[18px] w-[18px]" />}
      </button>

      {isOpen && (
        <div className="fixed left-1/2 top-[4.5rem] z-[70] w-[calc(100vw-1.5rem)] max-w-[360px] -translate-x-1/2 rounded-2xl border border-border bg-popover/95 p-2 text-popover-foreground shadow-[0_24px_64px_-16px_rgba(0,0,0,0.8)] backdrop-blur-xl animate-in fade-in-0 slide-in-from-top-1 duration-200">
          <div className="relative">
            <SearchInput
              autoFocus
              inputClassName="pr-10"
              mobileDropdown
              onEscape={() => setIsOpen(false)}
              onNavigate={() => setIsOpen(false)}
            />
            <button
              type="button"
              aria-label="Close search"
              className="absolute right-1 top-1/2 z-[90] inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              onClick={() => setIsOpen(false)}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default MobileSearch;
