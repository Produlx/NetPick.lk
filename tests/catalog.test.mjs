import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import catalog from "../data.json" with { type: "json" };
const { plans, providers } = catalog;
test("identifiers are unique and URL safe", () => {
  for (const items of [plans, providers]) {
    assert.equal(new Set(items.map((x) => x.id)).size, items.length);
    for (const item of items) assert.match(item.id, /^[a-z0-9-]+$/);
  }
});
test("every provider has artwork and inventory", () => {
  for (const p of providers) {
    assert.ok(existsSync("public" + p.logo));
    assert.ok(plans.some((x) => x.provider === p.id));
  }
});
test("every listing is sourced and typed", () => {
  for (const p of plans) {
    assert.ok(providers.some((x) => x.id === p.provider));
    for (const value of [p.name, p.tax, p.terms, p.type])
      assert.ok(value.trim());
    assert.equal(new URL(p.source).protocol, "https:");
    assert.equal(new Date(p.verified).toISOString().slice(0, 10), p.verified);
    for (const n of [p.price, p.gb, p.days])
      assert.ok(n === null || (Number.isFinite(n) && n > 0));
    assert.ok(p.gb === null || p.price !== null);
  }
});
test("featured plans have distinct positions", () => {
  const picks = plans.map((p) => p.pick).filter(Boolean);
  assert.ok(picks.length);
  assert.equal(new Set(picks).size, picks.length);
});
