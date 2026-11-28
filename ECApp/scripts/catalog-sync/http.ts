import { isAllowed, parseRobots, type RobotsRules } from "./robots.ts";

/**
 * Polite HTTP client: checks robots.txt before every request, serialises
 * requests per host with a delay of max(robots Crawl-delay, our minimum), retries
 * 429/5xx with backoff, and identifies itself with a generic User-Agent.
 */

export const USER_AGENT =
  "Mozilla/5.0 (compatible; ECAppCatalogSync/0.1; product price reference; respects robots.txt)";
const UA_TOKEN = "ECAppCatalogSync";

type HostState = {
  robots: Promise<RobotsRules | "blocked">;
  queue: Promise<unknown>;
  lastRequestAt: number;
  delayMs: number;
};

const hosts = new Map<string, HostState>();

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class RobotsDisallowed extends Error {}

async function loadRobots(origin: string): Promise<RobotsRules | "blocked"> {
  try {
    const res = await fetch(`${origin}/robots.txt`, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(20_000),
      redirect: "follow",
    });
    // RFC 9309: 4xx → no restrictions; 5xx/unreachable → assume full disallow.
    if (res.status >= 500) return "blocked";
    if (!res.ok) return { rules: [] };
    return parseRobots(await res.text(), UA_TOKEN);
  } catch {
    return "blocked";
  }
}

function hostState(url: URL, minDelayMs: number): HostState {
  let state = hosts.get(url.origin);
  if (!state) {
    state = { robots: loadRobots(url.origin), queue: Promise.resolve(), lastRequestAt: 0, delayMs: minDelayMs };
    hosts.set(url.origin, state);
  }
  return state;
}

export async function robotsInfo(origin: string) {
  const state = hosts.get(origin);
  return state ? state.robots : null;
}

type Options = { minDelayMs?: number; accept?: string; maxBytes?: number };

/** Fetches a URL politely. Throws RobotsDisallowed if robots.txt forbids it. */
export async function politeFetch(href: string, options: Options = {}): Promise<Response> {
  const url = new URL(href);
  const state = hostState(url, options.minDelayMs ?? 3000);
  const robots = await state.robots;
  if (robots === "blocked") throw new RobotsDisallowed(`robots.txt unavailable for ${url.origin}; not crawling`);
  if (!isAllowed(robots, url.pathname + url.search)) throw new RobotsDisallowed(`robots.txt disallows ${href}`);
  state.delayMs = Math.max(state.delayMs, (robots.crawlDelaySeconds ?? 0) * 1000, options.minDelayMs ?? 0);

  // Chain onto the host's queue so requests to one host never overlap.
  const run = state.queue.then(async () => {
    for (let attempt = 0; ; attempt++) {
      const wait = state.lastRequestAt + state.delayMs - Date.now();
      if (wait > 0) await sleep(wait);
      state.lastRequestAt = Date.now();
      const res = await fetch(url, {
        headers: { "User-Agent": USER_AGENT, Accept: options.accept ?? "text/html,application/xml;q=0.9,*/*;q=0.8" },
        signal: AbortSignal.timeout(45_000),
        redirect: "follow",
      });
      if ((res.status === 429 || res.status >= 500) && attempt < 2) {
        const retryAfter = Number(res.headers.get("retry-after"));
        await res.body?.cancel();
        await sleep(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 10_000 * (attempt + 1));
        continue;
      }
      return res;
    }
  });
  state.queue = run.catch(() => undefined);
  return run;
}

export async function fetchText(href: string, options: Options = {}): Promise<string> {
  const res = await politeFetch(href, options);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${href}`);
  return res.text();
}
