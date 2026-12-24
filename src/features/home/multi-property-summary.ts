export type PropertyOutageInput = {
  readonly serviceAccountId: string;
  readonly label: string;
  readonly matchState: "matched" | "no_confirmed_match" | "coverage_unknown";
  readonly activeCount: number;
};

export type MultiPropertyOutageSummary = {
  readonly affectedCount: number;
  readonly items: readonly (PropertyOutageInput & {
    readonly tone: "warning" | "success" | "muted";
    readonly summary: string;
  })[];
};

export function summarizeMultiPropertyOutages(
  accounts: readonly PropertyOutageInput[],
): MultiPropertyOutageSummary {
  const items = accounts.map((account) => {
    if (account.matchState === "matched" && account.activeCount > 0) {
      return {
        ...account,
        tone: "warning" as const,
        summary: `${account.activeCount} active notice${account.activeCount === 1 ? "" : "s"}`,
      };
    }
    if (account.matchState === "no_confirmed_match") {
      return { ...account, tone: "success" as const, summary: "No confirmed outage" };
    }
    return { ...account, tone: "muted" as const, summary: "Coverage check pending" };
  });

  return {
    affectedCount: items.filter((item) => item.tone === "warning").length,
    items,
  };
}
