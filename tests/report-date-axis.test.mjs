import assert from "node:assert/strict";
import test from "node:test";
import {
  groupReportsByMonth,
  groupReportsByRecency,
  reportAxisDate,
} from "../src/features/reports/main-filter.ts";

const NOW = Date.parse("2026-12-30T07:00:00Z");

const updatedTicket = {
  id: "r1",
  ticketNumber: "TK261112-0003",
  title: "Residence No Power",
  categoryId: "no-power",
  categoryTitle: "No Light/Power",
  typeId: "residence",
  typeTitle: "Residence No Power",
  status: "verified",
  createdAt: "2026-11-12T08:00:00Z",
  statusChangedAt: "2026-12-25T12:19:00Z",
  updatedAt: "2026-12-25T12:19:00Z",
};

const untouchedTicket = {
  ...updatedTicket,
  id: "r2",
  ticketNumber: "TK261114-0001",
  createdAt: "2026-11-14T00:57:00Z",
  statusChangedAt: "2026-11-14T00:57:00Z",
  updatedAt: "2026-11-14T00:57:00Z",
};

test("reportAxisDate matches active sort axis and labels Updated vs Submitted", () => {
  assert.deepEqual(reportAxisDate(updatedTicket, "updated"), {
    verb: "Updated",
    date: "2026-12-25T12:19:00Z",
  });
  assert.deepEqual(reportAxisDate(untouchedTicket, "updated"), {
    verb: "Submitted",
    date: "2026-11-14T00:57:00Z",
  });
  assert.deepEqual(reportAxisDate(updatedTicket, "newest"), {
    verb: "Submitted",
    date: "2026-11-12T08:00:00Z",
  });
  assert.deepEqual(reportAxisDate(updatedTicket, "oldest"), {
    verb: "Submitted",
    date: "2026-11-12T08:00:00Z",
  });
});

test("groupReportsByMonth stays strictly consistent with sort axis and groups status when sorting by status", () => {
  const byUpdated = groupReportsByMonth([updatedTicket, untouchedTicket], "updated");
  assert.deepEqual(
    byUpdated.map((s) => s.title),
    ["December 2026", "November 2026"],
  );

  const byNewest = groupReportsByMonth([updatedTicket, untouchedTicket], "newest");
  assert.deepEqual(
    byNewest.map((s) => s.title),
    ["November 2026"],
  );

  const byStatus = groupReportsByMonth([updatedTicket], "status");
  assert.equal(byStatus.length, 1);
  assert.equal(byStatus[0].key, "status:verified");
});

test("groupReportsByRecency puts Dec 25 updated ticket in This week under updated sort and Earlier under newest sort", () => {
  const updatedSections = groupReportsByRecency([updatedTicket], "updated", NOW);
  assert.deepEqual(
    updatedSections.map((s) => s.title),
    ["This week"],
  );

  const newestSections = groupReportsByRecency([updatedTicket], "newest", NOW);
  assert.deepEqual(
    newestSections.map((s) => s.title),
    ["Earlier"],
  );
});
