/**
 * Minimal robots.txt support (RFC 9309): groups by User-agent, merges every group
 * that applies to us, longest-match Allow/Disallow with `*` and `$`, plus the
 * non-standard Crawl-delay and Cloudflare Content-Signal lines.
 */

export type RobotsRules = {
  rules: { allow: boolean; pattern: string }[];
  crawlDelaySeconds?: number;
  contentSignal?: string;
};

export function parseRobots(text: string, userAgentToken: string): RobotsRules {
  const token = userAgentToken.toLowerCase();
  type Group = { agents: string[]; rules: RobotsRules["rules"]; delay?: number; signal?: string };
  const groups: Group[] = [];
  let current: Group | null = null;
  let lastWasAgent = false;

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    if (!line) continue;
    const sep = line.indexOf(":");
    if (sep === -1) continue;
    const key = line.slice(0, sep).trim().toLowerCase();
    const value = line.slice(sep + 1).trim();

    if (key === "user-agent") {
      // Consecutive User-agent lines share one group.
      if (!current || !lastWasAgent) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (!current) continue;
    if (key === "allow" || key === "disallow") {
      // An empty Disallow means "allow everything" and adds no rule.
      if (value) current.rules.push({ allow: key === "allow", pattern: value });
    } else if (key === "crawl-delay") {
      const n = Number(value);
      if (Number.isFinite(n) && n >= 0) current.delay = n;
    } else if (key === "content-signal") {
      current.signal = value;
    }
  }

  const specific = groups.filter((g) => g.agents.some((a) => a !== "*" && token.includes(a)));
  const applicable = specific.length > 0 ? specific : groups.filter((g) => g.agents.includes("*"));

  const delays = applicable.map((g) => g.delay).filter((d): d is number => d !== undefined);
  return {
    rules: applicable.flatMap((g) => g.rules),
    crawlDelaySeconds: delays.length ? Math.max(...delays) : undefined,
    contentSignal: applicable.find((g) => g.signal)?.signal,
  };
}

function patternToRegExp(pattern: string): RegExp {
  const anchored = pattern.endsWith("$");
  const body = (anchored ? pattern.slice(0, -1) : pattern)
    .split("*")
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
    .join(".*");
  return new RegExp(`^${body}${anchored ? "$" : ""}`);
}

/** `pathWithQuery` is e.g. "/products/x?ref=1". */
export function isAllowed(robots: RobotsRules, pathWithQuery: string): boolean {
  let best: { allow: boolean; length: number } | null = null;
  for (const rule of robots.rules) {
    if (!patternToRegExp(rule.pattern).test(pathWithQuery)) continue;
    const length = rule.pattern.length;
    // Longest match wins; on a tie, Allow wins.
    if (!best || length > best.length || (length === best.length && rule.allow)) {
      best = { allow: rule.allow, length };
    }
  }
  return best ? best.allow : true;
}
