# Report timeline alert refinement

- Follow-up 2026-12-14: Staff 2.2.0-alpha was deployed before Mobile 1.12.0-alpha was published. The matching-step rejection reasons and Staff-confirmed completed-work closure are included; historical unmarked free text remains private. Android code 88 and unsigned iOS build 88 passed the release workflow and checksum verification; the Android APK was copied to `C:/Users/Justine/Desktop/AleconnectApps`. Authenticated production and device acceptance remain unverified. See Staff's `report-rejection-matching.md` handoff.

- Owner: Mobile; branch `codex/mobile-timeline-alerts`, based on the published `v1.10.0-alpha` source.
- Scope: ordinary closure text stays in the timeline description. Meaningful closure reasons remain alerts; existing rejected reason, active incident, and published Service Memo update alerts remain available. The normal no-response fixture no longer asserts an active incident; `closed-linked` remains a deliberate combined example. No shared API or database changes.
- Verification: 700 tests pass, one missing-sibling check skipped; the separate Staff-sibling harness check, typecheck, scoped lint, and rendered closure fixtures pass. Graphify was refreshed separately.
- Remaining: publish a minor alpha release after verification; physical-device acceptance is separate. Preserve unrelated checkouts, local artifacts, signing material, and saved data.
