# Mobile service UX refinements — 2026-10-22

## Scope

Coordinated Mobile UI work with Staff's report-type-description companion. Primary checkouts, existing open work, device data and signing state are preserved.

- Session expiry uses the regular Login form immediately. Both methods, contextual help, principal-race checks and saved-report recovery remain.
- Four Home shortcuts, always two rows of two: Report an issue, Request Billing, Request Connection, Explore services. Rectangular cards keep icons on the left and two-line labels. The existing one-third header, fixed advisory/CTA heights and compact-screen scroll fallback remain.
- Explore services adds [Request Billing](https://web.alecoinc.com.ph/billing-inquiry.html). Connection opens the [official guide](https://web.alecoinc.com.ph/newconnection.html); no duplicated checklist is maintained. Pay Bills and unverified channel claims are removed; historical payment deep links redirect to Explore services.
- Report, Advisory and Facebook use the same `ActivityCard` signature. Reports retain one status badge and Latest update or Submitted date, with the location restored below. Advisory titles show their operational type or general/custom title; the existing comma-separated feeder audience is restored in its own footer.
- The branch synchronizes with newly merged PR25 and retains its shared Tour remeasurement after ancestor scrolling. The duplicate event-driven prototype is saved only in local recovery evidence; no redundant application hooks are added.
- The report account radio shows the full account number. An editable fallback remains only if the authorized profile has no number. Category/type search matches names and descriptions without changing selection, with an explicit empty state. Type descriptions tolerate absent/null values; the metadata cache key advances once so old 90-day snapshots refresh.

## Figma

[Editable pilot](https://www.figma.com/design/6uIaVRM63oHA723WKgjo5k?node-id=1438-4) is isolated on `Mobile · Service UX refinements · Pilot`. Shared component `1438:5`, Light `1438:17`, Dark `1438:63`; ten instances share the same master. Editable text properties cover reference, title, metadata and badge, with optional unread/status visibility and an icon instance-swap property. Existing pages remain intact. Auto-layout, existing variables/styles, one-line badges and content-driven cards with equal12px padding and4px row gaps are retained. Optional detail rows show Report locations and Advisory feeder lists; Facebook keeps its date-only footer.

## Compatibility and rollout

Apply and verify Staff's additive `ticket_type.description VARCHAR(500) NULL` migration before deploying its metadata reader, then release Mobile. Old Mobile ignores the extra field; new Mobile tolerates older API/cache payloads. No ticket identity, authorization, validation, priority, submission, notification or offline-queue contract changes.

The Staff script defaults to inspection; applying requires an exact database target and explicit production confirmation. It backs up the schema/catalog before DDL, fills only blank reviewed descriptions and preserves custom wording. Restore only reverts unchanged seeded descriptions and retains the additive column for deployed readers. The 27-type disposable rehearsal, production backfill and Staff API deployment are verified; see Staff PR59.

## Verification

- Passed: 572 Mobile tests, TypeScript, scoped lint with one existing warning, fixture web export, and Tour regression checks. Staff's focused 11 tests, scoped lint and production build pass after a fresh isolated lockfile install.
- Figma Light/Dark screenshots inspected; final badge reflow verified structurally and visually.
- Final exported-browser checks pass: immediate session-ended Login; exactly four Home shortcuts/no horizontal overflow at 320x640, 402x874 and 820x1180; full account numbers/no redundant input; category/type description search and empty state; shared report cards without location/repeated status. The PR25 Tour stays aligned after resize and a later 64px ancestor scroll (card284px, spotlight276px, expected8px padding), with its description visible. All API/external traffic is intercepted; no production writes.
- Both Graphify code graphs are refreshed separately from scoped source changes.

## Remaining risks and next steps

PR26 and Staff PR59 are merged with CI skipped. The user authorized the migration and Staff-first deployment, then excluded GitHub release publication/Actions. The unpublished same-signer code75 APK passed native tablet Home, official links, shared cards, full account number, live description search/empty state, and Reports Tour Back/Next scroll alignment. The signed-in session, original install/data inodes and unread report state are retained. iOS, real report submission and provider delivery remain unverified.

## Equal card padding follow-up — 2026-10-22

The tablet review prompted a shared spacing correction: remove the96px minimum height that left unused space below short card content. Both Report and Advisory list cards now hug their content with12px padding on every side and4px row gaps. Fixed-height Home carousel cards center the content stack within their existing allocation. Figma master1438:5 and ten Light/Dark instances match, with measured12px top/bottom padding and86–90px single-line height. The follow-up stays separate from merged PR26; Actions/releases remain excluded. Native reinspection passes for all three card types, including Reports Tour alignment after automatic scrolling.

### Facebook cards

Facebook list/search/Home cards now use the same `ActivityCard` as reports and advisories: publisher reference, first-sentence title, Published date (or neutral Facebook post for an undated legacy item), optional topic badge and the shared open cue. The full post remains in its existing detail route. The duplicate body preview and unused featured-card branch are removed; other UI components are retained. Regression coverage checks list/Home reuse, fallback labels, topic badge, date and navigation. Figma Light/Dark pilots include matching editable Facebook instances.

## Final integration and tablet evidence

- [Staff59](https://github.com/aymkopi/Aleconnect/pull/59) merged as `da589f735197acd8f44e94a5c1cca2ec6429dda5`; the disposable migration/rollback/reapply and production27-type backfill/repeat0 are verified. API Worker `467036c2-03ef-4f32-b264-c7040996fe15` was deployed and verified before [Mobile26](https://github.com/aymkopi/aleconnect-mobile/pull/26) merged as `f19b920e23450f1b503f3fa6f5740536e5477711`. All21 previous runtime bindings are preserved. Both merges started zero Actions; no GitHub release was published. Staff rollback backups also have an independently hash-verified copy outside its managed worktree.
- [Follow-up PR27](https://github.com/aymkopi/aleconnect-mobile/pull/27) contains the equal-padding/three-card reuse correction. Local573 tests passed; after the final undated-post fallback,19 focused tests, TypeScript and scoped lint pass. Both harnesses/whitespace pass. Figma Light/Dark screenshots and all ten shared instances verify. Generated Graphify/Uniwind output stays separate.
- Final unpublished APK source `60633c3aa178542e3701e86db705cb2120246ec9`, local version `1.5.1-alpha.1-ux-local`, code75,67206539 bytes, SHA256 `c415f8deb8269ff9587b7611b9ea987491a4b6891b8776b0ca6049d42f699950`. Original signer, standalone non-debuggable ARM64 runtime,27 libraries/ZIP+ELF16KB alignment, production API, compiled theme registration and fixtures off verify. Exact installed APK hash and Desktop `AleconnectApps/aleconnect-mobile-1.5.1-alpha.1-ux-local-shared-cards.apk` copy match. No version allocation or publication occurred.
- Redmi Pad2 model25040RP0AG preserves the original install time, CE/DE data identity, signed-in session and first report unread state. Home4-action2x2; official Billing/Connection destinations; Explore/no Pay Bills; full account number/no disabled input; description query streets and unmatched search; shared Report/Advisory/Facebook cards all pass. Only the fresh unsent form created for this walkthrough was closed; saved/offline reports and other app data are retained. Reports Tour4of4 remains aligned with the shortened first card after automatic scroll; Back/Next was also checked before the height adjustment.
- Physical top/right/bottom/left content-edge gaps: Report24/23/23/23px, Advisory24/22/23/23px, Facebook24/23/24/23px (12 logical pixels with font/device rounding). Final neutral undated Facebook label renders; final process-scoped logs contain zero crash/error-pattern matches. Evidence remains under ignored `.cache/tablet-ux-20261022/`, including screenshots, XML, APK/measurement proof and native logs.
- Local build recovery: the temporary native path junction initially bypassed CSS compilation and caused a missing-color-token crash. Pinning the ignored native Metro root to the physical source path and resetting only the isolated stale transform cache fixed it; actual Hermes theme registration is now asserted. Tracked app config is restored exactly. One final update was canceled before completion and left the prior working APK; successful push installs were subsequently hash-verified before measurement. Failed/task-owned APKs are retained in ignored recovery evidence, outside the Desktop install location.
- Limits: authenticated native session-expiry Login was not forced; that path has browser/source coverage. Native iOS, phone-size native layout, rotation, large text, screen readers, real report submission, calls and provider delivery were not exercised. PR27 remains open for review. No Actions, EAS/OTA/store or GitHub release publication.

## Restored location and feeder rows — 2026-10-22

The final card layout restores the report display address (with the existing legacy category fallback) below its latest-update date. Advisory titles now show only their type/title, with the already comma-separated feeder audience in a separate bottom row. Both use the optional shared ActivityCard footer, including accessible detail text; Facebook remains on that component without an extra detail row. Equal12px padding and4px gaps are retained, with content-driven list heights. Home stays112px high; its advisory title uses one line so the schedule and feeder row fit, while the full title remains accessible.

Figma master1438:5 and all ten instances match: Report/Advisory106–110px and Facebook90px for single-line content. Light/Dark screenshots pass. Full576 tests, TypeScript, scoped lint and whitespace pass. The initial sandbox run denied Git fixture writes; its permitted rerun passes all576. No Actions or release publication.

Final restored-details tablet proof: source f43a43b41f0063220a8e2e21e51147bfbb65ce46; same-signer local1.5.1-alpha.1-ux-local/code75,67206863 bytes, SHA2563cabc5dee991c7a8f84b697ff8d4b95d420e9f235dbdf05c27d0db15320480ae. Native theme/production API/fixtures-off, ARM64/27 libraries/16KB alignment and installed/Desktop hashes verify. Redmi Pad2 retains install2026-08-06 08:03:24, CE/DE inodes240130/271631, signed-in consumer and unread report. Final Light tablet screenshots verify Report locations, separate Advisory feeders/type-only titles, Facebook sharing and the unchanged112px Home carousel/4-action grid. Reports Tour4of4 highlights the restored215px card at[32,86][1568,301], with the description visible and unread state retained. Process-scoped logs have zero crash-pattern matches. The app is left on Home without business writes or preference changes. Final evidence is in ignored .cache/card-details-restored-20261022; older APKs/evidence remain. Desktop copy: AleconnectApps/aleconnect-mobile-1.5.1-alpha.1-ux-local-restored-details.apk. PR27 stays open; no Actions or publication.

## Current-master integration review — 2026-12-03

The layouts now use the same card without inventing a feeder row when the audience is blank. At standard text size Home keeps its 112-point carousel; larger system text receives extra Home card height, and list card titles and details can wrap. Accessible names include status, importance or topic plus the visible fallback title/reference and full location or feeder details. The existing outage notice continues using the shared card without changing its service contract. Feed, search and Reports filter tabs use less padding on narrow screens and horizontal scrolling at larger text sizes. Search behavior, navigation, account data and queues are unchanged.

Chromium fixtures at 320, 393 and 834 px verified navigation, equal card padding, report address/status names and untruncated tab labels. Larger system text is covered by component and layout tests, not by an installed-device run. The October tablet APK is historical evidence only. The integrated revision needs its own Android/iOS installation and assistive-technology checks; a web export or preview is not a native release.

### Consistent space between card rows

After the RC review, list titles use only their actual height (up to two lines at standard text size). The date and optional location or feeder label follow immediately using the same 4-point row gap. The 12-point padding, fixed Home carousel height and unrestricted large-text list wrapping are unchanged. The loopback Expo web preview uses labelled fixtures. At 320 px, the two example ALECO posts have 20- and 40-px title rows, 4-px gaps in both, and card heights of 84 and 104 px. At 393 px both fit on one line and measure 84 px. The advisory still opens its detail view. Installed-device accessibility and release are pending.

### Home carousel and story heading follow-up

Home uses the same content-sized activity cards as Advisories. Slide tops align and each keeps the same 12-point insets. The measured tallest card sets the track height, so autoplay does not shift the rest of Home. Larger text can wrap and the Home scroll budget uses the measured track. Advisories now has the same 12-point gap around Community & stories as between cards when the section exists.


## Luke review follow-up — partial, 2026-12-03

Home measures each slide's natural content inside its card and applies the tallest measurement as the minimum surface height to all slides. Content stays top-aligned with 12-point insets and 4-point gaps. The existing 12-point Community & stories spacing is retained. Report status help is a labelled 44-point icon button within the stepper; Report another issue is last. Loaded report evidence uses the vendored PanelUI ImageViewer; expired or failed thumbnails retain the existing refresh/retry viewer. The owner-scoped memo message is shown neutrally outside the timeline because its existing contract does not identify an active incident or its historical status.

Verification: focused 54 tests, TypeScript and scoped lint pass after the evidence fallback adjustment; the preceding full suite passed 691 of 692, with the known Staff/Mobile shared-contract mirror mismatch as its only failure; harness validation reports the same baseline mismatch; on a loopback-only labelled Expo fixture at 320px all three Home card surfaces measured 104px, including the feeder advisory and Facebook examples. The second evidence photo opened as 2 of 3 with its caption and closed, and status help navigated to the explanation. This is not native acceptance.

Remaining: Staff's message contract is restricted to qualifying grouped memo notifications and non-cancelled current membership; it does not establish active state or link time. Consumer addenda have publication timestamps and visibility but no authoritative status attribution, and reassignment/crew events need a consumer-safe projection. Complete and test an isolated Staff-first additive projection with ownership, repeated statuses, chronology, deduplication, closed/null/legacy cases and privacy before implementing the requested stepper alerts; do not deploy as part of this review. The ImageViewer overlay itself has no verified load-error retry; browser paging/zoom, failed or expired photo interaction, wider/larger-text layouts, Android/iOS and assistive technology remain unverified. Existing Graphify generated changes were preserved.


## Luke ticket timeline verification — 2026-12-03

The earlier partial handoff is superseded. Staff's owner-scoped complaint reader now projects nullable current active-memo linkage, a whitelisted current rejection reason, and whether each consumer-published memo update was published while the report was attached. Confirmed reassignment, carryover assignment to a new trip, and immediate handoff capture one idempotent, fixed consumer-safe addendum for each eligible finalized active memo in the same transaction; private reasons and crew identities are not included. A first assignment and staff-only crew-change reports are not treated as confirmed reassignments. The reader excludes generated crew updates predating the current membership. Historical reassignment details that were never captured cannot be reconstructed.

Mobile retains descriptions for reached steps, uses PanelUI Alert with its warning indicator beneath the appropriate step, and only places a published update when attachment and an unambiguous ordered status interval are known. Legacy, tied, incomplete or pre-attachment updates remain in the separate update list. Existing notification messages never determine active linkage. Current rejection reasons are not copied onto earlier rejection visits. Old clients tolerate the additive fields; older APIs yield neutral legacy behavior. Verify and release the Staff API before the dependent Mobile client; no migration, deployment or publication was performed here.

Verification: 33 focused Staff tests and Staff build passed; 68 focused Mobile tests, TypeScript and scoped lint passed. The vendored ImageViewer produced 74 lint warnings, matching its original warning count; no scoped lint errors. Full Mobile suite: 696/697, with the previously recorded Staff/Mobile shared-contract-document mirror mismatch as the sole failure. Browser fixtures verified the previous-step description and active-link alert, photo 2 to 3 and back, 2.5x zoom, close, and an intercepted image failure followed by successful retry. Home surfaces measured 104px at 320, 393 and 834px with the fixture advisory and Facebook posts. Browser guest feed through the loopback read-only API bridge returned HTTP 200; write methods are rejected. Existing Graphify churn was preserved.

Remaining: Staff SQL/transaction tests use mocks, so a disposable database rehearsal of the new projection and event capture is required before release. No production writes or real-account sign-in were performed. Native Android/iOS, system large-text scaling, screen readers and physical swipe/pinch remain unverified. The loopback bridge is public-read-only; it does not support authenticated API flows or expose the unshipped Staff code.

## Lifecycle branch integration — 2026-12-14

The activity-card-spacing-preview changes are integrated with the dispatch lifecycle work: status help remains at the top of the report stepper, the PanelUI image viewer is retained, and the compact consumer closure and active-incident alerts coexist. The closed report fixture shows both alerts for review. Active linkage is only shown when the API explicitly supplies it; legacy responses remain neutral.

The companion Staff projection remains in the separate `aleconnect/.cache/luke-consumer-stepper` worktree and is not included in this Mobile merge. Reconcile it with Staff lifecycle changes, rehearse its database behavior, and deploy and verify the Staff API before releasing a Mobile client that depends on those fields. Native and accessibility acceptance remain separate.

Integration checks: 81 focused tests, TypeScript, scoped lint and harness validation passed. The full suite passed 697 of 698; the remaining shallow-clone test failed because the sandbox denied Git's local clone, and all 43 harness tests passed when rerun with the required access. The combined revision has not received a fresh rendered browser or native-device check.
