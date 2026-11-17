import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Geist, Geist_Mono } from "next/font/google";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ClerkProvider } from "@clerk/nextjs";
import { clerkAppearance } from "@/lib/clerk-appearance";
import { Toaster } from "@/components/ui/toaster"
import { getAppUrl } from "@/lib/env";


export const metadata: Metadata = {
  metadataBase: new URL(getAppUrl()),
  title: { default: "My TV List", template: "%s · My TV List" },
  description: "Your personal TV and movie tracking platform with community forums",
  applicationName: "My TV List",
  openGraph: {
    type: "website",
    siteName: "My TV List",
    title: "My TV List",
    description: "Discover movies and TV shows, build a watchlist, and join community discussions.",
    url: "/",
  },
  twitter: {
    card: "summary",
    title: "My TV List",
    description: "Discover movies and TV shows, build a watchlist, and join community discussions.",
  },
  icons: {
    icon: [
      { url: "/my-tv-list-favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-32.png", type: "image/png", sizes: "32x32" },
    ],
    shortcut: [{ url: "/my-tv-list-favicon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#0A0A0B",
  colorScheme: "dark",
};

// Geist: a neutral, Apple-like grotesque that renders the same on every OS.
const sans = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

// Used sparingly for numbers: years, runtimes, scores, counts.
const mono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider appearance={clerkAppearance}>
      {/* Browser extensions (e.g. ColorZilla) add attributes to <html>/<body> before
          React loads; this ignores those two tags only, not the page inside. */}
      <html lang="en" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
        <body className="min-h-screen overflow-x-clip bg-background pb-[calc(4rem+env(safe-area-inset-bottom))] font-sans text-[15px] text-foreground md:pb-0" suppressHydrationWarning>
          <Header />
          {/* Each page renders its own main landmark element. */}
          {children}
          <Toaster />
          <Footer />
        </body>
      </html>
    </ClerkProvider>
  );
}
