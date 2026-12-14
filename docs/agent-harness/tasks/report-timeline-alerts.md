# Report timeline alert refinement

- Follow-up 2026-12-14: the paired `codex/rejection-reasons` task branches show explicitly published rejection reasons at their matching step and support Staff-confirmed completed-work closure. Staff API must precede Mobile; see Staff's `report-rejection-matching.md` handoff. Historical unmarked free text remains private. No production or device acceptance has been established for this follow-up.

- Owner: Mobile; branch `codex/mobile-timeline-alerts`, based on the published `v1.10.0-alpha` source.
- Scope: ordinary closure text stays in the timeline description. Meaningful closure reasons remain alerts; existing rejected reason, active incident, and published Service Memo update alerts remain available. The normal no-response fixture no longer asserts an active incident; `closed-linked` remains a deliberate combined example. No shared API or database changes.
- Verification: 700 tests pass, one missing-sibling check skipped; the separate Staff-sibling harness check, typecheck, scoped lint, and rendered closure fixtures pass. Graphify was refreshed separately.
- Remaining: publish a minor alpha release after verification; physical-device acceptance is separate. Preserve unrelated checkouts, local artifacts, signing material, and saved data.
