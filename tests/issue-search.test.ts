import assert from "node:assert/strict";
import test from "node:test";
import { filterComplaintOptions } from "../src/features/reports/issue-search.ts";
import { creationFixtureMeta } from "../src/features/reports/creation-fixtures.ts";

test("issue search matches category, type and description without changing selection", () => {
  const meta = structuredClone(creationFixtureMeta);
  meta.types[0]!.description = "An outage affecting several streets.";
  assert.equal(filterComplaintOptions(meta, " STREETS ").categories[0]?.id, meta.categories[0]?.id);
  assert.equal(filterComplaintOptions(meta, "primary line", meta.categories[0]!.id).types[0]?.id, meta.types[0]?.id);
  assert.equal(filterComplaintOptions(meta, "no results").categories.length, 0);
  assert.equal(filterComplaintOptions(meta, "", meta.categories[0]!.id).types.length, 3);
  assert.equal(filterComplaintOptions(meta, "meter", meta.categories[0]!.id).types.length, 0);
  delete meta.types[0]!.description;
  assert.equal(filterComplaintOptions(meta, "primary").categories[0]?.id, meta.categories[0]?.id);
});

test("Official Referrals / Other Verified Complaints are excluded from consumer report options", () => {
  const meta = structuredClone(creationFixtureMeta);
  meta.categories.push({ id: "cat-ref", title: "Other Verified Complaints", description: "Formal referrals", color: "#0b8ff0", requiresDescription: false });
  meta.categories.push({ id: "cat-ref-2", title: "Official Referrals", description: "Formal referrals", color: "#0b8ff0", requiresDescription: false });
  meta.types.push({ id: "type-doe", categoryId: "cat-ref", title: "Endorsed by DOE", description: "DOE referral", priority: "high", requiresDescription: false, requiresKwhmTransfer: false });
  meta.types.push({ id: "type-nea", categoryId: "cat-ref-2", title: "NEA Referral", description: "NEA referral", priority: "high", requiresDescription: false, requiresKwhmTransfer: false });
  const all = filterComplaintOptions(meta, "");
  assert.equal(all.categories.some(c => /verified complaints|official referrals/i.test(c.title)), false);
  assert.equal(all.types.some(t => /\b(doe|nea|pac|csc)\b/i.test(t.title)), false);
  assert.equal(filterComplaintOptions(meta, "DOE").categories.length, 0);
  assert.equal(filterComplaintOptions(meta, "referral").categories.length, 0);
});
