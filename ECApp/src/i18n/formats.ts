import type { Formats } from "next-intl";

/**
 * Shared number/date formats. VND is the transaction currency in every locale;
 * only the separators and symbol position change (vi: 1.990.000 ₫, en: ₫1,990,000).
 */
export const formats = {
  number: {
    vnd: {
      style: "currency",
      currency: "VND",
      maximumFractionDigits: 0,
    },
    usdEstimate: {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    },
    percent: {
      style: "percent",
      maximumFractionDigits: 0,
    },
  },
  dateTime: {
    short: {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    },
    long: {
      day: "numeric",
      month: "long",
      year: "numeric",
    },
  },
} satisfies Formats;
