import Link from "next/link";
import { getSupportEmail } from "@/lib/env";
import { LogoMark } from "./Logo";

const footerLinks = [
  { href: "/about", label: "About" },
  { href: "/blog", label: "Blog" },
  { href: "/faq", label: "FAQ" },
  { href: "/privacy-policy", label: "Privacy" },
  { href: "/terms-of-use", label: "Terms" },
];

const Footer = () => {
  const supportEmail = getSupportEmail();
  return (
    <footer className="border-t border-border/60">
      <div className="mx-auto flex max-w-[1320px] flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="flex items-center gap-3 text-muted-foreground">
          <LogoMark className="h-6 w-6" />
          <p className="text-[13px]">
            Track what you watch. Movie and TV data from{" "}
            <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer" className="text-foreground/80 transition-colors hover:text-foreground">
              TMDB
            </a>
            .
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-muted-foreground">
          {footerLinks.map((item) => (
            <Link key={item.href} href={item.href} className="transition-colors hover:text-foreground">
              {item.label}
            </Link>
          ))}
          {supportEmail && (
            <a href={`mailto:${supportEmail}`} className="transition-colors hover:text-foreground">
              Contact
            </a>
          )}
        </nav>
      </div>
    </footer>
  );
};

export default Footer;
