import { notFound } from "next/navigation";
import catalog from "../../data.json";
const { providers } = catalog;
import Site from "../site";
const routes: Record<string, string> = {
  "": "Compare internet packages in Sri Lanka",
  packages: "All internet packages",
  compare: "Compare packages",
  providers: "Network providers",
  about: "About and sources",
  ...Object.fromEntries(
    providers.map((p) => ["providers/" + p.id, p.name + " internet packages"]),
  ),
};
type Props = { params: Promise<{ path?: string[] }> };
export function generateStaticParams() {
  return Object.keys(routes).map((r) => ({ path: r ? r.split("/") : [] }));
}
export async function generateMetadata({ params }: Props) {
  const key = (await params).path?.join("/") || "";
  return {
    title: routes[key] + " | DataCompare.lk",
    description:
      "Explore Sri Lankan mobile, fibre, home broadband and satellite plans. Compare data, prices and validity for free.",
  };
}
export default async function Page({ params }: Props) {
  const key = (await params).path?.join("/") || "";
  if (!Object.hasOwn(routes, key)) notFound();
  return <Site key={key} page={key} />;
}
