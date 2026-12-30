import assert from "node:assert/strict";
import test from "node:test";
import { selectHighlightedUpdate } from "../src/features/advisories/presentation.ts";

const NOW = Date.parse("2026-12-30T10:00:00Z");

const baseAdvisory = (overrides = {}) => ({
  kind: "advisory",
  id: "adv-1",
  controlNumber: "AD-001",
  type: "scheduled_outage",
  title: "Scheduled interruption",
  content: "Planned line work",
  severity: "medium",
  audience: "Legazpi City",
  effectiveAt: null,
  expiresAt: null,
  scheduledStartAt: "2026-12-31T00:00:00Z",
  scheduledEndAt: "2026-12-31T04:00:00Z",
  publishedAt: "2026-12-30T08:00:00Z",
  ...overrides,
});

const basePost = (overrides = {}) => ({
  kind: "facebook_post",
  id: "post-1",
  message: "Community safety reminder",
  photos: [],
  publishedAt: "2026-12-30T09:00:00Z",
  permalink: null,
  pageName: "ALECO",
  topic: "communications",
  ...overrides,
});

test("location match elevates relevant advisory above non-local high-severity item", () => {
  const local = baseAdvisory({
    id: "local",
    severity: "low",
    type: "maintenance",
    audience: "Brgy. Agol, Pio Duran",
    publishedAt: "2026-12-30T06:00:00Z",
  });
  const farUrgent = baseAdvisory({
    id: "far",
    severity: "high",
    type: "scheduled_outage",
    audience: "Tiwi",
    publishedAt: "2026-12-30T09:30:00Z",
  });

  const picked = selectHighlightedUpdate([farUrgent, local], ["Purok 1, Agol, Pio Duran"], NOW);
  assert.equal(picked?.item.id, "local");
  assert.equal(picked?.reason, "near_you");
});

test("high-severity unscheduled outage beats newer feed post when no location matches", () => {
  const outage = baseAdvisory({
    id: "outage",
    severity: "high",
    type: "unscheduled_outage",
    audience: "All service areas",
    publishedAt: "2026-12-30T07:00:00Z",
  });
  const post = basePost({
    id: "post",
    publishedAt: "2026-12-30T09:50:00Z",
  });

  const picked = selectHighlightedUpdate([post, outage], [], NOW);
  assert.equal(picked?.item.id, "outage");
  assert.equal(picked?.reason, "urgent");
});

test("feed post can be selected when feed is the only category or highest scoring", () => {
  const post = basePost({ id: "post-local", message: "Billing office in Pio Duran open today." });
  const picked = selectHighlightedUpdate([post], ["Purok 1, Agol, Pio Duran"], NOW);
  assert.equal(picked?.item.id, "post-local");
  assert.equal(picked?.reason, "near_you");

  const generic = selectHighlightedUpdate([basePost({ id: "post-gen" })], [], NOW);
  assert.equal(generic?.item.id, "post-gen");
  assert.equal(generic?.reason, "latest");
});

test("returns null when feed list is empty", () => {
  assert.equal(selectHighlightedUpdate([], ["Agol, Pio Duran"], NOW), null);
});
