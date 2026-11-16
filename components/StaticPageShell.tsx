import type { ReactNode } from "react";

type StaticPageShellProps = {
  eyebrow: string;
  title: string;
  description: string;
  lastUpdated?: string;
  children: ReactNode;
};

/** Reading layout for About, FAQ, Blog and the legal pages. */
export function StaticPageShell({ eyebrow, title, description, lastUpdated, children }: StaticPageShellProps) {
  return (
    <main className="min-h-screen bg-background pb-24 pt-16">
      <div className="mx-auto max-w-[760px] px-5 sm:px-6">
        <header className="pb-10 pt-14 sm:pt-20">
          <p className="text-[13px] text-muted-foreground">{eyebrow}</p>
          <h1 className="mt-3 text-4xl font-semibold leading-[1.08] tracking-[-0.03em] text-foreground sm:text-5xl">
            {title}
          </h1>
          <p className="mt-5 text-[17px] leading-relaxed text-muted-foreground">{description}</p>
          {lastUpdated && <p className="mt-6 font-mono text-xs text-muted-foreground/70">Last updated {lastUpdated}</p>}
        </header>
        <div className="h-px bg-border" />
        <article className="w-full py-10 sm:py-12">{children}</article>
      </div>
    </main>
  );
}

export function ContentSection({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="text-xl font-semibold tracking-tight text-foreground">{title}</h2>
      <div className="mt-3 space-y-4 text-[15px] leading-7 text-muted-foreground [&_li_a]:text-foreground [&_li_a]:underline [&_li_a]:decoration-foreground/25 [&_li_a]:underline-offset-4 [&_p_a]:text-foreground [&_p_a]:underline [&_p_a]:decoration-foreground/25 [&_p_a]:underline-offset-4 [&_p_a]:transition-colors hover:[&_p_a]:decoration-foreground [&_strong]:font-medium [&_strong]:text-foreground">
        {children}
      </div>
    </section>
  );
}

export function ContentCallout({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card px-5 py-4 text-[15px] leading-7 text-foreground/80 [&_a]:text-foreground [&_a]:underline [&_a]:decoration-foreground/25 [&_a]:underline-offset-4">
      {children}
    </div>
  );
}

export function ContentList({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-2 pl-5 marker:text-muted-foreground/50">{children}</ul>;
}
