import assert from "node:assert/strict";
import test from "node:test";
import {
  browseFixtureReports,
  defaultBrowseFilters,
  filterBrowseReports,
  parseMultiFilter,
  removeMultiFilterValue,
  toggleMultiFilter,
} from "../src/features/reports/browse-filter.ts";

test("parseMultiFilter, toggleMultiFilter, and removeMultiFilterValue round-trip cleanly", () => {
  assert.deepEqual(parseMultiFilter("all"), []);
  assert.deepEqual(parseMultiFilter(""), []);
  assert.deepEqual(parseMultiFilter("verified,closed,verified"), ["verified", "closed"]);

  assert.equal(toggleMultiFilter("all", "verified"), "verified");
  assert.equal(toggleMultiFilter("verified", "closed"), "verified,closed");
  assert.equal(toggleMultiFilter("verified,closed", "verified"), "closed");
  assert.equal(toggleMultiFilter("closed", "closed"), "all");
  assert.equal(toggleMultiFilter("verified,closed", "all"), "all");

  assert.equal(removeMultiFilterValue("verified,closed", "verified"), "closed");
  assert.equal(removeMultiFilterValue("verified", "verified"), "all");
});

test("filterBrowseReports supports multi-select across accounts, statuses, and types", () => {
  const result = filterBrowseReports(browseFixtureReports, {
    ...defaultBrowseFilters,
    account: "fixture-home,fixture-shop",
    status: "verified,closed",
    type: "primary,voltage",
  });
  assert.ok(result.length >= 2);
  assert.ok(result.every((r) => ["verified", "closed"].includes(r.status ?? "")));

  const singleAccount = filterBrowseReports(browseFixtureReports, {
    ...defaultBrowseFilters,
    account: "fixture-shop",
    status: "under_review,rejected",
  });
  assert.ok(singleAccount.every((r) => r.serviceAccountId === "fixture-shop"));
  assert.ok(
    singleAccount.every((r) => ["under_review", "rejected"].includes(r.status ?? "")),
  );
});
