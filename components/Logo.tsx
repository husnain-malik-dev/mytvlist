import { cn } from "@/lib/utils";

/**
 * The "dotted i": a dotless i whose dot is the brand's amber on-air light.
 * Sized in em so it scales with whatever font size it sits in.
 */
function DottedI() {
  return (
    <span className="relative inline-block">
      ı
      <span
        aria-hidden="true"
        className="absolute left-1/2 top-[0.04em] h-[0.21em] w-[0.21em] -translate-x-1/2 rounded-full bg-signal"
      />
    </span>
  );
}

/** Wordmark: "mytvlist" in Geist, the i's dot lit amber. */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center text-[19px] font-semibold leading-none tracking-[-0.035em] text-foreground", className)}>
      <span aria-hidden="true">
        mytvl
        <DottedI />
        st
      </span>
      <span className="sr-only">My TV List</span>
    </span>
  );
}

/** Compact mark (the dotted i on its own), matching the favicon. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("h-6 w-6", className)}>
      <rect width="32" height="32" rx="8" className="fill-secondary" />
      <rect x="14" y="13.5" width="4" height="11.5" rx="2" className="fill-foreground" />
      <circle cx="16" cy="8.6" r="2.6" className="fill-signal" />
    </svg>
  );
}
