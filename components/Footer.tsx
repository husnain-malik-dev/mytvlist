import Link from "next/link";
import { getSupportEmail } from "@/lib/env";

const footerLinks = [
  { href: "/terms-of-use", label: "Terms of Use" },
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/about", label: "About" },
  { href: "/blog", label: "Blog" },
  { href: "/faq", label: "FAQ" },
];

const Footer = () => {
  const supportEmail = getSupportEmail();
  return (
    <footer className="border-t border-border/70 bg-card/40 py-10 text-muted-foreground sm:py-12">
      <div className="mx-auto max-w-6xl px-5 text-center sm:px-6">
        <nav
          aria-label="Footer navigation"
          className="mx-auto mb-7 grid max-w-xs grid-cols-2 gap-x-5 gap-y-3 text-[11px] font-bold uppercase tracking-[0.12em] sm:mb-6 sm:flex sm:max-w-none sm:flex-wrap sm:justify-center sm:gap-x-6 sm:gap-y-2 sm:text-xs sm:tracking-widest"
        >
          {footerLinks.map((item, index) => (
            <Link
              key={item.href}
              href={item.href}
              className={`py-1 transition-colors hover:text-primary ${
                index === footerLinks.length - 1
                  ? "col-span-2 justify-self-center sm:col-auto sm:justify-self-auto"
                  : ""
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <p className="mx-auto max-w-[19rem] text-sm leading-6 sm:max-w-2xl">
          Welcome to MY TV LIST, your destination for discovering stories,
          tracking what you watch, and finding your next favorite movie or show.
        </p>
        {supportEmail && <a href={`mailto:${supportEmail}`} className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">Contact support</a>}
      </div>
    </footer>
  );
};

export default Footer;
