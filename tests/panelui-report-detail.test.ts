import test from "node:test";
import assert from "node:assert/strict";
import {
  consumerClosureNote,
  consumerClosureAlert,
  memoUpdatesByHistoryId,
  reportTimelineDescription,
  reportRejectionAlert,
  reportDetailScope,
  reportTimelineRows,
  reportRejectionReason,
  reportAccessUnavailable,
  publishedRestorationEstimate,
} from "../src/features/reports/detail-presentation.ts";
import {
  clampEvidenceIndex,
  isViewableEvidenceUri,
} from "../src/features/reports/components/evidence-photo-state.ts";

const report = {
  status: "in_progress" as const,
  createdAt: "2026-10-07T00:00:00Z",
  history: [],
};

test("closure explanation keeps the recorded reason and offers a next step", () => {
  const result = consumerClosureNote("Consumer no response: No answer to calls");
  assert.equal(result.title, "Consumer no response");
  assert.match(result.description, /No answer to calls\./);
  assert.match(result.description, /contact ALECO or submit a new report/);
  assert.match(consumerClosureNote("Consumer no response: Gate locked. Called twice!").description, /Gate locked\. Called twice!/);
  assert.deepEqual(consumerClosureNote("Closed after follow-up"), { title: "Closure notes", description: "Closed after follow-up" });
  assert.equal(consumerClosureNote("Consumer no response: ").description, "Consumer no response: ");
});

test("routine closed status is plain text while meaningful closure reasons are alerts", () => {
  for (const note of [null, undefined, "", "   ", "Your report has been closed.", "  YOUR REPORT HAS BEEN CLOSED  ", "This report is closed.", "Consumer no response: "]) {
    assert.equal(consumerClosureAlert(note), null);
  }
  assert.equal(consumerClosureAlert(" Consumer no response: No answer to calls. ")?.title, "Consumer no response");
  assert.deepEqual(consumerClosureAlert("Closed after follow-up"), { title: "Closure notes", description: "Closed after follow-up" });
  const rows = reportTimelineRows({ status: "closed", history: [] });
  assert.equal(consumerClosureAlert(rows[0].note), null);
  assert.equal(reportTimelineDescription(rows[0]), "This report is closed.");
  assert.equal(reportTimelineDescription({ status: "closed", current: true, note: "Your report has been closed." }), "Your report has been closed.");
});

test("rejection alerts show published current and historical reasons without repeating generic copy", () => {
  const current = { status: "rejected" as const, current: true, note: "Your report could not be accepted." };
  assert.equal(reportRejectionAlert(current, "Other — Please update the address."), "Other — Please update the address.");
  assert.equal(reportRejectionAlert(current, null), null);
  assert.equal(reportRejectionAlert({ ...current, current: false, note: "Duplicate report" }, "different current reason"), "Duplicate report");
  assert.equal(reportTimelineDescription({ ...current, current: false, note: "Duplicate report" }), "ALECO could not accept the report.");
  assert.equal(reportRejectionAlert({ status: "closed", current: true, note: "Other" }, "reason"), null);
});

test("missing history shows only the confirmed current status without inventing its timestamp", () => {
  const rows = reportTimelineRows(report);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].status, "in_progress");
  assert.equal(rows[0].changedAt, null);
  assert.equal(rows[0].current, true);
  assert.doesNotMatch(rows[0].note!, /crew|arrival|ETA/i);
});

test("real history remains in server order and missing current history has no guessed date", () => {
  const rows = reportTimelineRows({
    ...report,
    history: [
      {
        id: "review",
        fromStatus: null,
        toStatus: "under_review",
        changedAt: "2026-10-07T00:00:00Z",
        note: null,
      },
      {
        id: "verified",
        fromStatus: "under_review",
        toStatus: "verified",
        changedAt: "invalid",
        note: "Concern checked.",
      },
    ],
  });
  assert.deepEqual(
    rows.map((r) => r.status),
    ["under_review", "verified", "in_progress"],
  );
  assert.equal(rows[0].changedAt, "2026-10-07T00:00:00Z");
  assert.equal(rows[1].changedAt, null);
  assert.equal(rows[2].changedAt, null);
  assert.equal(rows.filter((r) => r.current).length, 1);
});

test("unknown status and rejection use actual available information", () => {
  assert.equal(reportTimelineRows({ ...report, status: null })[0].status, null);
  assert.equal(reportRejectionReason({ history: [] }), null);
  assert.equal(
    reportRejectionReason({
      history: [
        {
          id: "old",
          fromStatus: null,
          toStatus: "rejected",
          changedAt: "",
          note: "First reason",
        },
        {
          id: "new",
          fromStatus: null,
          toStatus: "rejected",
          changedAt: "",
          note: "Account does not match.",
        },
      ],
    }),
    "Account does not match.",
  );
});

test("detail scope changes with login, identity, report, account and access revision", () => {
  const input = {
    principalId: "login-a",
    sessionId: "session-a",
    identityId: "identity-a",
    reportId: "report-a",
    serviceAccountId: "service-a",
    accessRevision: 2,
    authorizedServiceAccountIds: ["service-a", "service-b"],
  };
  const scope = reportDetailScope(input);
  assert.ok(scope);
  for (const field of [
    "principalId",
    "sessionId",
    "identityId",
    "reportId",
    "serviceAccountId",
    "accessRevision",
  ] as const) {
    assert.notEqual(
      reportDetailScope({
        ...input,
        [field]:
          field === "accessRevision"
            ? 3
            : field === "serviceAccountId"
              ? "service-b"
              : "different",
      }),
      scope,
    );
  }
  assert.equal(reportDetailScope({ ...input, principalId: null }), null);
  assert.equal(reportDetailScope({ ...input, identityId: null }), null);
  assert.equal(
    reportDetailScope({ ...input, serviceAccountId: "removed" }),
    null,
  );
});

test("revoked access or removed reports clear the private detail while transient errors can retain it", () => {
  for (const status of [401, 403, 404, 410])
    assert.equal(reportAccessUnavailable({ status }), true);
  for (const error of [
    new Error("Offline"),
    { status: 500 },
    { status: 429 },
    null,
  ])
    assert.equal(reportAccessUnavailable(error), false);
});

test("restoration estimates require a complete valid published window or an actual reason", () => {
  const update = {
    estimateStartAt: null,
    estimateEndAt: null,
    estimateUnavailableReason: null,
  };
  assert.equal(
    publishedRestorationEstimate(update),
    "Restoration time has not been confirmed.",
  );
  assert.equal(
    publishedRestorationEstimate({
      ...update,
      estimateUnavailableReason: "Awaiting field assessment.",
    }),
    "Awaiting field assessment.",
  );
  assert.equal(
    publishedRestorationEstimate({
      ...update,
      estimateStartAt: "2026-10-07T00:00:00Z",
    }),
    "Restoration time has not been confirmed.",
  );
  assert.equal(
    publishedRestorationEstimate({
      ...update,
      estimateStartAt: "2026-10-07T00:00:00Z",
      estimateEndAt: "invalid",
    }),
    "Restoration time has not been confirmed.",
  );
  assert.match(
    publishedRestorationEstimate({
      ...update,
      estimateStartAt: "2026-10-07T00:00:00Z",
      estimateEndAt: "2026-10-07T02:00:00Z",
    }),
    / to /,
  );
});

test("evidence indices and URIs cannot expose storage object keys or an invalid photo", () => {
  assert.equal(clampEvidenceIndex(-1, 3), 0);
  assert.equal(clampEvidenceIndex(8, 3), 2);
  assert.equal(clampEvidenceIndex(NaN, 3), 0);
  assert.equal(clampEvidenceIndex(0, 0), 0);
  for (const uri of [
    "https://evidence.example/signed.webp",
    "file:///photo.webp",
    "content://photo/1",
    "blob:https://preview/photo",
    "/assets/?unstable_path=.%2Fassets%2Faleconnect%2Freport.png",
  ])
    assert.equal(isViewableEvidenceUri(uri), true);
  for (const uri of [
    "",
    "ticket-evidence/private/object.webp",
    "/assets/?unstable_path=.%2Fassets%2F..%2Fprivate.png",
    "javascript:alert(1)",
    "https://",
  ])
    assert.equal(isViewableEvidenceUri(uri), false);
});


test("memo updates stay in their actual repeated status interval and deduplicate by id", () => {
  const history = [
    { id: "v1", fromStatus: "under_review" as const, toStatus: "verified" as const, changedAt: "2026-10-07T01:00:00Z", note: null },
    { id: "d1", fromStatus: "verified" as const, toStatus: "dispatched" as const, changedAt: "2026-10-07T02:00:00Z", note: null },
    { id: "v2", fromStatus: "dispatched" as const, toStatus: "verified" as const, changedAt: "2026-10-07T03:00:00Z", note: null },
  ];
  const update = (id: string, publishedAt: string) => ({ id, appliesToReportAtPublication: true, type: "additional_detail" as const, body: id, publishedAt, operationalPhase: null, estimateStartAt: null, estimateEndAt: null, estimateUnavailableReason: null, nextUpdateDueAt: null, classification: null });
  const input = { status: "verified" as const, history, consumerUpdates: [update("later", "2026-10-07T03:30:00Z"), update("first", "2026-10-07T01:30:00Z"), update("later", "2026-10-07T03:30:00Z"), update("tie", "2026-10-07T02:00:00Z"), update("early", "2026-10-07T00:30:00Z")] };
  const placed = memoUpdatesByHistoryId(input);
  assert.deepEqual(Object.keys(placed), ["v2", "v1"]);
  assert.deepEqual(placed.v1.map(item => item.id), ["first"]);
  assert.deepEqual(placed.v2.map(item => item.id), ["later"]);
  assert.deepEqual(memoUpdatesByHistoryId({ ...input, history: history.map((h, i) => i === 1 ? { ...h, changedAt: "invalid" } : h) }), {});
  assert.deepEqual(memoUpdatesByHistoryId({ ...input, history: history.map((h, i) => i === 1 ? { ...h, fromStatus: "resolved" as const } : h) }), {});
  assert.equal(memoUpdatesByHistoryId({ ...input, status: "closed" }).v2, undefined);
  assert.deepEqual(memoUpdatesByHistoryId({ ...input, consumerUpdates: [update("unlinked", "2026-10-07T01:30:00Z")].map(item => ({ ...item, appliesToReportAtPublication: false })) }), {});
  assert.deepEqual(memoUpdatesByHistoryId({ ...input, consumerUpdates: [update("legacy", "2026-10-07T01:30:00Z")].map(item => ({ ...item, appliesToReportAtPublication: undefined })) }), {});
});


test("reached steps retain their descriptions after the current status advances", () => {
  const history = [{ id: "v", fromStatus: "under_review" as const, toStatus: "verified" as const, changedAt: "2026-10-07T01:00:00Z", note: null }];
  const rows = reportTimelineRows({ status: "dispatched", history });
  assert.equal(rows[0].current, false);
  assert.equal(reportTimelineDescription(rows[0]), "ALECO has validated the concern for action.");
  assert.equal(reportTimelineDescription(rows[1]), "A field crew has been assigned to your concern.");
});
