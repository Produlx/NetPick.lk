import type catalog from "../data.json";
type Row = (typeof catalog.plans)[number];
type Plan = { [K in keyof Row]: Row[K] };

export function visibleText(html: string) {
  return html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>|&nbsp;|&#160;/gi, " ")
    .replace(/\s+/g, " ");
}

const money = (s: string) => Number(s.replaceAll(",", ""));
// Only accept a unique match in the expected product family. Never combine
// prices, durations or allowances from neighbouring offers.
export function readOffer(p: Plan, text: string): Plan | null {
  const matches: Plan[] = [];
  function add(
    price: number,
    gb: number | null,
    days: number | null,
    extra: Partial<Plan> = {},
  ) {
    if (
      price > 0 &&
      price <= 1000000 &&
      (gb === null || (gb > 0 && gb <= 100000)) &&
      (days === null || (days > 0 && days <= 366))
    )
      matches.push({ ...p, price, gb, days, ...extra });
  }
  if (p.provider === "dialog" && p.type === "Mobile data") {
    for (const m of text.matchAll(
      /\b(\d+ (?:Data|Anytime(?: Ultra)?) Plan) ([\d.]+) GB Anytime Data (\d+) days valid ((?:(?!Activate \d+ | days valid).){0,260}?)Rs\. ([\d,]+)\.00 Including taxes/gi,
    )) {
      if (
        m[1].toLowerCase() === p.name.toLowerCase() &&
        m[4].includes("0.3 + Tax per MB") &&
        money(m[5]) === p.price
      )
        add(money(m[5]), Number(m[2]), Number(m[3]));
    }
  } else if (p.provider === "dialog" && p.type === "Home broadband") {
    for (const m of text.matchAll(
      /\b(\d+)GB Home Wi-fi Plan \(Onetime\) \1 GB Anytime (\d+) Days valid .{0,25}?\1GB Prepaid Anytime Data Add-on valid for \2 Days at Rs\. ([\d,]+) \(including tax\) Rs\. ([\d,]+)\.00 Including taxes/gi,
    ))
      if (Number(m[1]) === p.gb && money(m[3]) === money(m[4]))
        add(money(m[4]), p.gb, Number(m[2]));
  } else if (p.provider === "hutch") {
    for (const m of text.matchAll(
      /\b(\d+(?:\.\d+)?)GB Reload - Rs\. ([\d,]+) (?:USSD Activation - \*131# )?(\d+) Days Rs\. ([\d,]+) Recharge Now/gi,
    ))
      if (Number(m[1]) === p.gb && money(m[2]) === money(m[4]))
        add(money(m[2]), p.gb, Number(m[3]));
  } else if (p.provider === "airtel") {
    for (const m of text.matchAll(
      /Rs\. (\d+) \/ taxes per month Unlimited Local Calls Additional ([\d.]+)GB Anytime Data Unlimited Access : 1000 Local SMS (\d+) Days Validity/gi,
    ))
      if (Number(m[1]) === p.price)
        add(Number(m[1]), Number(m[2]), Number(m[3]));
  } else if (p.provider === "slt" && p.type === "Fibre") {
    for (const m of text.matchAll(
      /(Unlimited Home Plus|Unlimited Home|Unlimited Pro) Enjoy Unlimited Data, Unlimited Calls, Optional PEOTV Data Bundle (?:\d+ )?Fibre Unlimited Data (\d+) Mbps\/(\d+) Mbps (?:&amp;|&) Unlimited Calls Monthly Rental Rs\.([\d,]+) \+ Tax Startup Fee: Rs\.([\d,]+) Connection Speed/gi,
    ))
      if (m[1] === p.name)
        add(money(m[4]), null, null, {
          speed: m[2] + " / " + m[3] + " Mbps",
          terms: p.terms.replace(
            /startup fee Rs\. \d+/,
            "startup fee Rs. " + money(m[5]),
          ),
        });
  } else if (p.provider === "slt" && p.type === "Home broadband") {
    for (const m of text.matchAll(
      /HBB Anytime (\d+)GB Free data from 12 midnight to 7 am\. Data Bundle (?:\1GB )?4G Anytime Data \1GB Monthly Rental Rs\.([\d,]+) \+ Tax Startup Fee: Rs\.([\d,]+) Connection Speed/gi,
    ))
      if (Number(m[1]) === p.gb)
        add(money(m[2]), p.gb, null, {
          terms: p.terms.replace(
            /Startup fee Rs\. \d+/,
            "Startup fee Rs. " + money(m[3]),
          ),
        });
  }
  return matches.length === 1 ? matches[0] : null;
}
