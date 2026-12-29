// Run with: node --test tests/units.test.mjs (Node 22.18 or newer, which reads .ts files directly)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { safePath } from "../lib/safe-path.ts";
import { DECIMAL_UNITS, allowsDecimals, formatQuantity, quantityError, round3 } from "../lib/units.ts";

test("decimals only for weight, volume and length", () => {
  for (const unit of ["kg", " KG ", "lb", "liters", "feet"]) assert.equal(allowsDecimals(unit), true, unit);
  for (const unit of ["pcs", "boxes", "cases", "reams", ""]) assert.equal(allowsDecimals(unit), false, unit);
});

test("quantityError accepts what the database accepts", () => {
  for (const [text, unit] of [["2.5", "kg"], ["0.001", "ft"], ["84", "pcs"], ["0", "pcs"], ["2.0", "pcs"], ["1.005", "kg"]]) {
    assert.equal(quantityError(text, unit, "Quantity"), null, `${text} ${unit}`);
  }
  assert.match(quantityError("2.5", "pcs", "Quantity"), /whole number of pcs/);
  assert.match(quantityError("1.2345", "kg", "Quantity"), /3 decimal/);
  for (const text of ["", " ", "-1", "abc", "1000000000"]) assert.ok(quantityError(text, "kg", "Quantity"), text);
});

test("round3 removes float noise and trailing zeros", () => {
  assert.equal(String(round3(0.1 + 0.2)), "0.3");
  assert.equal(String(Number("2.500")), "2.5");
});

test("formatQuantity adds commas and keeps up to 3 decimals", () => {
  for (const [value, text] of [[12345.678, "12,345.678"], [1000, "1,000"], [-2500.5, "-2,500.5"], [84, "84"], [0, "0"]]) {
    assert.equal(formatQuantity(value), text);
  }
});

test("the database uses the same unit list", () => {
  for (const file of ["schema.sql", "migrations/006_stock_movements.sql"]) {
    const sql = readFileSync(new URL(`../supabase/${file}`, import.meta.url), "utf8");
    const list = sql.match(/lower\(btrim\(p_unit\)\) = any \(array\[([\s\S]*?)\]\)/)[1];
    assert.deepEqual([...list.matchAll(/'([^']+)'/g)].map((m) => m[1]), DECIMAL_UNITS, file);
  }
});

test("login only returns to pages on this site", () => {
  for (const path of ["/", "/inventory", "/inventory?view=all&q=a%20b#top", "/inventory?next=https://example.com"]) {
    assert.equal(safePath(path), path);
  }
  const unsafe = ["", "inventory", "https://example.com", "javascript:alert(1)", "//example.com", "///example.com", "/\\example.com",
    "/inventory\\x", "/\t/example.com", "/\n/example.com", "/\u0000x", "/\u007fx", "/.//example.com", "/x/..//example.com"];
  for (const path of unsafe) assert.equal(safePath(path), "/", JSON.stringify(path));
});
