import catalog from "../data.json";
const { providers } = catalog;
export default function sitemap() {
  const base =
    process.env.SITE_URL ||
    "https://" +
      (process.env.VERCEL_PROJECT_PRODUCTION_URL || "datacompare.lk");
  return [
    "",
    "packages",
    "compare",
    "about",
    "providers",
    ...providers.map((p) => "providers/" + p.id),
  ].map((path) => ({ url: base + "/" + path }));
}
