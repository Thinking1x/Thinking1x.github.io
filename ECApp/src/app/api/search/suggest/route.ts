import { getSuggestions } from "@/lib/catalog/repository";

/**
 * Autocomplete for the header search box: GET /api/search/suggest?q=rtx
 * Locale-independent: product names are untranslated and the client renders
 * category labels from its own messages.
 */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q")?.trim().slice(0, 100) ?? "";
  const suggestions = await getSuggestions(q);
  return Response.json(suggestions, {
    headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" },
  });
}
