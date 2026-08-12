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
        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border/80 text-muted-foreground transition-colors hover:text-foreground"
        onClick={() => setIsOpen((open) => !open)}
      >
        {isOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
      </button>

      {isOpen && (
        <div className="fixed left-1/2 top-[4.75rem] z-[70] w-[calc(100vw-1.5rem)] max-w-[340px] -translate-x-1/2 rounded-2xl border border-border bg-popover/95 p-2 text-popover-foreground shadow-2xl shadow-black/30 backdrop-blur-xl">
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
