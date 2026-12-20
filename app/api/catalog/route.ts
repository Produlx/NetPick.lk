import catalog from "../../../data.json";
import { readRegister, registryUrls } from "../../register";
import { discoverTiers, readOffer, visibleText } from "../../offers";

export const dynamic = "force-dynamic";
const sources = [
  ...registryUrls,
  ...new Set(
    catalog.plans
      .filter((p) => p.price !== null && !p.id.startsWith("mobitel-"))
      .map((p) => p.source),
  ),
];

async function collect() {
  const pages = new Map<string, string>();
  await Promise.all(
    sources.map(async (source) => {
      try {
        const res = await fetch(source, {
          cache: "no-store",
          signal: AbortSignal.timeout(6500),
        });
        if (
          !res.ok ||
          new URL(res.url).hostname.replace(/^www\./, "") !==
            new URL(source).hostname.replace(/^www\./, "")
        )
          return;
        const html = await res.text();
        pages.set(
          source,
          registryUrls.includes(source) ? html : visibleText(html),
        );
      } catch {
        /* One offline provider must not block the other providers. */
      }
    }),
  );
  const offers = catalog.plans.flatMap(
    (p) => readOffer(p, pages.get(p.source) || "") ?? [],
  );
  const checkedAt = new Date().toISOString();
  const lists = registryUrls.map((url) => readRegister(pages.get(url) || ""));
  const registry = lists.flat();
  const registryComplete = [
    "Fixed Operators",
    "Mobile Operators",
    "Data Communication Operators",
    "Internet Service Providers",
    "Satellite Broadband Services",
  ].every((c) => registry.some((r) => r.category === c));
  offers.push(...discoverTiers(catalog.plans, pages, checkedAt.slice(0, 10)));
  return { offers, checkedAt, registry, registryComplete };
}

// Share concurrent checks and avoid repeated source requests during navigation.
let pending: ReturnType<typeof collect> | undefined;
let expires = 0;
export async function GET(request: Request) {
  if (
    !pending ||
    Date.now() >= expires ||
    (new URL(request.url).searchParams.has("manual") &&
      Date.now() >= expires - 8000)
  ) {
    expires = Date.now() + 15000;
    pending = collect();
  }
  return Response.json(await pending, {
    headers: { "Cache-Control": "no-store" },
  });
}
