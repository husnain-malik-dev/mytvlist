import type { Metadata } from "next";
import "./globals.css";
import { Inter } from "next/font/google";
import { ThemeProvider } from "@/components/ThemeProvider";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import {
  ClerkProvider,
} from "@clerk/nextjs";
import { Toaster } from "@/components/ui/toaster"
import { getAppUrl } from "@/lib/env";


export const metadata: Metadata = {
  metadataBase: new URL(getAppUrl()),
  title: { default: "MY TV LIST", template: "%s | MY TV LIST" },
  description: "Your personal TV and movie tracking platform with community forums",
  applicationName: "MY TV LIST",
  alternates: { canonical: "/" },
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

const clerkAppearance = {
  variables: {
    colorPrimary: "#f0b900",
    colorTextOnPrimaryBackground: "#0d0f17",
    colorBackground: "#11131c",
    colorInputBackground: "#151823",
    colorInputText: "#f4f5f7",
    colorText: "#f4f5f7",
    colorTextSecondary: "#9da3b3",
    colorNeutral: "#9da3b3",
    colorDanger: "#ef6b73",
    colorSuccess: "#49c58a",
    colorWarning: "#f0b900",
    colorShimmer: "rgba(255, 255, 255, 0.12)",
    fontFamily: "var(--font-inter), sans-serif",
    fontFamilyButtons: "var(--font-inter), sans-serif",
    borderRadius: "0.75rem",
  },
  elements: {
    card: "bg-[#11131c] border border-white/[0.08] shadow-2xl",
    modalContent: "bg-[#11131c]",
    userButtonPopoverCard: "bg-[#11131c] border border-white/[0.08] shadow-2xl",
    userButtonPopoverMain: "bg-[#11131c]",
    userButtonPopoverActionButton: "text-[#e8ebf2] hover:bg-white/[0.06]",
    userButtonPopoverActionButtonIconBox: "text-[#9da3b3]",
    userButtonPopoverActionButtonIcon: "text-[#9da3b3]",
    userButtonPopoverFooter: "bg-[#0d0f17] border-t border-white/[0.08]",
    userButtonPopoverFooterPagesLink: "text-[#f0b900] hover:text-[#ffc928]",
    userPreviewMainIdentifier: "text-[#f4f5f7]",
    userPreviewSecondaryIdentifier: "text-[#9da3b3]",
    headerTitle: "text-[#f4f5f7]",
    headerSubtitle: "text-[#9da3b3]",
    formFieldLabel: "text-[#d7dbe5]",
    formFieldInput: "bg-[#151823] border-white/[0.12] text-[#f4f5f7]",
    formButtonPrimary: "bg-[#f0b900] text-[#0d0f17] hover:bg-[#ffc928]",
    socialButtonsBlockButton: "bg-[#151823] border-white/[0.12] text-[#f4f5f7] hover:bg-[#1b1f2c]",
    socialButtonsBlockButtonText: "text-[#f4f5f7]",
    footerActionText: "text-[#9da3b3]",
    footerActionLink: "text-[#f0b900] hover:text-[#ffc928]",
    identityPreviewEditButton: "text-[#f0b900] hover:text-[#ffc928]",
    otpCodeFieldInput: "bg-[#151823] border-white/[0.12] text-[#f4f5f7]",
  },
};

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
            <main>
              {children}
            </main>
            <Toaster />
            <Footer />
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
