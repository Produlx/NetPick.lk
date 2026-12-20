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
