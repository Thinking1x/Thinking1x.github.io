import { notFound } from "next/navigation";

// This segment always 404s, so there is nothing to validate for instant
// navigation. Without this, every link to a not-yet-built page raised
// "Could not validate `instant`" in the dev overlay.
export const instant = false;

// Catches unknown paths under /[locale] so they render the localized not-found page.
export default function CatchAll() {
  notFound();
}
