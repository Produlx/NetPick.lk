"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  ChartNoAxesColumnIncreasing,
  Search,
  RefreshCw,
  Pause,
  Play,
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
import { useBackground } from "./particle-scene";

import catalog from "../data.json";
const { providers } = catalog;

import baseline from "./register.json";
import { registryUrls, type Entry } from "./register";
type Plan = (typeof catalog.plans)[number] & { operator?: string };
const provider = (p: Plan) =>
  providers.find((v) => v.id === p.provider) ?? {
    name: p.operator ?? "Registered operator",
  };
const unit = (p: Plan) => (p.gb && p.price ? p.price / p.gb : Infinity);
const price = (p: Plan) =>
  p.price ? "Rs. " + p.price.toLocaleString("en-US") : "Check address";
const volume = (p: Plan) =>
  p.gb === 0.5 ? "512 MB" : p.gb ? p.gb + " GB" : "Unlimited";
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
function Logo({ id, operator }: { id: string; operator?: string }) {
  const v = providers.find((v) => v.id === id);
  if (!v) return <strong className="operator-name">{operator}</strong>;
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
const directory = [
  {
    match: "Lanka Communication Services",
    url: "https://www.lankacom.net/internet-services/",
    label: "LankaCom · Corporate leased lines",
  },
  {
    match: "TATA Communications",
    url: "https://www.tatacommunications.com/izo/internet-wan",
    label: "Tata Communications · Enterprise connectivity",
  },
  {
    match: "Lanka Education",
    url: "https://learn.ac.lk/contact_us",
    label: "LEARN · Institutional connections",
  },
];
function registerKey(r: Entry) {
  return r.name + " / " + r.category;
}
function isNew(r: Entry) {
  return !baseline.some((b) => registerKey(b) === registerKey(r));
}
function Register({
  snapshot,
  failed,
}: {
  snapshot?: Snapshot;
  failed: boolean;
}) {
  const live = failed ? [] : (snapshot?.registry ?? []);
  const entries = [
    ...live,
    ...(snapshot?.registryComplete && !failed
      ? []
      : baseline.filter(
          (b) => !live.some((r) => registerKey(r) === registerKey(b)),
        )),
  ];
  return (
    <section className="panel registry" id="register">
      <h2>Internet operator register</h2>
      <p>
        {!snapshot || failed
          ? "Saved TRCSL records"
          : snapshot.registryComplete
            ? "Both TRCSL registers checked"
            : "Partial check · saved entries included"}{" "}
        · {new Set(entries.map((r) => r.name)).size} organisations
      </p>
      <p>
        Registration alone does not confirm retail availability. Airtel is shown
        as a brand. Some operators hold multiple licences.
      </p>
      {snapshot?.checks && !failed && (
        <details className="scan-report" open={snapshot.manual}>
          <summary>
            Official website checks · {snapshot.checks.length} sources
          </summary>
          {snapshot.checks.map((c, i) => (
            <div key={i}>
              {c.url ? <a href={c.url}>{c.name}</a> : <span>{c.name}</span>}
              <small>{c.status}</small>
            </div>
          ))}
        </details>
      )}
      {entries
        .sort((a, b) => Number(isNew(b)) - Number(isNew(a)))
        .map((r) => {
          const network = directory.find((n) => r.name.startsWith(n.match));
          const expired =
            r.expiry < (snapshot?.checkedAt.slice(0, 10) ?? "2026-12-20");
          return (
            <div key={registerKey(r)} className="registration">
              <strong>{r.name}</strong>
              <small>
                {r.category} · Listed expiry {r.expiry}
                {expired ? " · Check renewal with TRCSL" : ""}
              </small>
              {isNew(r) && (
                <span>
                  New register entry ·{" "}
                  {snapshot?.offers.some((p) => p.operator === r.name) ? (
                    <Link href={"/packages?q=" + encodeURIComponent(r.name)}>
                      View packages
                    </Link>
                  ) : (
                    "No verified retail plan yet"
                  )}
                </span>
              )}
              {network && (
                <a href={network.url}>
                  {network.label} <ArrowUpRight size={14} />
                </a>
              )}
            </div>
          );
        })}
      <p>
        Check official listings for{" "}
        <a href={registryUrls[0]}>system licences</a> and{" "}
        <a href={registryUrls[1]}>provider licences</a>.
      </p>
    </section>
  );
}
type Snapshot = {
  checks?: { name: string; url: string; status: string }[];
  manual?: boolean;
  deepAt?: string;
  registry: Entry[];
  registryComplete: boolean;
  offers: Plan[];
  checkedAt: string;
};
let recent: Snapshot | undefined;
const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Colombo",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});
function useCatalogue() {
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [busy, setBusy] = useState(false);
  const [manualBusy, setManualBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const refresh = useCallback(async (manual = false) => {
    if (controller.current) {
      if (!manual) return;
      controller.current.abort();
    }
    const request = new AbortController();
    controller.current = request;
    setBusy(true);
    setManualBusy(manual);
    const deadline = setTimeout(() => request.abort(), 40000);
    try {
      const res = await fetch(
        manual ? "/api/catalog?manual=1" : "/api/catalog",
        {
          cache: "no-store",
          signal: request.signal,
        },
      );
      if (!res.ok) throw Error();
      const data: Snapshot = await res.json();
      if (
        (!data.offers?.length && !data.registry?.length) ||
        !Number.isFinite(Date.parse(data.checkedAt))
      )
        throw Error();
      if (controller.current === request) {
        if (
          !data.manual &&
          recent?.manual &&
          Date.now() - Date.parse(recent.deepAt ?? recent.checkedAt) < 300000
        ) {
          const saved = recent.offers.filter(
            (p) =>
              p.id.startsWith("mobitel-") ||
              p.id.startsWith("live-mobitel-") ||
              p.provider === "starlink",
          );
          for (const p of saved)
            if (!data.offers.some((v) => v.id === p.id)) data.offers.push(p);
          data.checks = data.checks?.map(
            (c) =>
              recent?.checks?.find(
                (x) => x.name === c.name && /^(Mobitel|Starlink)/.test(c.name),
              ) ?? c,
          );
          data.deepAt = recent.deepAt ?? recent.checkedAt;
          data.manual = true;
        }
        recent = data;
        setSnapshot(data);
        setFailed(false);
      }
    } catch {
      if (controller.current === request) setFailed(true);
    } finally {
      clearTimeout(deadline);
      if (controller.current === request) {
        controller.current = null;
        setBusy(false);
        setManualBusy(false);
      }
    }
  }, []);
  useEffect(() => {
    if (location.protocol === "file:") return;
    const check = () => {
      if (!document.hidden) void refresh();
    };
    const start = setTimeout(() => {
      if (recent) setSnapshot(recent);
      check();
    }, 0);
    const tick = setInterval(check, 60000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("online", check);
    return () => {
      controller.current?.abort();
      controller.current = null;
      clearTimeout(start);
      clearInterval(tick);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("online", check);
    };
  }, [refresh]);
  return { snapshot, busy, manualBusy, failed, refresh };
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
  const { snapshot, busy, manualBusy, failed, refresh } = useCatalogue();
  const live = new Map(snapshot?.offers.map((p) => [p.id, p]));
  const plans: Plan[] = [
    ...catalog.plans.map((p) => live.get(p.id) ?? p),
    ...[...live.values()].filter((p) => p.id.startsWith("live-")),
  ];
  const newCount = new Set(snapshot?.registry?.filter(isNew).map((r) => r.name))
    .size;
  const freshness = (p: Plan) =>
    p.price === null
      ? "Address quote"
      : failed
        ? "Saved data"
        : live.has(p.id)
          ? "Synced"
          : "Saved data";
  const [savedIds, setIds] = useState<string[]>([]);
  const { paused, toggleMotion } = useBackground();
  const [open, setOpen] = useState(false);
  const ids = savedIds.filter((id) => plans.some((p) => p.id === id));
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
              .filter(
                (id) =>
                  catalog.plans.some((p) => p.id === id) ||
                  /^live-[a-z0-9-]+$/.test(id),
              )
              .slice(0, 4),
          );
      } catch {}
      setQ(new URLSearchParams(location.search).get("q") || "");
    }, 0);
    return () => clearTimeout(timer);
  }, [page]);
  function clearComparison() {
    setIds([]);
    try {
      localStorage.removeItem("compare");
    } catch {}
  }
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
    <>
      <header>
        <div className="wrap flex items-center justify-between">
          <Brand />
          <nav className={open ? "opened" : ""}>
            {nav.map(([route, label]) => (
              <Link
                aria-current={
                  page === route || (route === "providers" && current)
                    ? "page"
                    : undefined
                }
                onClick={(event) => {
                  setOpen(false);
                  if (
                    page === route &&
                    !event.metaKey &&
                    !event.ctrlKey &&
                    !matchMedia("(prefers-reduced-motion: reduce)").matches
                  ) {
                    document.querySelector("main")?.animate(
                      [
                        { opacity: 0.65, transform: "translateY(8px)" },
                        { opacity: 1, transform: "none" },
                      ],
                      { duration: 330, easing: "ease-out" },
                    );
                  }
                }}
                key={route}
                href={"/" + route}
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="header-actions flex items-center gap-3">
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
        <div className="sync-strip">
          <div className="wrap sync-inner">
            <span
              className={failed ? "sync-info stale" : "sync-info"}
              role="status"
            >
              {failed ? "Check failed · " : ""}
              {snapshot ? (
                <>
                  Last updated{" "}
                  <time dateTime={snapshot.checkedAt}>
                    {clock.format(new Date(snapshot.checkedAt))} SLST
                  </time>
                </>
              ) : failed ? (
                "Saved data"
              ) : busy ? (
                "Checking providers…"
              ) : (
                "Saved catalogue"
              )}
              {snapshot && !failed && (
                <span className="sync-count">
                  {" "}
                  · {live.size}/{plans.length} synced ·{" "}
                  {plans.some((p) => p.id.startsWith("live-")) && (
                    <Link href="/packages">
                      {plans.filter((p) => p.id.startsWith("live-")).length} new
                      plans ·{" "}
                    </Link>
                  )}
                  <Link href="/providers#register">
                    {newCount
                      ? newCount + " new listings"
                      : snapshot.registryComplete
                        ? "TRCSL checked"
                        : "TRCSL incomplete"}
                  </Link>
                </span>
              )}
            </span>
            <button
              className="pause-motion"
              onClick={toggleMotion}
              aria-label={
                paused
                  ? "Play background animation"
                  : "Pause background animation"
              }
              title={
                paused
                  ? "Play background animation"
                  : "Pause background animation"
              }
            >
              {paused ? <Play size={15} /> : <Pause size={15} />}
              <span>{paused ? "Play motion" : "Pause motion"}</span>
            </button>
            <button
              className="refresh"
              onClick={() => void refresh(true)}
              disabled={manualBusy}
              aria-label="Refresh package details"
              aria-busy={manualBusy}
              title="Check provider websites and TRCSL. See Providers for results."
            >
              <RefreshCw size={15} aria-hidden="true" />
              <span>{manualBusy ? "Checking" : "Refresh"}</span>
            </button>
          </div>
        </div>
      </header>
      <main key={page} className="wrap page-enter">
        {home && (
          <>
            <section className="hero">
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
            <Register snapshot={snapshot} failed={failed} />
          </>
        ) : page === "about" ? (
          <>
            <h1>About DataCompare.lk</h1>
            <div className="panel prose">
              <h2>Choose with confidence</h2>
              <p>
                We help people in Sri Lanka compare internet packages for free.
                No account is required. Your comparison stays in this browser.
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
              <h2>How updates work</h2>
              <p>
                While this page is open, we check published offers every minute.
                Refresh checks TRCSL licence tables and official package pages.
                Refresh also loads public Mobitel and Starlink pages and looks
                for package tables on sites linked by TRCSL. Checks within 30
                seconds may share a result. Browser-rendered results can remain
                visible for five minutes. Only supported formats with clear
                prices, allowances and validity are added. See Providers for
                website checks. Last updated is the last successful sync in Sri
                Lanka time, not the date a provider changed its prices.
              </p>
              <p>
                Synced plans use matched prices, anytime data and validity from
                official pages, including fibre speeds and SLT startup fees
                where listed. Other conditions and the selection of plans are
                reviewed manually. Unmatched plans show saved details. Starlink
                requires an address quote.
              </p>
              <h2>Official sources</h2>
              {[...new Set(plans.map((p) => p.source))].map((url) => {
                const p = plans.find((v) => v.source === url)!;
                return (
                  <p key={url}>
                    <a href={url}>
                      {provider(p).name} · {p.type} <ArrowUpRight />
                    </a>{" "}
                    · {p.id.startsWith("live-") ? "Detected" : "Reviewed"}{" "}
                    {verified(p)}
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
            <div className="comparison-actions">
              <Link className="action" href="/packages">
                {ids.length === 4 ? "Browse" : "Add packages"} <ArrowRight />
              </Link>
              {ids.length > 0 && (
                <button className="outline" onClick={clearComparison}>
                  <X size={17} aria-hidden="true" /> Clear comparison
                </button>
              )}
            </div>
            {ids.length > 0 && (
              <div className="tablewrap" tabIndex={0}>
                <table>
                  <thead>
                    <tr>
                      <th>Package</th>
                      {selected.map((p) => (
                        <th key={p.id}>
                          <Logo id={p.provider} operator={p.operator} />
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
                    {(
                      [...rows, ["Source status", freshness]] as typeof rows
                    ).map(([label, get]) => (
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
                      select("network", "Provider", [
                        ...new Set(plans.map((p) => provider(p).name)),
                      ])}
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
                      <Logo id={p.provider} operator={p.operator} />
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
                    <small>
                      {freshness(p)} ·{" "}
                      {p.id.startsWith("live-") ? "Detected" : "Reviewed"}{" "}
                      {verified(p)}
                    </small>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </main>
      <footer className="wrap">
        <Brand />
        <small className="footer-credit">
          Developed by <strong>Dulsath Withanage</strong>
          <br />© {new Date().getFullYear()} DataCompare.lk. All rights
          reserved.
        </small>
        <Link href="/about">Sources & disclaimer</Link>
      </footer>
      {ids.length > 0 && !compare && (
        <div
          className="comparison-dock"
          role="group"
          aria-label="Comparison controls"
        >
          <Link href="/compare" className="float action">
            Compare {ids.length} / 4 <ArrowRight />
          </Link>
          <button
            className="outline"
            onClick={clearComparison}
            aria-label="Cancel comparison"
          >
            <X size={16} aria-hidden="true" /> Cancel
          </button>
        </div>
      )}
    </>
  );
}
