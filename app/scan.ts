import type catalog from "../data.json";
import { resolve4 } from "node:dns/promises";
import { BlockList, isIP } from "node:net";
import { get } from "node:https";
import { createHash } from "node:crypto";
const blocked = new BlockList();
for (const range of [
  "0.0.0.0/8",
  "10.0.0.0/8",
  "100.64.0.0/10",
  "127.0.0.0/8",
  "169.254.0.0/16",
  "172.16.0.0/12",
  "192.0.0.0/24",
  "192.0.2.0/24",
  "192.88.99.0/24",
  "192.168.0.0/16",
  "198.18.0.0/15",
  "198.51.100.0/24",
  "203.0.113.0/24",
  "224.0.0.0/3",
]) {
  const [ip, bits] = range.split("/");
  blocked.addSubnet(ip, Number(bits));
}
export function officialLink(value: string, base?: string) {
  try {
    const url = new URL(value, base);
    if (url.protocol === "http:") url.protocol = "https:";
    if (
      url.protocol !== "https:" ||
      url.port ||
      url.username ||
      url.password ||
      isIP(url.hostname) ||
      !url.hostname.includes(".") ||
      url.hostname.endsWith(".local") ||
      url.href.length > 450
    )
      return;
    if (
      base &&
      new URL(base).hostname.replace(/^www\./, "") !==
        url.hostname.replace(/^www\./, "")
    )
      return;
    url.hash = "";
    return url.href;
  } catch {
    return;
  }
}
// Pin public IPv4 addresses and retain TLS name verification. No browser runs on registry links.
async function page(
  source: string,
  signal: AbortSignal,
  redirects = 0,
): Promise<string> {
  const url = new URL(source);
  const ip = (await resolve4(url.hostname)).find((a) => !blocked.check(a));
  if (!ip || signal.aborted) throw Error();
  return new Promise((resolve, reject) => {
    get(
      url,
      {
        agent: false,
        family: 4,
        lookup: (_host, _options, cb) => cb(null, ip, 4),
        signal,
        headers: { accept: "text/html", "accept-encoding": "identity" },
      },
      (res) => {
        const next =
          res.headers.location && officialLink(res.headers.location, source);
        if (
          next &&
          redirects < 2 &&
          [301, 302, 303, 307, 308].includes(res.statusCode ?? 0)
        ) {
          res.destroy();
          resolve(page(next, signal, redirects + 1));
          return;
        }
        if (
          res.statusCode !== 200 ||
          !res.headers["content-type"]?.includes("text/html")
        ) {
          res.destroy();
          reject(Error());
          return;
        }
        let html = "";
        res.setEncoding("utf8");
        res.on("data", (s) => {
          html += s;
          if (html.length > 2000000) res.destroy(Error());
        });
        res.on("end", () => resolve(html));
        res.on("error", reject);
      },
    ).on("error", reject);
  });
}
const clean = (s: string) =>
  s
    .replace(/<[^>]+>|&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
const key = (s: string) =>
  createHash("sha256").update(s).digest("hex").slice(0, 16);
export function tablePlans(
  html: string,
  source: string,
  operator: string,
  date: string,
  known?: string,
) {
  const results: ((typeof catalog.plans)[number] & { operator: string })[] = [];
  for (const [table] of html.matchAll(/<table\b[^>]*>[\s\S]*?<\/table>/gi)) {
    const rows = Array.from(
      table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi),
      (m) =>
        Array.from(m[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi), (c) =>
          clean(c[1]),
        ),
    );
    const headings = rows.shift() ?? [];
    const col = (re: RegExp) => headings.findIndex((h) => re.test(h));
    const n = col(
        /^(?:internet |data |broadband )?(?:plan|package)(?: name)?$/i,
      ),
      p = col(
        /^(?:price|rental|monthly rental|fee)(?: \(?(?:LKR|Rs\.?)\)?)?$/i,
      ),
      q = col(
        /^(?:anytime|anytime data|data allowance|anytime quota|anytime bundle)(?: \(GB\))?$/i,
      ),
      v = col(/^(validity|duration|validity period)(?: \(days\))?$/i);
    if (Math.min(n, p, q, v) < 0) continue;
    for (const row of rows) {
      if (row.length !== headings.length) continue;
      const name = row[n],
        amount = row[p],
        data = row[q],
        valid = row[v];
      const money = amount.match(
        /^(?:LKR\s*|Rs\.?\s*)?(\d{1,6}|\d{1,3}(?:,\d{3})+)(?:\.00)?$/i,
      );
      if (
        !money ||
        !/(?:\bLKR\b|\bRs\b)/i.test(headings[p] + " " + amount) ||
        !name ||
        name.length > 90
      )
        continue;
      const price = Number(money[1].replaceAll(",", ""));
      const volume = data.match(/^(\d+(?:\.\d+)?)\s*(GB)?$/i);
      const duration = valid.match(/^(\d+)\s*(days?)?$/i);
      if (
        !volume ||
        (!volume[2] && !/GB/i.test(headings[q])) ||
        !duration ||
        (!duration[2] && !/days/i.test(headings[v]))
      )
        continue;
      const gb = Number(volume[1]),
        days = Number(duration[1]);
      if (
        !price ||
        price > 1000000 ||
        !days ||
        days > 366 ||
        !gb ||
        gb > 100000 ||
        /bonus|daily|night|social|video|per day|roaming|add.on|off.peak|apps? only/i.test(
          row.join(" "),
        )
      )
        continue;
      const provider = known ?? "network-" + key(operator);
      results.push({
        id: "live-" + key(provider + "|" + name.toLowerCase()),
        provider,
        operator,
        name,
        price,
        days,
        gb,
        source,
        type: "Internet data",
        terms:
          "Check eligibility, fair use and connection fees on the official page.",
        tax: "Confirm taxes",
        speed: null,
        night: null,
        verified: date,
        pick: 0,
      });
    }
  }
  return results.filter(
    (p) => results.filter((x) => x.id === p.id).length === 1,
  );
}
export async function scan(
  source: string,
  name: string,
  date: string,
  known?: string,
) {
  const first = officialLink(source);
  if (!first) return;
  const signal = AbortSignal.timeout(7200);
  const html = await page(first, signal);
  const links = new Set<string>();
  for (const m of html.matchAll(
    /<a\b[^>]*?\bhref=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi,
  )) {
    if (
      !/internet packages|broadband|data plans|data packages|internet plans|tariffs|pricing|^packages$|^plans$/i.test(
        clean(m[2]),
      )
    )
      continue;
    const next = officialLink(m[1].replaceAll("&amp;", "&"), first);
    if (next && next !== first) links.add(next);
    if (links.size === 4) break;
  }
  const rows = await Promise.all(
    [...links].map(async (link) =>
      tablePlans(
        await page(link, signal).catch(() => ""),
        link,
        name,
        date,
        known,
      ),
    ),
  );
  return [...tablePlans(html, first, name, date, known), ...rows.flat()];
}
