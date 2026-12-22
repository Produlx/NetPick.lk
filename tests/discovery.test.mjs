import { test } from "node:test";
import assert from "node:assert/strict";
import { readRegister } from "../app/register.ts";
import { discoverTiers } from "../app/offers.ts";
import data from "../data.json" with { type: "json" };
test("register accepts new operators and excludes unrelated licences", () => {
  const row =
    "<table><tr><td>01</td><td>Mobile Operators</td><td><a>Example &amp; Co</a></td><td>Licence</td><td>10</td><td>01.01.2026</td><td>01.01.2036</td></tr></table>";
  assert.equal(readRegister(row)[0].name, "Example & Co");
  assert.deepEqual(
    readRegister(row.replace("Mobile Operators", "Cable TV")),
    [],
  );
});
test("new quota tiers require unique consistent official rows", () => {
  const url = data.plans.find((p) => p.provider === "hutch").source;
  const row = "12.25GB Reload - Rs. 920 30 Days Rs. 920 Recharge Now";
  const detect = (text) =>
    discoverTiers(data.plans, new Map([[url, text]]), "2026-12-20");
  assert.equal(detect(row)[0].gb, 12.25);
  assert.deepEqual(detect(row + " " + row), []);
  assert.deepEqual(detect(row.replace("920", "921")), []);
});

import { otherTiers } from "../app/offers.ts";
import { officialLink, tablePlans } from "../app/scan.ts";
const check = (id, text) =>
  otherTiers(
    data.plans,
    new Map([[data.plans.find((p) => p.id === id).source, text]]),
    "2026-12-20",
  );
test("Dialog and Airtel new prepaid tiers use only consistent official rows", () => {
  const text =
    "555 Anytime Plan 6 GB Anytime Data 30 days valid 0.3 + Tax per MB Rs. 555.00 Including taxes";
  assert.equal(check("dialog-159", text)[0].price, 555);
  assert.deepEqual(check("dialog-159", text.replace("555.00", "554.00")), []);
  assert.equal(
    check(
      "airtel-988",
      "Rs. 888 / taxes per month Unlimited Local Calls Additional 3GB Anytime Data Unlimited Access : 1000 Local SMS 28 Days Validity",
    )[0].gb,
    3,
  );
  assert.equal(
    check(
      "dialog-999",
      "90GB Home Wi-fi Plan (Onetime) 90 GB Anytime 30 Days valid Add 90GB Prepaid Anytime Data Add-on valid for 30 Days at Rs. 1999 (including tax) Rs. 1,999.00 Including taxes",
    )[0].gb,
    90,
  );
});
test("Mobitel requires matching expiry and price", () => {
  const text =
    "Anytime Data Rollover 21 Days | Rs. 188.00 Rs. 188.00 Including Tax Anytime Bundle 2 GB Activation Methods Reload Automatic Deactivation within 21 days";
  assert.equal(check("mobitel-58", text)[0].days, 21);
  assert.deepEqual(
    check("mobitel-58", text.replace("21 days", "21 hours")),
    [],
  );
});
test("new register website and complete public tariff tables", () => {
  const register =
    '<table><tr><td>01</td><td>Internet Service Providers</td><td><a href="https://isp.example/">Test ISP</a></td><td>Licence</td><td>5</td><td>01.01.2026</td><td>01.01.2031</td></tr></table>';
  const entry = readRegister(register)[0];
  assert.equal(entry.website, "https://isp.example/");
  const table =
    "<table><tr><th>Plan</th><th>Price (LKR)</th><th>Anytime Data</th><th>Validity</th></tr><tr><td>Basic</td><td>500</td><td>10 GB</td><td>30 days</td></tr></table>";
  const parse = (html) =>
    tablePlans(html, entry.website, entry.name, "2026-12-20");
  assert.equal(parse(table)[0].operator, entry.name);
  assert.deepEqual(parse(table.replace("10 GB", "10 GB daily")), []);
  assert.deepEqual(parse(table.replace("LKR", "USD")), []);
  assert.deepEqual(parse(table + table), []);
  assert.equal(officialLink("http://127.0.0.1/"), undefined);
  assert.equal(
    officialLink("https://other.example/", entry.website),
    undefined,
  );
});
test("Starlink residential cards keep address-only pricing", () => {
  const text =
    "Enter your address to see plans and pricing. Unlimited Data\nResidential Example\nUp to 240 Mbps. Note: 90th percentile download speeds.";
  const rows = check("starlink-residential-lite", text);
  assert.equal(rows[0].price, null);
  assert.equal(rows[0].name, "Residential Example");
  assert.deepEqual(
    check("starlink-residential-lite", text.replace("Unlimited Data", "")),
    [],
  );
});
