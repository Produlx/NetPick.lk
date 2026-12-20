import catalog from "../../../data.json";
import { readOffer, visibleText } from "../../offers";

export const dynamic = "force-dynamic";
const sources = [
  ...new Set(
    catalog.plans.filter((p) => p.price !== null).map((p) => p.source),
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
        pages.set(source, visibleText(await res.text()));
      } catch {
        /* One offline provider must not block the other providers. */
      }
    }),
  );
  const offers = catalog.plans.flatMap(
    (p) => readOffer(p, pages.get(p.source) || "") ?? [],
  );
  return { offers, checkedAt: new Date().toISOString() };
}

// Share concurrent checks and avoid repeated source requests during navigation.
let pending: ReturnType<typeof collect> | undefined;
let expires = 0;
export async function GET() {
  if (!pending || Date.now() >= expires) {
    expires = Date.now() + 15000;
    pending = collect();
  }
  return Response.json(await pending, {
    headers: { "Cache-Control": "no-store" },
  });
}
