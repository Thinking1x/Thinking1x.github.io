import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

// Next.js 16 renamed Middleware to Proxy. This redirects locale-less URLs
// (e.g. `/` → `/vi`) using the saved cookie, then Accept-Language, then the default.
export default createMiddleware(routing);

export const config = {
  // Skip API routes, Next internals, Vercel internals and any file with an extension.
  matcher: "/((?!api|trpc|_next|_vercel|.*\\..*).*)",
};
