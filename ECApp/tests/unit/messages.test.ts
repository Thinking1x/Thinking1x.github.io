import { describe, expect, it } from "vitest";
import { categories } from "@/config/categories";
import { routing } from "@/i18n/routing";
import en from "../../messages/en.json";
import vi from "../../messages/vi.json";

type Tree = { [key: string]: string | Tree };

const dictionaries: Record<string, Tree> = { vi, en };

/** Flattens nested messages into dot paths: { nav: { home } } → ["nav.home"]. */
function keys(tree: Tree, prefix = ""): string[] {
  return Object.entries(tree).flatMap(([k, v]) =>
    typeof v === "string" ? [`${prefix}${k}`] : keys(v, `${prefix}${k}.`),
  );
}

function placeholders(message: string): string[] {
  return [...message.matchAll(/\{(\w+)/g)].map((m) => m[1]).sort();
}

function lookup(tree: Tree, path: string): string {
  return path.split(".").reduce<string | Tree>((node, k) => (node as Tree)[k], tree) as string;
}

describe("translation dictionaries", () => {
  it("exist for every configured locale", () => {
    expect(Object.keys(dictionaries).sort()).toEqual([...routing.locales].sort());
  });

  it("have identical keys in every locale", () => {
    const reference = keys(vi).sort();
    for (const [locale, tree] of Object.entries(dictionaries)) {
      expect(keys(tree).sort(), `keys differ in ${locale}.json`).toEqual(reference);
    }
  });

  it("use the same ICU placeholders in every locale", () => {
    for (const path of keys(vi)) {
      const expected = placeholders(lookup(vi, path));
      for (const [locale, tree] of Object.entries(dictionaries)) {
        expect(placeholders(lookup(tree, path)), `${locale}: ${path}`).toEqual(expected);
      }
    }
  });

  it("have no empty strings", () => {
    for (const [locale, tree] of Object.entries(dictionaries)) {
      for (const path of keys(tree)) {
        expect(lookup(tree, path).trim(), `${locale}: ${path}`).not.toBe("");
      }
    }
  });

  it("name every configured category", () => {
    for (const { key } of categories) {
      expect(vi.categories).toHaveProperty(key);
    }
  });
});
