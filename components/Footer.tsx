import React from "react";
import {
  FaFacebookF,
  FaInstagram,
  FaTwitter,
  FaLinkedin,
} from "react-icons/fa";

const Footer = () => {
  return (
    <footer className="border-t border-border/70 bg-card/40 py-12 text-muted-foreground">
      <div className="mx-auto max-w-6xl px-4 text-center sm:px-6">
        <div className="mb-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs font-bold uppercase tracking-widest">
          {["Terms Of Use", "Privacy Policy", "About", "Blog", "FAQ"].map((item) => (
            <a key={item} href="#" className="transition-colors hover:text-primary">
              {item}
            </a>
          ))}
        </div>
        <p className="mx-auto mb-7 max-w-2xl text-sm leading-6">
          Welcome to MY TV LIST, your destination for discovering stories,
          tracking what you watch, and finding your next favorite movie or show.
        </p>
        <div className="flex justify-center gap-3">
          {[FaFacebookF, FaInstagram, FaTwitter, FaLinkedin].map((Icon, index) => (
            <a
              key={index}
              href="#"
              aria-label="Social media"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-secondary/70 text-muted-foreground transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
            >
              <Icon className="h-3.5 w-3.5" />
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
};

export default Footer;
