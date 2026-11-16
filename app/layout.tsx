import type { Metadata } from "next";
import "./globals.css";
import { Inter } from "next/font/google";
import { ThemeProvider } from "@/components/ThemeProvider";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ClerkProvider } from "@clerk/nextjs";
import { clerkAppearance } from "@/lib/clerk-appearance";
import { Toaster } from "@/components/ui/toaster"
import { getAppUrl } from "@/lib/env";


export const metadata: Metadata = {
  metadataBase: new URL(getAppUrl()),
  title: { default: "MY TV LIST", template: "%s | MY TV LIST" },
  description: "Your personal TV and movie tracking platform with community forums",
  applicationName: "MY TV LIST",
  openGraph: {
    type: "website",
    siteName: "MY TV LIST",
    title: "MY TV LIST",
    description: "Discover movies and TV shows, build a watchlist, and join community discussions.",
    url: "/",
  },
  twitter: {
    card: "summary",
    title: "MY TV LIST",
    description: "Discover movies and TV shows, build a watchlist, and join community discussions.",
  },
  icons: {
    icon: [{ url: "/my-tv-list-favicon.svg", type: "image/svg+xml" }],
    shortcut: [{ url: "/my-tv-list-favicon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/my-tv-list-favicon.svg", type: "image/svg+xml" }],
  },
};

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider appearance={clerkAppearance}>
      <html lang="en" suppressHydrationWarning>
        <body className={`${inter.variable} min-h-screen bg-background font-sans text-foreground antialiased`}>
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem
            disableTransitionOnChange
          >
            <Header />
            {/* Each page renders its own main landmark element. */}
            {children}
            <Toaster />
            <Footer />
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
