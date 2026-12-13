import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("report detail parser supports general consumer updates and legacy public-update fallback", async () => {
  const { parseReportDetailResponse } = await import(
    new URL("../src/features/reports/data.ts", import.meta.url)
  );
  const base = {
    id: "ticket-1",
    ticketNumber: "ALECO-260802-00001",
    title: "Voltage issue",
    status: "in_progress",
    createdAt: "2026-08-02T00:00:00.000Z",
    typeId: "type-1",
    typeTitle: "Voltage issue",
    categoryId: "category-1",
    categoryTitle: "Power quality",
    history: [],
    publicUpdates: [],
  };

  const general = parseReportDetailResponse({
    report: {
      ...base,
      consumerUpdates: [
        {
          id: "addendum-correction",
          type: "correction",
          body: "Correction: the affected location is Purok 6.",
          publishedAt: "2026-08-18T05:00:00.000Z",
          operationalPhase: null,
          estimateStartAt: null,
          estimateEndAt: null,
          estimateUnavailableReason: null,
          nextUpdateDueAt: null,
          classification: null,
        },
      ],
    },
  });
  assert.equal(general.consumerUpdates.length, 1);
  assert.equal(general.consumerUpdates[0].type, "correction");
  assert.equal(general.consumerUpdates[0].operationalPhase, null);
  assert.equal(general.consumerUpdates[0].nextUpdateDueAt, null);

  const legacy = parseReportDetailResponse({
    report: {
      ...base,
      publicUpdates: [
        {
          id: "legacy-progress",
          phase: "assessing_damage",
          publicNote: "Crew is checking the affected line.",
          estimateStartAt: null,
          estimateEndAt: null,
          estimateUnavailableReason: "Awaiting field assessment.",
          nextUpdateDueAt: "2026-08-18T06:00:00.000Z",
          classification: "standard",
          publishedAt: "2026-08-18T05:00:00.000Z",
        },
      ],
    },
  });
  assert.equal(legacy.consumerUpdates.length, 1);
  assert.equal(legacy.consumerUpdates[0].id, "legacy-progress");
  assert.equal(legacy.consumerUpdates[0].type, "operational_note");
  assert.equal(legacy.consumerUpdates[0].body, "Crew is checking the affected line.");
  assert.equal(legacy.consumerUpdates[0].operationalPhase, "assessing_damage");
});

test("report detail parser rejects incomplete wrappers and never exposes object keys", async () => {
  const { parseReportDetailResponse } = await import(
    new URL("../src/features/reports/data.ts", import.meta.url)
  );
  const base = {
    id: "ticket-1",
    ticketNumber: "ALECO-260802-00001",
    title: "Voltage issue",
    status: "under_review",
    createdAt: "2026-08-02T00:00:00.000Z",
    typeId: "type-1",
    typeTitle: "Voltage issue",
    categoryId: "category-1",
    categoryTitle: "Power quality",
    history: [],
    publicUpdates: [],
    imageUrls: [
      "ticket-evidence/consumer/draft/1.webp",
      "https://evidence.example/1.webp",
    ],
  };

  assert.deepEqual(parseReportDetailResponse({ report: base }).imageUrls, [
    "https://evidence.example/1.webp",
  ]);
  assert.equal(
    parseReportDetailResponse({
      report: { ...base, imageUrlsExpiresAt: "2026-08-13T08:00:00" },
    }).imageUrlsExpiresAt,
    null,
  );
  assert.equal(
    parseReportDetailResponse({
      report: { ...base, imageUrlsExpiresAt: "2026-08-13T08:00:00.000Z" },
    }).imageUrlsExpiresAt,
    "2026-08-13T08:00:00.000Z",
  );
  assert.throws(
    () => parseReportDetailResponse({ report: { ...base, ticketNumber: "" } }),
    /incomplete/i,
  );
});

test("report detail normalizes the optional Service Memo message and limits it to verified updates", async () => {
  const {
    buildReportDetailTimeline,
    parseReportDetailResponse,
    consumerMessageTimelineIndex,
  } = await import(new URL("../src/features/reports/data.ts", import.meta.url));
  const base = {
    id: "ticket-1",
    ticketNumber: "ALECO-260802-00001",
    title: "Voltage issue",
    status: "verified",
    createdAt: "2026-08-02T00:00:00.000Z",
    typeId: "type-1",
    typeTitle: "Voltage issue",
    categoryId: "category-1",
    categoryTitle: "Power quality",
    history: [],
    publicUpdates: [],
  };

  assert.equal(
    parseReportDetailResponse({
      report: { ...base, consumerMessage: "  Repairs are being coordinated.  " },
    }).consumerMessage,
    "Repairs are being coordinated.",
  );
  assert.equal(
    parseReportDetailResponse({ report: { ...base, consumerMessage: { text: "private" } } })
      .consumerMessage,
    null,
  );
  assert.equal(parseReportDetailResponse({ report: base }).consumerMessage, null);

  const timeline = [
    {
      id: "verified-earlier",
      fromStatus: "under_review",
      toStatus: "verified",
      note: null,
      changedAt: "2026-08-13T01:00:00.000Z",
    },
    {
      id: "in-progress",
      fromStatus: "verified",
      toStatus: "in_progress",
      note: null,
      changedAt: "2026-08-13T02:00:00.000Z",
    },
    {
      id: "verified-latest",
      fromStatus: "in_progress",
      toStatus: "verified",
      note: null,
      changedAt: "2026-08-13T03:00:00.000Z",
    },
  ];
  assert.equal(
    consumerMessageTimelineIndex(timeline, "Repairs are being coordinated."),
    2,
  );
  assert.equal(
    consumerMessageTimelineIndex([timeline[1]], "Repairs are being coordinated."),
    null,
  );
  assert.equal(
    consumerMessageTimelineIndex(
      buildReportDetailTimeline([], "verified", base.createdAt),
      "Repairs are being coordinated.",
    ),
    0,
  );
  assert.equal(
    consumerMessageTimelineIndex(
      [
        { ...timeline[0], changedAt: "2026-08-13T04:00:00.000Z" },
        { ...timeline[2], changedAt: "2026-08-13T04:00:00.000Z" },
      ],
      "Repairs are being coordinated.",
    ),
    1,
  );
  assert.equal(
    consumerMessageTimelineIndex(
      [
        { ...timeline[0], changedAt: "2026-08-13T03:00:00.000Z" },
        { ...timeline[2], changedAt: "2026-08-14T04:00:00" },
      ],
      "Repairs are being coordinated.",
    ),
    0,
  );
});

test("report detail uses later history order when all verified timestamps are invalid", async () => {
  const { consumerMessageTimelineIndex } = await import(
    new URL("../src/features/reports/data.ts", import.meta.url)
  );

  assert.equal(
    consumerMessageTimelineIndex(
      [
        { toStatus: "verified", changedAt: "not an instant" },
        { toStatus: "verified", changedAt: "2026-08-14T04:00:00" },
      ],
      "Repairs are being coordinated.",
    ),
    1,
  );
});


test("incident linkage requires an explicit boolean and never follows the message", async () => {
  const { parseReportDetailResponse } = await import(new URL("../src/features/reports/data.ts", import.meta.url));
  const base = { id: "t", ticketNumber: "T-1", title: "Issue", status: "verified", createdAt: "2026-01-01T00:00:00Z", typeId: "type", typeTitle: "Issue", categoryId: "c", categoryTitle: "Category", history: [], publicUpdates: [], consumerMessage: "Linked to an active incident" };
  for (const [value, expected] of [[true,true], [false,false], [null,null], [undefined,null], ["true",null], [1,null]]) {
    assert.equal(parseReportDetailResponse({ report: { ...base, linkedToActiveIncident: value } }).linkedToActiveIncident, expected);
  }
});


test("memo placement metadata is optional and requires an explicit boolean", async () => {
  const { parseReportDetailResponse } = await import(new URL("../src/features/reports/data.ts", import.meta.url));
  const base = { id:"t", ticketNumber:"T-1", title:"Issue", status:"verified", createdAt:"2026-01-01T00:00:00Z", typeId:"type", typeTitle:"Issue", categoryId:"c", categoryTitle:"Category", history:[], publicUpdates:[] };
  for (const [value, expected] of [[true,true], [false,false], [null,null], [undefined,null], ["true",null]]) {
    const item = {id:"update-1", type:"additional_detail", body:"Published detail", publishedAt:"2026-01-01T01:00:00Z", appliesToReportAtPublication:value};
    assert.equal(parseReportDetailResponse({report:{...base,consumerUpdates:[item,item]}}).consumerUpdates.length, 1);
    assert.equal(parseReportDetailResponse({report:{...base,consumerUpdates:[item]}}).consumerUpdates[0].appliesToReportAtPublication, expected);
  }
});


test("consumer DTO places only owner-linked published updates in their actual status interval", async () => {
  const { parseReportDetailResponse } = await import(new URL("../src/features/reports/data.ts", import.meta.url));
  const { memoUpdatesByHistoryId } = await import(new URL("../src/features/reports/detail-presentation.ts", import.meta.url));
  const update = (id, publishedAt, appliesToReportAtPublication) => ({ id, type:"additional_detail", body:"Consumer-visible detail", publishedAt, appliesToReportAtPublication });
  const report = { id:"t", ticketNumber:"T-1", title:"Issue", status:"verified", createdAt:"2026-01-01T00:00:00Z", typeId:"type", typeTitle:"Issue", categoryId:"c", categoryTitle:"Category", publicUpdates:[], linkedToActiveIncident:true,
    history:[
      {id:"v1",fromStatus:"under_review",toStatus:"verified",changedAt:"2026-01-01T01:00:00Z",note:null},
      {id:"d1",fromStatus:"verified",toStatus:"dispatched",changedAt:"2026-01-01T02:00:00Z",note:null},
      {id:"v2",fromStatus:"dispatched",toStatus:"verified",changedAt:"2026-01-01T03:00:00Z",note:null}],
    consumerUpdates:[update("first","2026-01-01T01:30:00Z",true),update("later","2026-01-01T03:30:00Z",true),update("later","2026-01-01T03:30:00Z",true),update("before-link","2026-01-01T01:40:00Z",false),update("legacy","2026-01-01T01:45:00Z",undefined),update("tie","2026-01-01T02:00:00Z",true)] };
  const parsed = parseReportDetailResponse({report});
  const placed = memoUpdatesByHistoryId(parsed);
  assert.equal(parsed.linkedToActiveIncident,true);
  assert.deepEqual(placed.v1.map(item=>item.id),["first"]);
  assert.deepEqual(placed.v2.map(item=>item.id),["later"]);
  assert.equal(parsed.consumerUpdates.length,5);
  assert.equal(Object.values(placed).flat().some(item=>["before-link","legacy","tie"].includes(item.id)),false);
});
