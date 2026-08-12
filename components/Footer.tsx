import Link from "next/link";

const footerLinks = [
  { href: "/terms-of-use", label: "Terms of Use" },
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/about", label: "About" },
  { href: "/blog", label: "Blog" },
  { href: "/faq", label: "FAQ" },
];

const Footer = () => {
  return (
    <footer className="border-t border-border/70 bg-card/40 py-12 text-muted-foreground">
      <div className="mx-auto max-w-6xl px-4 text-center sm:px-6">
        <nav
          aria-label="Footer navigation"
          className="mb-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs font-bold uppercase tracking-widest"
        >
          {footerLinks.map((item) => (
            <Link key={item.href} href={item.href} className="transition-colors hover:text-primary">
              {item.label}
            </Link>
          ))}
        </nav>
        <p className="mx-auto max-w-2xl text-sm leading-6">
          Welcome to MY TV LIST, your destination for discovering stories,
          tracking what you watch, and finding your next favorite movie or show.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
