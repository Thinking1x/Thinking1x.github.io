/**
 * Accent-insensitive search for Vietnamese and English. Shoppers often type
 * without diacritics ("card do hoa") or without spaces ("rtx5070"); both must match.
 */

/** Lowercase, strip diacritics (incl. đ → d) and collapse punctuation to spaces. */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function tokenize(query: string): string[] {
  return normalize(query).split(" ").filter(Boolean);
}

export type SearchField = { text: string; weight: number };

type IndexedField = { normal: string; compact: string; weight: number };

export type SearchDocument = { fields: IndexedField[]; name: string };

export function indexDocument(name: string, fields: SearchField[]): SearchDocument {
  return {
    name: normalize(name),
    fields: fields.map(({ text, weight }) => {
      const normal = normalize(text);
      return { normal, compact: normal.replace(/ /g, ""), weight };
    }),
  };
}

/**
 * Tokens match the start of a word ("thoai" → "thoai", not "dienthoai…"). Longer
 * tokens may also match anywhere in the space-less text, so "rtx5070" and
 * "9800x3d" find "RTX 5070" and "9800X3D". Plain substring matching is too noisy
 * for Vietnamese without diacritics, where short syllables collide constantly.
 */
function matchesField(field: IndexedField, token: string): boolean {
  if (field.normal.startsWith(token) || field.normal.includes(` ${token}`)) return true;
  return token.length >= 4 && /\d/.test(token) && field.compact.includes(token);
}

/** Drop results scoring below this share of the best match (filters incidental hits). */
export const RELEVANCE_CUTOFF = 0.4;

/**
 * Scores a document against query tokens. Every token must match some field
 * (AND semantics); returns 0 when any token is missing. Higher is better.
 */
export function scoreDocument(doc: SearchDocument, tokens: string[]): number {
  if (tokens.length === 0) return 0;
  let score = 0;
  for (const token of tokens) {
    let best = 0;
    for (const field of doc.fields) {
      if (field.weight <= best) continue;
      if (matchesField(field, token)) best = field.weight;
    }
    if (best === 0) return 0;
    score += best;
  }
  // Prefer names that start with the query, then names containing it verbatim.
  const phrase = tokens.join(" ");
  if (doc.name.startsWith(phrase)) score += 6;
  else if (doc.name.includes(phrase)) score += 3;
  return score;
}
