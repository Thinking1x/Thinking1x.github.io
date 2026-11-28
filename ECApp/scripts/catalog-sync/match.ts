import { normalize } from "../../src/lib/catalog/search.ts";

/**
 * Decides whether a retailer URL (or product title) refers to the same product
 * as one of ours. Deliberately strict: a wrong match would put the wrong price
 * and photo on a product, which is worse than no match. Every rule here exists
 * because of a real false positive — see tests/unit/catalog-sync.test.ts.
 */

/** Words that change the product (and price) — must agree in both directions. */
const VARIANTS = new Set([
  "ti", "super", "xt", "xtx", "pro", "max", "ultra", "plus", "mini", "lite", "neo", "evo", "elite",
  "wifi", "ax", "heatsink", "ddr4", "wireless", "dex", "rapid", "propanel", "shift", "fe", "se",
  // Board-partner product lines: an ASUS Prime card is not an ASUS TUF card.
  "prime", "tuf", "rog", "strix", "dual", "ventus", "shadow", "inspire", "windforce", "eagle",
  "aorus", "pulse", "nitro", "tomahawk", "trio", "suprim", "astral",
]);

/**
 * Mutually exclusive attributes: if our name states one, a listing stating a
 * different one is rejected; a listing stating none is fine.
 */
const EXCLUSIVE_GROUPS = [
  new Set(["bronze", "gold", "platinum", "titanium"]),
  new Set(["xxl", "xl", "medium", "large", "small"]),
];

/** Our name words that retailers routinely omit; they never block a match. */
const GENERIC = new Set([
  "gaming", "rgb", "nvme", "oc", "geforce", "radeon", "core", "full", "modular", "edition",
  "amd", "intel", "the", "and", "with", "black", "white",
  "oled", "qhd", "fhd", "uhd", "ips", "nvme", "ssd", "hdd",
]);

/** Tokens that mark bundles, prebuilt systems or accessories for a product. */
const EXCLUDE = new Set(["pc", "pcap", "combo", "bundle", "op", "cuong"]);

/** Chip families whose model number must agree when both sides mention them. */
const FAMILIES = new Set(["rtx", "gtx", "rx", "i3", "i5", "i7", "i9", "ryzen"]);

export type MatchTarget = {
  name: string;
  brand: string;
  /** Lowercase substrings expected in the URL path; missing ones lower the score. */
  pathHints: string[];
  /** Lowercase substrings that must not appear in the URL path. */
  pathExcludes?: string[];
  brandAliases?: string[];
  /** Product-specific words that mean "a different product". */
  reject?: string[];
};

/**
 * Normalised tokens: "80 plus" (PSU certification) → "80plus", "34 inch" /
 * "13.6 quot" → "34inch" / "136inch", "8g" → "8gb".
 */
export function modelTokens(text: string): string[] {
  return normalize(text)
    .replace(/\b80 plus\b/g, "80plus")
    .replace(/\b(\d+)(?: (\d))? (?:inch|quot)\b/g, (_, whole: string, frac?: string) => `${whole}${frac ?? ""}inch`)
    .split(" ")
    .filter(Boolean)
    .map((t) => t.replace(/^(\d+)g$/, "$1gb"));
}

const CAPACITY = /^\d+(gb|tb)$/;
const UNIT = /^(\d+)(mhz|ghz|hz|w|mm|rpm|inch)$/;
/** Spec values implied by the model code: optional, but a different value with the same unit rejects. */
const SOFT_UNIT = /^(\d+)(ghz|hz|w|mm|rpm|inch)$/;
const hasDigit = (t: string) => /\d/.test(t);

function tokenPresent(token: string, tokens: string[], set: Set<string>): boolean {
  if (set.has(token)) return true;
  // "rtx5070" ↔ "rtx 5070", "lightspeed" ↔ "light speed": joins of 2–3 neighbours.
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i] + (tokens[i + 1] ?? "") === token) return true;
    if (tokens[i] + (tokens[i + 1] ?? "") + (tokens[i + 2] ?? "") === token) return true;
  }
  const unit = token.match(UNIT);
  if (unit && set.has(unit[1])) return true;
  const cl = token.match(/^cl(\d+)$/);
  if (cl && (set.has(`c${cl[1]}`) || set.has(cl[1]))) return true;
  return false;
}

type Profile = {
  required: string[];
  words: string[];
  optional: string[];
  capacities: Set<string>;
  variants: Set<string>;
  exclusive: Set<string>;
  families: Map<string, string>;
};

function families(tokens: string[]): Map<string, string> {
  const map = new Map<string, string>();
  tokens.forEach((t, i) => {
    const next = tokens[i + 1];
    if (FAMILIES.has(t) && next && hasDigit(next)) map.set(t, next);
  });
  return map;
}

function profile(name: string): Profile {
  // Parenthesised text (laptop configs, years, kit layouts) and screen sizes are optional.
  const withSizes = name.replace(/(\d+(?:\.\d+)?)\s*(?:"|inch\b)/gi, "($1 inch)");
  const main = withSizes.replace(/\([^)]*\)/g, " ");
  const inParens = [...withSizes.matchAll(/\(([^)]*)\)/g)].map((m) => m[1]).join(" ");
  const mainTokens = modelTokens(main);
  const parenTokens = modelTokens(inParens);

  // A single letter right after a model number is part of it: "Z890-E", "V2 X".
  const suffixes = mainTokens.filter((t, i) => t.length === 1 && i > 0 && hasDigit(mainTokens[i - 1]));

  return {
    required: [...mainTokens.filter((t) => hasDigit(t) && !CAPACITY.test(t) && !SOFT_UNIT.test(t)), ...suffixes],
    words: mainTokens.filter(
      (t) => !hasDigit(t) && t.length >= 3 && !GENERIC.has(t) && !VARIANTS.has(t) && !EXCLUSIVE_GROUPS.some((g) => g.has(t)),
    ),
    optional: [...mainTokens.filter((t) => CAPACITY.test(t) || SOFT_UNIT.test(t) || GENERIC.has(t)), ...parenTokens],
    capacities: new Set([...mainTokens, ...parenTokens].filter((t) => CAPACITY.test(t))),
    variants: new Set(mainTokens.filter((t) => VARIANTS.has(t))),
    exclusive: new Set(mainTokens.filter((t) => EXCLUSIVE_GROUPS.some((g) => g.has(t)))),
    families: families([...mainTokens, ...parenTokens]),
  };
}

/** GB value of "512gb" / "2tb". */
const gb = (t: string) => Number.parseInt(t, 10) * (t.endsWith("tb") ? 1024 : 1);

/**
 * Storage-sized capacities (≥ 64 GB) must agree exactly: "990 Pro 1TB" never
 * matches a 2TB listing. Memory-sized ones only need to overlap, because phone
 * and laptop URLs often add RAM ("8gb-128gb").
 */
function conflictingCapacity(ours: Set<string>, theirs: string[]): string | null {
  const theirCaps = theirs.filter((t) => CAPACITY.test(t));
  if (ours.size === 0 || theirCaps.length === 0) return null;
  const ourStorage = [...ours].filter((t) => gb(t) >= 64);
  const theirStorage = theirCaps.filter((t) => gb(t) >= 64);
  if (ourStorage.length && theirStorage.length) {
    return theirStorage.find((t) => !ourStorage.includes(t)) ?? null;
  }
  const ourMemory = [...ours].filter((t) => gb(t) < 64);
  const theirMemory = theirCaps.filter((t) => gb(t) < 64);
  if (ourMemory.length && theirMemory.length && !theirMemory.some((t) => ourMemory.includes(t))) {
    return theirMemory[0];
  }
  return null;
}

export type MatchResult = { ok: true; score: number } | { ok: false; reason: string };

/** Compares free text (a URL slug or a product title) against a target. */
export function matchText(target: MatchTarget, text: string, path = ""): MatchResult {
  const p = profile(target.name);
  const tokens = modelTokens(text);
  const set = new Set(tokens);
  const compact = tokens.join("");
  const lowerPath = path.toLowerCase();

  const brands = [target.brand, ...(target.brandAliases ?? [])].map((b) => normalize(b).replace(/ /g, ""));
  if (!brands.some((b) => compact.includes(b))) return { ok: false, reason: "brand missing" };
  if (target.pathExcludes?.some((h) => lowerPath.includes(h))) return { ok: false, reason: "excluded path" };
  if (tokens.some((t) => EXCLUDE.has(t))) return { ok: false, reason: "bundle or system" };
  const rejected = tokens.find((t) => target.reject?.includes(t));
  if (rejected) return { ok: false, reason: `rejected word ${rejected}` };

  for (const t of p.required) if (!tokenPresent(t, tokens, set)) return { ok: false, reason: `missing ${t}` };
  for (const v of p.variants) if (!set.has(v)) return { ok: false, reason: `missing variant ${v}` };
  for (const t of set) if (VARIANTS.has(t) && !p.variants.has(t)) return { ok: false, reason: `extra variant ${t}` };

  for (const group of EXCLUSIVE_GROUPS) {
    const ours = [...group].filter((g) => p.exclusive.has(g));
    const theirs = tokens.filter((t) => group.has(t));
    if (ours.length && theirs.length && !theirs.some((t) => ours.includes(t))) {
      return { ok: false, reason: `${theirs[0]} ≠ ${ours[0]}` };
    }
  }

  // Distinctive words ("Vengeance", "Superlight", "Deathadder"): none may be
  // missing, except one when the name has four or more of them.
  // Brand words were already checked above ("G.Skill" vs "Gskill").
  const brandWords = new Set(modelTokens(target.brand));
  const missingWords = p.words.filter((w) => !brandWords.has(w) && !tokenPresent(w, tokens, set));
  if (missingWords.length > (p.words.length >= 4 ? 1 : 0)) {
    return { ok: false, reason: `missing ${missingWords.join(", ")}` };
  }

  const capacity = conflictingCapacity(p.capacities, tokens);
  if (capacity) return { ok: false, reason: `capacity ${capacity}` };

  for (const t of tokens) {
    const unit = t.match(SOFT_UNIT);
    if (!unit) continue;
    const ours = [...p.optional, ...p.required].filter((o) => o.match(SOFT_UNIT)?.[2] === unit[2]);
    if (ours.length && !ours.includes(t)) return { ok: false, reason: `${t} ≠ ${ours.join("/")}` };
  }

  for (const [family, model] of families(tokens)) {
    const ours = p.families.get(family);
    if (ours && ours !== model) return { ok: false, reason: `${family} ${model} ≠ ${ours}` };
  }

  const weights = [
    ...p.required.map((t) => [t, 3] as const),
    ...p.words.map((t) => [t, 2] as const),
    ...p.optional.map((t) => [t, 1] as const),
  ];
  const total = weights.reduce((s, [, w]) => s + w, 0) || 1;
  const got = weights.reduce((s, [t, w]) => s + (tokenPresent(t, tokens, set) ? w : 0), 0);
  const known = new Set([...p.required, ...p.words, ...p.optional, ...p.variants, ...p.exclusive]);
  const extra = tokens.filter((t) => !known.has(t)).length;
  const hinted = !path || target.pathHints.length === 0 || target.pathHints.some((h) => lowerPath.includes(h));
  const score = got / total - extra * 0.01 - (hinted ? 0 : 0.15);
  return score >= 0.5 ? { ok: true, score } : { ok: false, reason: `low score ${score.toFixed(2)}` };
}

export function slugText(url: string): { text: string; path: string } | null {
  try {
    const path = decodeURIComponent(new URL(url).pathname);
    const slug = path.split("/").filter(Boolean).pop()?.replace(/\.html?$/, "") ?? "";
    return { text: slug.replace(/[-_.]+/g, " "), path };
  } catch {
    return null;
  }
}

/** Ranks sitemap URLs for a target; best first. */
export function rankUrls(target: MatchTarget, urls: string[], limit = 3): { url: string; score: number }[] {
  const results: { url: string; score: number }[] = [];
  for (const url of urls) {
    const slug = slugText(url);
    if (!slug) continue;
    const r = matchText(target, slug.text, slug.path);
    if (r.ok) results.push({ url, score: r.score });
  }
  return results.sort((a, b) => b.score - a.score || a.url.length - b.url.length).slice(0, limit);
}
