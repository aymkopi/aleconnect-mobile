import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";
import { advisorySchedule, advisoryCardTitle, updateTopicLabel } from "../src/features/advisories/presentation.ts";
import { parseApiInstant } from "../src/utils/manila-time.ts";
import { consumerTicketStatusLabel, reportCardDate } from "../src/features/reports/data.ts";
const source = await readFile(
  new URL("../src/features/advisories/publisher-card.tsx", import.meta.url),
  "utf8",
);
let fontScale = 1;
const rangeCalls = [],
  jsx = (type, props) => ({ type, props });
const mocks = {
    "./presentation": { advisorySchedule, advisoryCardTitle, updateTopicLabel },
    "@/components/activity-card": { ActivityCard: "ActivityCard" },
    "react/jsx-runtime": { jsx, jsxs: jsx },
    "react-native": { Pressable: "Pressable", View: "View", useWindowDimensions: () => ({ fontScale }) },
    "lucide-react-native": {
      ChevronRight: "Chevron",
      Zap: "Zap",
      MapPin: "MapPin",
    },
    "@/components/panelui/text": { Text: "Text" },
    "@/components/panelui/badge": { Badge: "Badge" },
    "@/hooks/use-app-colors": { useAppColors: () => ["blue"] },
    "@/components/soft-radial": { SoftRadial: "Radial" },
    "@/utils/manila-time": {
      parseApiInstant,
      formatManilaDateTime: () => "Published date",
      formatManilaAdvisoryInterruptionRange: (start, end) => {
        rangeCalls.push([start, end]);
        return end ? "Start – End" : "Starts at time";
      },
    },
  };
function evaluateComponent(code, dependencies = mocks) {
  const exports = {};
  new Function(
  "require",
  "exports",
  ts.transpileModule(code, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
    },
  }).outputText,
  )((id) => dependencies[id], exports);
  return exports;
}
const exports = evaluateComponent(source);
function text(node) {
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(text).join(" ");
  return node && typeof node === "object" ? text(node.props?.children) : "";
}
test("scheduled publisher cards use source range, including unknown restoration time", () => {
  for (const end of ["2026-10-07T09:00:00Z", null]) {
    const tree = exports.PublisherCard({
      item: {
        kind: "advisory",
        title: "Scheduled interruption",
        type: "scheduled_outage",
        scheduledStartAt: "2026-10-07T00:00:00Z",
        scheduledEndAt: end,
        severity: "high",
        audience: "Rawis",
      },
      onPress() {},
    });
    assert.deepEqual(rangeCalls.at(-1), ["2026-10-07T00:00:00Z", end]);
    assert.match(tree.props.metadata, end ? /Start – End/ : /Starts at time/);
    assert.equal(tree.type, "ActivityCard");
    assert.equal(tree.props.title, "Scheduled interruption");
    assert.equal(tree.props.footer, "Rawis");
    assert.equal(tree.props.badgeLabel, "Important");
  }
});
test("image-free public posts have readable publisher and summary fallbacks", () => {
  const tree = exports.PublisherCard({
    item: {
      kind: "facebook_post",
      message: "",
      pageName: null,
      photos: [],
      permalink: null,
    },
    onPress() {},
  });
  assert.equal(tree.type, "ActivityCard");
  assert.equal(tree.props.reference, "ALECO");
  assert.equal(tree.props.title, "ALECO update");
  assert.equal(tree.props.metadata, "Facebook post");
  assert.equal(tree.props.badge, undefined);
});

test("Facebook list and Home cards share layout, publisher, date and navigation", () => {
  let opened = 0;
  const item = { kind: "facebook_post", message: "Service reminder. Full post stays available in the detail.", pageName: "ALECO", topic: "general", publishedAt: "2026-10-22T01:00:00Z" };
  const card = exports.PublisherCard({ item, onPress() { opened++; } });
  assert.equal(card.type, "ActivityCard");
  assert.equal(card.props.height, undefined);
  assert.equal(card.props.reference, "ALECO");
  assert.equal(card.props.title, "Service reminder");
  assert.equal(card.props.metadata, "Published: Published date");
  assert.equal(text(card.props.badge), "General");
  assert.equal(card.props.badgeLabel, "General");
  card.props.onPress();
  assert.equal(opened, 1);
});

test("advisory cards keep their full title, footer and navigation", () => {
  const title = "Scheduled power outage affecting several barangays in Legazpi City";
  let opened = 0;
  const props = { item: { kind: "advisory", title, severity: "high", audience: "Rawis" }, onPress() { opened++; } };
  const card = exports.PublisherCard(props);
  assert.equal(card.props.height, undefined);
  assert.equal(card.props.title, title);
  assert.equal(card.props.footer, "Rawis");
  card.props.onPress();
  assert.equal(opened, 1);
});

test("advisory titles keep the type or custom title while feeders stay in the footer", () => {
  for (const [type, title, expected] of [["scheduled_outage", "Outage", "Scheduled interruption"], ["general", "Billing reminder", "Billing reminder"]]) {
    const card = exports.PublisherCard({ item: { kind: "advisory", type, title, severity: "normal", audience: "F1, F2, F3" }, onPress() {} });
    assert.equal(card.props.title, expected);
    assert.equal(card.props.footer, "F1, F2, F3");
  }
});

test("shared cards put optional location or feeders after the update date", async () => {
  const code = await readFile(new URL("../src/components/activity-card.tsx", import.meta.url), "utf8");
  const { ActivityCard } = evaluateComponent(code);
  const badge = { type: "Badge", props: { children: "Verified" } };
  for (const footer of [undefined, "Rawis, Legazpi City", "F1, F2, F3"]) {
    let opened = 0;
    const card = ActivityCard({ reference: "TK-001", title: "Primary Line", metadata: "Latest update: Today", footer, badge, badgeLabel: "Verified", onPress() { opened++; } });
    const [header, title, date, lastRow] = card.props.children.props.children;
    assert.equal(text(header), "TK-001 Verified ");
    assert.equal(text(title), "Primary Line");
    assert.equal(title.props.numberOfLines, 2);
    assert.equal(text(date), footer ? "Latest update: Today" : "");
    assert.equal(text(lastRow).trim(), footer || "Latest update: Today");
    assert.equal(card.props.accessibilityLabel, ["TK-001", "Verified", "Primary Line", "Latest update: Today", footer].filter(Boolean).join(", "));
    card.props.onPress();
    assert.equal(opened, 1);
  }
});

test("report cards restore the location and retain the legacy category fallback", async () => {
  const code = await readFile(new URL("../src/features/reports/report-card.tsx", import.meta.url), "utf8");
  const { ReportCard } = evaluateComponent(code, { ...mocks, "./data": { consumerTicketStatusLabel, reportCardDate }, "./report-status-badge": { ReportStatusBadge: "ReportStatusBadge" } });
  for (const displayAddress of ["Rawis, Legazpi City", null, "  "]) {
    const card = ReportCard({ report: { ticketNumber: "TK-001", typeTitle: "Primary Line", status: "verified", createdAt: "2026-10-22T01:00:00Z", categoryTitle: "Service concerns", displayAddress }, onPress() {} });
    assert.equal(card.props.footer, displayAddress?.trim() || "Service concerns");
    assert.equal(card.props.badgeLabel, consumerTicketStatusLabel("verified"));
  }
});


test("large-text activity cards let the title and details wrap and retain a full label", async () => {
  const code = await readFile(new URL("../src/components/activity-card.tsx", import.meta.url), "utf8");
  const { ActivityCard } = evaluateComponent(code);
  fontScale = 2;
  try {
    const props = { reference: "SO-001", title: "Scheduled interruption", metadata: "Tomorrow", footer: "First, second and third feeder", badgeLabel: "Important", onPress() {} };
    const list = ActivityCard(props);
    assert.equal(list.props.children.props.children[1].props.numberOfLines, undefined);
    assert.equal(list.props.children.props.children[2].props.numberOfLines, undefined);
    assert.equal(list.props.children.props.children[3].props.children[0].props.numberOfLines, undefined);
    assert.match(list.props.accessibilityLabel, /Important, Scheduled interruption, Tomorrow, First, second and third feeder/);
  } finally {
    fontScale = 1;
  }
});

test("blank audience and legacy Facebook formatting do not create misleading rows", () => {
  const advisory = exports.PublisherCard({ item: { kind: "advisory", title: "General", audience: "  " }, onPress() {} });
  assert.equal(advisory.props.footer, "");
  const post = exports.PublisherCard({ item: { kind: "facebook_post", pageName: "  ", message: "\n Version 1.5 is available. Read more." }, onPress() {} });
  assert.equal(post.props.reference, "ALECO");
  assert.equal(post.props.title, "Version 1.5 is available");
});

test("a legacy report announces the same fallback title and reference it shows", async () => {
  const code = await readFile(new URL("../src/features/reports/report-card.tsx", import.meta.url), "utf8");
  const { ReportCard } = evaluateComponent(code, { ...mocks, "./data": { consumerTicketStatusLabel, reportCardDate }, "./report-status-badge": { ReportStatusBadge: "ReportStatusBadge" } });
  const shared = await readFile(new URL("../src/components/activity-card.tsx", import.meta.url), "utf8");
  const { ActivityCard } = evaluateComponent(shared);
  const report = { ticketNumber: " ", title: "Legacy report", typeTitle: null, status: "verified", createdAt: "2026-10-22T01:00:00Z", unreadNotificationIds: ["1"] };
  const card = ActivityCard(ReportCard({ report, onPress() {} }).props);
  assert.match(card.props.accessibilityLabel, /^Reference pending, .*Legacy report.*Unread report update$/);
});

test("list cards use the same row spacing without reserving a blank title line", async () => {
  const code = await readFile(new URL("../src/components/activity-card.tsx", import.meta.url), "utf8");
  const { ActivityCard } = evaluateComponent(code);
  const props = { reference: "SO-001", metadata: "Tomorrow", footer: "Feeder 1", onPress() {} };
  for (const unread of [false, true]) {
    for (const title of ["Power restored", "Scheduled interruption across multiple areas of Legazpi City"]) {
      const card = ActivityCard({ ...props, title, unread });
      const [header, heading, date, lastRow] = card.props.children.props.children;
      assert.match(card.props.className, /\bp-3 gap-1\b/);
      assert.equal(card.props.style.minHeight, undefined);
      assert.equal(card.props.children.props.className, "gap-1");
      assert.equal(heading.props.numberOfLines, 2);
      assert.equal(heading.props.style.lineHeight, 20);
      assert.equal(heading.props.style.minHeight, undefined);
      const reference = header.props.children[0];
      const [footer, chevron] = lastRow.props.children;
      for (const label of [reference, date, footer]) {
        assert.equal(label.props.style.lineHeight, 16);
        assert.equal(label.props.style.includeFontPadding, false);
      }
      assert.equal(chevron.props.size, footer.props.style.lineHeight);
    }
  }
});


test("Home card measures natural content separately from its equal surface height", async () => {
  const code = await readFile(new URL("../src/components/activity-card.tsx", import.meta.url), "utf8");
  const { ActivityCard } = evaluateComponent(code);
  let measured = 0;
  const card = ActivityCard({ reference: "ALECO", title: "Update", metadata: "Today", height: 120,
    onContentHeight(value) { measured = value; }, onPress() {} });
  assert.equal(card.props.style.minHeight, 120);
  card.props.children.props.onLayout({ nativeEvent: { layout: { height: 60.2 } } });
  assert.equal(measured, 85);
});
