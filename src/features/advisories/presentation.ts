import type { MobileAdvisory } from "@/services/advisories";
import type {
  MobilePublicUpdate,
  MobilePublicUpdatesPage,
} from "@/services/public-updates";
export function updateTopicLabel(topic: string | null | undefined) {
  const labels: Record<string, string> = { general: "General", billing: "Billing", communications: "Communications" };
  return topic && Object.hasOwn(labels, topic) ? labels[topic] : topic ?? "ALECO feed";
}
export function advisoryTypeLabel(type: string | null) {
  return (
    (
      {
        scheduled_outage: "Scheduled interruption",
        unscheduled_outage: "Unscheduled interruption",
        restoration: "Power restored",
        maintenance: "Maintenance",
        weather_advisory: "Weather advisory",
        general: "Information",
      } as Record<string, string>
    )[type ?? ""] ?? "Advisory"
  );
}
export function advisorySchedule(item: MobileAdvisory) {
  const valid = (value: string | null) =>
    value && Number.isFinite(Date.parse(value)) ? value : null;
  if (item.type === "restoration") {
    const start = valid(item.scheduledEndAt);
    return start ? { label: "Restored at", start, end: null } : null;
  }
  if (
    !["scheduled_outage", "unscheduled_outage", "maintenance"].includes(
      item.type ?? "",
    )
  )
    return null;
  const start = valid(item.scheduledStartAt),
    end = valid(item.scheduledEndAt);
  return start || end ? { label: "Interruption schedule", start, end } : null;
}
export function matchesUpdate(
  item: MobilePublicUpdate,
  query: string,
  tab = "all",
) {
  if (
    (tab === "advisories" && item.kind !== "advisory") ||
    (tab === "feed" && item.kind !== "facebook_post")
  )
    return false;
  const text =
    item.kind === "advisory"
      ? [item.title, item.content, item.audience, item.controlNumber, item.topic].join(" ")
      : [item.message, updateTopicLabel(item.topic)].join(" ");
  return text.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
}
export function advisoryCardTitle(item: MobileAdvisory) {
  return ["scheduled_outage", "unscheduled_outage", "restoration", "maintenance"].includes(item.type ?? "")
    ? advisoryTypeLabel(item.type) : item.title.trim() || advisoryTypeLabel(item.type);
}
export function updateRoute(item: MobilePublicUpdate) {
  return item.kind === "advisory"
    ? { pathname: "/advisory/[id]" as const, params: { id: item.id } }
    : { pathname: "/advisory/post/[id]" as const, params: { id: item.id } };
}
const MAX_CURSOR_SCAN_PAGES = 5;

export async function findPublicPost(
  id: string,
  readPage: (cursor: string | null) => Promise<MobilePublicUpdatesPage>,
) {
  if (!id) return null;
  let cursor: string | null = null;
  const seen = new Set<string>();
  for (let pageCount = 0; pageCount < MAX_CURSOR_SCAN_PAGES; pageCount += 1) {
    const page = await readPage(cursor);
    const post = page.items.find(
      (item) => item.kind === "facebook_post" && item.id === id,
    );
    if (post?.kind === "facebook_post") return post;
    if (!page.nextCursor) return null;
    if (seen.has(page.nextCursor))
      throw new Error("Updates changed. Refresh and try again.");
    seen.add(page.nextCursor);
    cursor = page.nextCursor;
  }
  return null;
}
export async function readUpdate<T>(read: () => Promise<T | null>) {
  try {
    const item = await read();
    return { item, unavailable: !item, signIn: false };
  } catch (error) {
    const status = (error as { status?: number })?.status;
    if ([401, 403, 404].includes(status ?? 0))
      return {
        item: null,
        unavailable: status !== 401,
        signIn: status === 401,
      };
    throw error;
  }
}
export function safePublicUrl(value: string) {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export type HighlightReason = "near_you" | "urgent" | "active_outage" | "latest";

const IGNORED_LOCATION_TOKENS = new Set([
  "purok",
  "zone",
  "sitio",
  "brgy",
  "barangay",
  "street",
  "st",
  "road",
  "rd",
  "avenue",
  "ave",
  "city",
  "of",
  "the",
  "albay",
  "all",
  "consumers",
  "service",
  "areas",
  "area",
  "phase",
  "block",
  "lot",
  "no",
]);

function extractLocationTokens(addresses: readonly (string | null | undefined)[]): string[] {
  const tokens = new Set<string>();
  for (const raw of addresses) {
    if (!raw) continue;
    const parts = raw
      .toLocaleLowerCase()
      .split(/[,./;]+/)
      .map((part) => part.trim())
      .filter(Boolean);
    for (const part of parts) {
      const cleaned = part.replace(/\b(purok|zone|sitio|brgy\.?|barangay|city of)\b/gi, "").trim();
      if (cleaned.length >= 4 && !IGNORED_LOCATION_TOKENS.has(cleaned) && !/^\d+$/.test(cleaned)) {
        tokens.add(cleaned);
      }
      for (const word of cleaned.split(/\s+/)) {
        if (word.length >= 4 && !IGNORED_LOCATION_TOKENS.has(word) && !/^\d+$/.test(word)) {
          tokens.add(word);
        }
      }
    }
  }
  return [...tokens];
}

function updateTimestamp(item: MobilePublicUpdate): number {
  const parsed = Date.parse(item.publishedAt);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Selects the single most relevant advisory or feed post based on consumer
 * service-account location, severity/urgency, active schedule, and recency.
 */
export function selectHighlightedUpdate(
  items: readonly MobilePublicUpdate[],
  accountAddresses: readonly (string | null | undefined)[] = [],
  now = Date.now(),
): { item: MobilePublicUpdate; reason: HighlightReason } | null {
  if (!items.length) return null;
  const locationTokens = extractLocationTokens(accountAddresses);

  let best: { item: MobilePublicUpdate; reason: HighlightReason; score: number; ts: number } | null = null;

  for (const item of items) {
    let score = 0;
    const ts = updateTimestamp(item);
    const haystack = (
      item.kind === "advisory"
        ? [item.audience, item.title, item.content].filter(Boolean).join(" ")
        : [item.message, item.pageName].filter(Boolean).join(" ")
    ).toLocaleLowerCase();

    const matchedLocation =
      locationTokens.length > 0 &&
      locationTokens.some((token) => haystack.includes(token));
    if (matchedLocation) score += 60;

    let isUrgent = false;
    let isActiveOutage = false;

    if (item.kind === "advisory") {
      if (item.severity === "critical") {
        score += 50;
        isUrgent = true;
      } else if (item.severity === "high") {
        score += 35;
        isUrgent = true;
      } else if (item.severity === "medium") {
        score += 15;
      }

      if (item.type === "unscheduled_outage") {
        score += 30;
        isActiveOutage = true;
      } else if (item.type === "weather_advisory") {
        score += 22;
      } else if (item.type === "scheduled_outage") {
        score += 18;
        const startMs = item.scheduledStartAt ? Date.parse(item.scheduledStartAt) : NaN;
        const endMs = item.scheduledEndAt ? Date.parse(item.scheduledEndAt) : NaN;
        if (
          Number.isFinite(startMs) &&
          startMs <= now + 24 * 60 * 60 * 1000 &&
          (!Number.isFinite(endMs) || endMs >= now)
        ) {
          score += 10;
          isActiveOutage = true;
        }
      } else if (item.type === "maintenance") {
        score += 10;
      } else if (item.type === "restoration") {
        score += 8;
      }
    } else {
      if (item.photos.length > 0) score += 4;
      if (item.topic === "billing" || item.topic === "communications") score += 2;
    }

    if (ts > 0) {
      const ageHours = (now - ts) / (60 * 60 * 1000);
      if (ageHours >= -1 && ageHours <= 6) score += 20;
      else if (ageHours <= 24) score += 14;
      else if (ageHours <= 72) score += 8;
      else if (ageHours <= 168) score += 4;
    }

    const reason: HighlightReason = matchedLocation
      ? "near_you"
      : isUrgent
        ? "urgent"
        : isActiveOutage
          ? "active_outage"
          : "latest";

    if (
      !best ||
      score > best.score ||
      (score === best.score && ts > best.ts)
    ) {
      best = { item, reason, score, ts };
    }
  }

  return best ? { item: best.item, reason: best.reason } : null;
}
