/**
 * Brand settings. "ECApp" is a temporary name — override it with environment
 * variables instead of editing components.
 */
export const siteConfig = {
  name: process.env.NEXT_PUBLIC_BRAND_NAME ?? "ECApp",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  supportPhone: process.env.NEXT_PUBLIC_SUPPORT_PHONE ?? "1900 0000",
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "support@example.com",
} as const;
