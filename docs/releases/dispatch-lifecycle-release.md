feat(mobile): clarify report progress and consumer updates

## New

- **Report timeline:** See clearer status descriptions, incident context, and published Service Memo updates under the appropriate status when their timing can be verified.
- **Closure explanation:** Read a concise no-response explanation and the recorded reason in an alert under Closed.

## Added

- **Evidence viewer:** Open report photos in the shared image viewer, navigate between images, and retry failed downloads.
- **Status help:** Open the explanation of report statuses from the timeline.

## Updated

- Align Report, Advisory and Facebook activity cards, including locations and feeder details, with clearer spacing and support for larger text.
- Keep updates with uncertain timing in the separate updates list instead of assigning them to an unconfirmed timeline step.
- Use unnumbered alpha versions in the form `major.minor.patch-alpha`; historical numbered alpha releases remain recognized.
- Preserve detailed categorized commit messages in generated release notes.

## Security

- Keep report context scoped to the authorized consumer account and treat missing incident-link information as unknown.

## Migration

- Deploy and verify the compatible Staff API before distributing this Mobile release. Existing versions and saved reports remain supported.
