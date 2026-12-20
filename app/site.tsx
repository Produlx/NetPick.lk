"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  ChartNoAxesColumnIncreasing,
  Search,
  Sun,
  Moon,
  Plus,
  Check,
  CalendarDays,
  Wifi,
  ArrowLeftRight,
  Menu,
  X,
  ShieldCheck,
  ChevronDown,
} from "lucide-react";
import NightScene from "./night-scene";
import catalog from "../data.json";
const { plans, providers } = catalog;

type Plan = (typeof plans)[number];
const provider = (p: Plan) => providers.find((v) => v.id === p.provider)!;
const unit = (p: Plan) => (p.gb && p.price ? p.price / p.gb : Infinity);
const price = (p: Plan) =>
  p.price ? "Rs. " + p.price.toLocaleString("en-US") : "Check address";
const volume = (p: Plan) => (p.gb ? p.gb + " GB" : "Unlimited");
const term = (p: Plan) => (p.days ? p.days + " days" : "Monthly");
const verified = (p: Plan) =>
  new Date(p.verified).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
const rows: [string, (p: Plan) => string][] = [
  ["Price (LKR)", price],
  ["Taxes", (p) => p.tax],
  ["Anytime data", volume],
  ["Night bonus", (p) => p.night || "None listed"],
  ["Validity", term],
  ["Connection", (p) => p.type],
  ["Speed ↓ / ↑", (p) => p.speed || "Not specified"],
  ["Cost / GB", (p) => (isFinite(unit(p)) ? "Rs. " + unit(p).toFixed(2) : "—")],
  ["Conditions", (p) => p.terms],
  ["Verified", verified],
];
const nav = [
  ["", "Home"],
  ["packages", "All packages"],
  ["providers", "Providers"],
  ["about", "About"],
];
function Brand() {
  return (
    <Link className="brand" href="/">
      <ChartNoAxesColumnIncreasing size={34} strokeWidth={3.5} />
      DataCompare<span>.lk</span>
    </Link>
  );
}
function Logo({ id }: { id: string }) {
  const v = providers.find((v) => v.id === id)!;
  return (
    <Image
      className="logo"
      alt={v.name}
      src={v.logo}
      width={150}
      height={60}
      unoptimized
    />
  );
}
function Networks() {
  return (
    <div className="networks">
      {providers.map((v) => (
        <Link key={v.id} href={"/providers/" + v.id}>
          <Logo id={v.id} />
        </Link>
      ))}
    </div>
  );
}
function Official({ p }: { p: Plan }) {
  return (
    <a
      className="action"
      href={p.source}
      target="_blank"
      rel="noopener noreferrer"
    >
      Visit {provider(p).name} <ArrowUpRight size={16} />
    </a>
  );
}
const initial = {
  network: "",
  type: "",
  budget: "",
  amount: "",
  duration: "",
  sort: "",
};
export default function Site({ page }: { page: string }) {
  const [ids, setIds] = useState<string[]>([]);
  const [dark, setDark] = useState(false);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState(initial);
  const current = providers.find((v) => page === "providers/" + v.id);
  const home = page === "",
    compare = page === "compare";
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const stored = JSON.parse(localStorage.getItem("compare") || "[]");
        if (Array.isArray(stored))
          setIds(
            [...new Set<string>(stored)]
              .filter((id) => plans.some((p) => p.id === id))
              .slice(0, 4),
          );
        setDark(localStorage.getItem("theme") === "dark");
      } catch {}
      setQ(new URLSearchParams(location.search).get("q") || "");
    }, 0);
    return () => clearTimeout(timer);
  }, [page]);
  function toggle(id: string) {
    const next = ids.includes(id)
      ? ids.filter((x) => x !== id)
      : [...ids, id].slice(0, 4);
    setIds(next);
    try {
      localStorage.setItem("compare", JSON.stringify(next));
    } catch {}
  }
  const selected = ids.map((id) => plans.find((p) => p.id === id)!);
  const { network, type, budget, amount, duration, sort } = filter;
  const norm = (s: string) => s.toLowerCase().replace(/\s/g, "");
  const result = plans
    .filter((p) => {
      if (home) return !!p.pick;
      return (
        (!current || p.provider === current.id) &&
        (!network || provider(p).name === network) &&
        (!type || p.type === type) &&
        (!budget || (p.price && p.price <= Number(budget))) &&
        (!amount || (p.gb ?? Infinity) >= Number(amount)) &&
        (!duration || duration === term(p)) &&
        norm(
          [
            p.name,
            provider(p).name,
            p.type,
            volume(p),
            p.speed,
            p.gb ? "anytime" : "",
          ].join(" "),
        ).includes(norm(q))
      );
    })
    .sort((a, b) =>
      home
        ? a.pick - b.pick
        : sort === "Lowest price"
          ? (a.price ?? Infinity) - (b.price ?? Infinity)
          : sort === "Most data"
            ? (b.gb ?? Infinity) - (a.gb ?? Infinity)
            : sort === "Cost per GB"
              ? unit(a) - unit(b)
              : 0,
    );
  function select(
    key: keyof typeof initial,
    title: string,
    options: string[],
    suffix = "",
  ) {
    return (
      <select
        aria-label={title}
        value={filter[key]}
        onChange={(e) => setFilter({ ...filter, [key]: e.target.value })}
      >
        <option value="">{title}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o === "Infinity" ? "Unlimited" : o + suffix}
          </option>
        ))}
      </select>
    );
  }
  const search = (
    <form className="search" action="/packages">
      <Search size={21} />
      <input
        type="search"
        name="q"
        aria-label="Search packages"
        placeholder="Search by provider, package or data…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {home && <button className="action">Search</button>}
    </form>
  );
  return (
    <div className={dark ? "shell dark" : "shell"}>
      <header>
        <div className="wrap flex items-center justify-between">
          <Brand />
          <nav className={open ? "opened" : ""}>
            {nav.map(([route, label]) => (
              <Link
                aria-current={page === route ? "page" : undefined}
                key={route}
                href={"/" + route}
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="header-actions flex items-center gap-3">
            <button
              className="theme-switch"
              title={dark ? "Switch to light mode" : "Switch to dark mode"}
              aria-label="Toggle dark mode"
              aria-pressed={dark}
              onClick={() => {
                setDark(!dark);
                try {
                  localStorage.setItem("theme", dark ? "light" : "dark");
                } catch {}
              }}
            >
              <span className="glass-track" aria-hidden="true">
                <span className="orb">
                  <Sun size={14} />
                  <Moon size={14} />
                </span>
              </span>
            </button>
            <Link
              className="compare"
              href="/compare"
              aria-label={"Compare " + ids.length + " packages"}
            >
              <ArrowLeftRight size={17} />
              <span>Compare</span>
              <b>{ids.length}</b>
            </Link>
            <button
              className="md:hidden"
              aria-label="Menu"
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        {home && (
          <>
            <section className="hero">
              <NightScene />
              <div className="eyebrow">
                <ShieldCheck size={17} /> Free & independent
              </div>
              <h1>
                Find your perfect
                <br />
                <em>internet package.</em>
              </h1>
              <p>
                Compare internet plans across Sri Lanka’s leading providers.
              </p>
              {search}
            </section>
            <div className="heading">
              <h2>Browse by provider</h2>
              <Link href="/providers">
                All providers <ArrowRight />
              </Link>
            </div>
            <Networks />
          </>
        )}
        {page === "providers" ? (
          <>
            <h1>Network providers</h1>
            <Networks />
            {providers.map((v) => (
              <section key={v.id} className="panel">
                <h2>
                  <Link href={"/providers/" + v.id}>
                    {v.name} <ArrowRight />
                  </Link>
                </h2>
                <p>{v.summary}</p>
                <small>
                  {plans.filter((p) => p.provider === v.id).length} packages
                </small>
              </section>
            ))}
          </>
        ) : page === "about" ? (
          <>
            <h1>About DataCompare.lk</h1>
            <div className="panel prose">
              <h2>Choose with confidence</h2>
              <p>
                We help people in Sri Lanka compare internet packages for free.
                No account is required. Your comparison and theme stay in this
                browser.
              </p>
              <h2>How we compare</h2>
              <p>
                Popular picks are editorial selections across services. Good
                value marks the lowest listed cost per anytime GB within a
                connection type among at least two capped plans. We divide the
                advertised price by anytime GB, excluding bonuses and separate
                charges. Unknown prices sort last. Unlimited plans rank first by
                volume.
              </p>
              <h2>Official sources</h2>
              {[...new Set(plans.map((p) => p.source))].map((url) => {
                const p = plans.find((v) => v.source === url)!;
                return (
                  <p key={url}>
                    <a href={url}>
                      {provider(p).name} · {p.type} <ArrowUpRight />
                    </a>{" "}
                    · Checked {verified(p)}
                  </p>
                );
              })}
              <h2>Before you order</h2>
              <p>
                This independent directory covers selected public offers. Logos
                identify their respective owners. Prices, taxes, equipment,
                installation, coverage and fair use policies may change. Confirm
                all terms with the provider before paying.
              </p>
            </div>
          </>
        ) : compare ? (
          <>
            <h1>Compare packages</h1>
            <p aria-live="polite">
              {ids.length} of 4 selected.{" "}
              {ids.length === 0
                ? "Choose packages to see them side by side."
                : ""}
            </p>
            <Link className="action my-5" href="/packages">
              {ids.length === 4 ? "Browse" : "Add packages"} <ArrowRight />
            </Link>
            {ids.length > 0 && (
              <div className="tablewrap" tabIndex={0}>
                <table>
                  <thead>
                    <tr>
                      <th>Package</th>
                      {selected.map((p) => (
                        <th key={p.id}>
                          <Logo id={p.provider} />
                          {p.name}
                          <button
                            className="block mt-2"
                            onClick={() => toggle(p.id)}
                          >
                            Remove ×
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(([label, get]) => (
                      <tr key={label}>
                        <th scope="row">{label}</th>
                        {selected.map((p) => (
                          <td key={p.id}>{get(p)}</td>
                        ))}
                      </tr>
                    ))}
                    <tr>
                      <th>Order</th>
                      {selected.map((p) => (
                        <td key={p.id}>
                          <Official p={p} />
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : (
          <>
            {home ? (
              <div className="heading">
                <h2>Popular packages</h2>
                <Link href="/packages">
                  View all packages <ArrowRight />
                </Link>
              </div>
            ) : (
              <>
                <h1>{current?.name || "All packages"}</h1>
                {current && <p>{current.summary}</p>}
                <section className="panel">
                  {search}
                  <div className="flex gap-3 flex-wrap mt-4">
                    {!current &&
                      select(
                        "network",
                        "Provider",
                        providers.map((v) => v.name),
                      )}
                    {select("type", "Connection", [
                      ...new Set(plans.map((p) => p.type)),
                    ])}
                    {select("budget", "Max price (Rs.)", [
                      "300",
                      "500",
                      "1000",
                      "2000",
                      "5000",
                      "10000",
                      "20000",
                    ])}
                    {select(
                      "amount",
                      "Data allowance",
                      ["1", "5", "10", "25", "50", "100", "Infinity"],
                      " GB+",
                    )}
                    {select("duration", "Validity", [
                      ...new Set(plans.map(term)),
                    ])}
                    <button
                      onClick={() => {
                        setFilter(initial);
                        setQ("");
                        history.replaceState(null, "", location.pathname);
                      }}
                    >
                      Reset
                    </button>
                  </div>
                </section>
                <div className="heading">
                  <strong aria-live="polite">{result.length} packages</strong>
                  {select("sort", "Sort by", [
                    "Lowest price",
                    "Most data",
                    "Cost per GB",
                  ])}
                </div>
              </>
            )}
            {!result.length && (
              <p>
                No matching packages. Try a broader search or reset the filters.
              </p>
            )}
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {result.map((p) => {
                const active = ids.includes(p.id);
                const peers = plans.filter((x) => x.type === p.type && x.gb);
                return (
                  <article key={p.id}>
                    <div className="flex justify-between items-center">
                      <Logo id={p.provider} />
                      <small className="tag">{p.type}</small>
                    </div>
                    <h3>{p.name}</h3>
                    <div className="metrics">
                      <Wifi />
                      {volume(p)}
                      <CalendarDays />
                      {term(p)}
                    </div>
                    <div className="flex items-center justify-between">
                      <strong className="price">{price(p)}</strong>
                      {peers.length > 1 &&
                        unit(p) === Math.min(...peers.map(unit)) && (
                          <small className="tag">Good value</small>
                        )}
                    </div>
                    <p>
                      {p.tax}
                      {p.gb ? " · " + rows[7][1](p) + "/GB" : ""}
                    </p>
                    <div className="buttons">
                      <button
                        className={active ? "action" : "outline"}
                        disabled={!active && ids.length === 4}
                        onClick={() => toggle(p.id)}
                      >
                        {active ? <Check /> : <Plus />}
                        {active
                          ? "Selected"
                          : ids.length === 4
                            ? "Limit reached"
                            : "Compare"}
                      </button>
                      <Official p={p} />
                    </div>
                    <details>
                      <summary>
                        Plan details <ChevronDown />
                      </summary>
                      {rows.slice(2, -1).map(([key, get]) => (
                        <p key={key}>
                          <b>{key}</b> · {get(p)}
                        </p>
                      ))}
                    </details>
                    <small>Verified {verified(p)}</small>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </main>
      <footer className="wrap flex justify-between flex-wrap gap-3">
        <Brand />
        <Link href="/about">Sources & disclaimer</Link>
      </footer>
      {ids.length > 0 && !compare && (
        <Link href="/compare" className="float action">
          Compare {ids.length} / 4 <ArrowRight />
        </Link>
      )}
    </div>
  );
}
