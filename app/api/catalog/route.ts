import catalog from "../../../data.json";
import { readRegister, registryUrls } from "../../register";
import {
  discoverTiers,
  otherTiers,
  readOffer,
  visibleText,
} from "../../offers";
import { scan, tablePlans } from "../../scan";
import { renderPlans } from "../../render-plans";
import baseline from "../../register.json";
export const dynamic = "force-dynamic";
export const maxDuration = 45;
const sources = [...new Set(catalog.plans.map((p) => p.source))];
const rendered = sources.filter((s) => /sltmobitel\.lk|starlink\.com/.test(s));
const extra: [string, string][] = [
  [
    "Lanka Communication Services",
    "https://www.lankacom.net/internet-services/",
  ],
  [
    "TATA Communications",
    "https://www.tatacommunications.com/izo/internet-wan",
  ],
  ["Lanka Education", "https://learn.ac.lk/contact_us"],
];
async function collect(manual: boolean) {
  const date = new Date().toISOString().slice(0, 10);
  const pages = new Map<string, string>(),
    raw = new Map<string, string>();
  const checks: { name: string; url: string; status: string }[] = [];
  const read = async (source: string) => {
    try {
      const res = await fetch(source, {
        cache: "no-store",
        signal: AbortSignal.timeout(8500),
      });
      if (
        !res.ok ||
        new URL(res.url).hostname.replace(/^www\./, "") !==
          new URL(source).hostname.replace(/^www\./, "")
      )
        return;
      const html = await res.text();
      pages.set(source, visibleText(html));
      raw.set(source, html);
    } catch {}
  };
  const rendering = manual
    ? renderPlans(rendered).catch(() => [])
    : Promise.resolve([]);
  const reading = Promise.all(
    sources.filter((s) => !rendered.includes(s)).map(read),
  );
  await Promise.all(
    registryUrls.map(async (url) => {
      await read(url);
      if (manual && !readRegister(raw.get(url) ?? "").length) await read(url);
    }),
  );
  const registry = registryUrls.flatMap((url) =>
    readRegister(raw.get(url) || ""),
  );
  const registryComplete = [
    "Fixed Operators",
    "Mobile Operators",
    "Data Communication Operators",
    "Internet Service Providers",
    "Satellite Broadband Services",
  ].every((c) => registry.some((r) => r.category === c));
  const sites = new Map(extra);
  for (const r of registry) {
    if (baseline.some((b) => b.name === r.name && b.category === r.category))
      continue;
    if (!r.website || r.expiry < date) {
      checks.push({
        name: r.name,
        url: "",
        status: r.website
          ? "Renewal unconfirmed"
          : "No website listed by TRCSL",
      });
      continue;
    }
    if (sites.size < 20) sites.set(r.name, r.website);
    else
      checks.push({ name: r.name, url: "", status: "Scan capacity reached" });
  }
  const external = Promise.all(
    [...sites].map(async ([name, url]) => {
      const rows = await Promise.race([
        scan(url, name, date).catch(() => undefined),
        new Promise<undefined>((resolve) => setTimeout(resolve, 7500)),
      ]);
      checks.push({
        name,
        url: "",
        status: !rows
          ? "Site unavailable"
          : rows.length
            ? rows.length + " public offers"
            : "No verifiable public tariff found",
      });
      return rows ?? [];
    }),
  );
  await reading;
  for (const result of await rendering)
    if (result) {
      pages.set(result.url, result.text);
      raw.set(result.url, result.html);
    }
  const offers = catalog.plans.flatMap(
    (p) => readOffer(p, pages.get(p.source) || "") ?? [],
  );
  offers.push(
    ...discoverTiers(catalog.plans, pages, date),
    ...otherTiers(catalog.plans, pages, date),
  );
  const candidates = (await external).flat();
  for (const source of sources) {
    const p = catalog.plans.find((p) => p.source === source)!;
    const name = p.source.includes("slt.lk/en/")
      ? "SLT · Fixed broadband"
      : p.id.startsWith("mobitel-")
        ? "Mobitel"
        : catalog.providers.find((v) => v.id === p.provider)!.name;
    const rows = tablePlans(
      raw.get(source) ?? "",
      source,
      name,
      date,
      p.provider,
    );
    candidates.push(...rows);
    const count =
      offers.filter((o) => o.source === source).length + rows.length;
    checks.push({
      name: name.startsWith("SLT ·") ? name : name + " · " + p.type,
      url: source,
      status: count
        ? count + " matched"
        : !manual && rendered.includes(source)
          ? "Click Refresh to check"
          : !raw.has(source)
            ? "Site unavailable"
            : p.provider === "starlink"
              ? "No verified fixed price · check address"
              : "No verifiable tariff found",
    });
  }
  for (const row of candidates) {
    if (
      candidates.some(
        (c) =>
          c.id === row.id &&
          (row.price !== c.price || row.days !== c.days || row.gb !== c.gb),
      )
    )
      continue;
    if (
      [...catalog.plans, ...offers].some(
        (p) =>
          p.provider === row.provider &&
          p.name.toLowerCase() === row.name.toLowerCase(),
      )
    )
      continue;
    offers.push(row);
  }
  return {
    offers,
    registry,
    registryComplete,
    checks,
    manual,
    checkedAt: new Date().toISOString(),
  };
}
let pending: ReturnType<typeof collect> | undefined;
let expires = 0,
  deep = false;
export async function GET(request: Request) {
  const manual = new URL(request.url).searchParams.has("manual");
  if (!pending || Date.now() >= expires || (manual && !deep)) {
    deep = manual;
    expires = Date.now() + (manual ? 30000 : 15000);
    pending = collect(manual);
  }
  return Response.json(await pending, {
    headers: { "Cache-Control": "no-store" },
  });
}
