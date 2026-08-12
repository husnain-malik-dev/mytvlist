import { clerkMiddleware } from "@clerk/nextjs/server";

export default clerkMiddleware({
  contentSecurityPolicy: {
    strict: true,
    reportOnly: process.env.CSP_REPORT_ONLY === "true",
    directives: {
      "img-src": ["'self'", "data:", "blob:", "https://image.tmdb.org", "https://img.clerk.com", "https://utfs.io", "https://*.ufs.sh"],
      "connect-src": ["'self'", "https://api.themoviedb.org", "https://*.clerk.accounts.dev", "https://*.clerk.com", "https://*.uploadthing.com", "https://*.ufs.sh"],
      "frame-src": ["'self'", "https://*.clerk.accounts.dev", "https://*.clerk.com"],
      "frame-ancestors": ["'none'"],
      "object-src": ["'none'"],
      "base-uri": ["'self'"],
      "form-action": ["'self'", "https://*.clerk.accounts.dev", "https://*.clerk.com"],
    },
  },
});

export const config = {
  matcher: ["/((?!.*\\..*|_next).*)", "/", "/(api|trpc)(.*)"],
};
