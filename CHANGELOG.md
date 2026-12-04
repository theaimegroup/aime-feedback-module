# Changelog

All notable changes to this package will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [Unreleased]

## [0.5.1] - 2026-12-04

### Changed
- **Surveys are opt-in.** `enableSurveys` now defaults to `false`; hosts must enable it explicitly.

## [0.5.0] - 2026-12-04

### Added
- **Fill Survey in the FAB menu.** Users can answer live surveys and questionnaires without leaving the preview. Includes the survey picker, persisted drafts, skip logic, required validation and the thank-you state.
- **All survey question types.** NPS, scale, rating, True / False, single choice, checkboxes, dropdown, ranking, text, date and time. Ranking stores a real ordered answer.
- **Programmatic survey access.** `useFeedback()` and the widget handle expose `openSurveys()` and `openSurvey(surveyId)`. `enableSurveys={false}` hides the menu entry.
- **Anonymous survey mode.** `publicSurveyToken` lets participants without accounts answer a signed public survey without project credentials.
- **Shared-token safety.** Authenticated survey submissions send a stable per-browser participant key so shared service tokens do not collapse all respondents into one identity.


## [0.4.1] - 2026-11-27

### Changed
- **Responsive, touch-friendly feedback modal.** Phones get a full-screen sheet and narrow windows stack the annotation pane above the form. Adds safe-area insets, 44px touch targets, 16px inputs to prevent iOS focus zoom, larger annotation controls, background scroll locking, and Inter throughout via a single font load with a system-font fallback.

## [0.4.0] - 2026-11-13

### Added
- **Multiple images per feedback item.** The widget accepts up to five additional image attachments alongside the annotated screenshot. Each image is uploaded through files-ms and stored in the existing `images[]` array.
- **Feedback ticket tracking.** Submission now returns the created feedback number and public status URL; the success state shows the ticket number and a direct link to the read-only status page.
- **Draft autosave.** Text fields and the screenshot are saved locally per project; the FAB menu exposes “Continue draft” when one exists. Successful submissions clear the draft. Attachments still need re-adding.
- **Image drag/drop and paste.** Images can be dropped anywhere on the widget or pasted from the clipboard alongside the file picker.
- **Accessibility.** Added dialog semantics, focus trapping/restoration, Escape-to-close, labelled controls, live regions and improved text contrast.
- **Resilient submission.** The client retries transient network/5xx failures using a stable submission id; the backend treats repeated submissions as idempotent.

## [0.3.5] - 2026-07-10

### Added
- **Text font size control.** Selecting a text element now shows a font size dropdown (10–48px) in the annotation toolbar.
- **Note font size control.** Sticky notes have a font size dropdown in the toolbar, visible when the note tool is active or a note is selected. Font size defaults for new notes.

### Changed
- **Notes auto-size to content.** New notes and notes with pasted/edited text now automatically resize width and height to fit the text content. Bubble dimensions recalculate on text edit, font size change, bold/italic toggle, and resize.
- **Note resize changes font size, not scale.** Resizing a note via corner or mid handles now adjusts `fontSize` (vertical axis) and `width` (horizontal axis) instead of applying a visual scale transform. Text reflows within the new dimensions. Height always recalculates from content.
- **Text resize changes font size.** Resizing a text element converts the scale factor to `fontSize` on mouse-up — text no longer distorts when resized.
- **Free resize by default.** `uniformScaling` is now off — corner handles free-resize; hold Shift to lock aspect ratio.

### Fixed
- Note tail no longer drifts inside the bubble body after the bubble resizes (tail is re-clamped on every dimension change).
- Note hit-test area now updates after text edit — clicking anywhere on the expanded bubble works immediately.

## [0.3.4] - 2026-06-26

### Added
- **Restore-hint toast.** When the FAB is hidden (via the menu or the `Ctrl/⌘+Shift+H` shortcut), a toast appears explaining how to bring it back. It is anchored to the corner where the FAB was last placed, shows a platform-aware shortcut label (`⌘` on macOS, `Ctrl` elsewhere), includes a dismiss (×) button, and shows a seconds countdown before it auto-dismisses (7s). Clicking the toast body restores the FAB.

## [0.3.3] - 2026-06-11

### Fixed
- **Fail-safe parsing of `notifyUsers`.** A malformed value (most often a double-escaped `VITE_FEEDBACK_NOTIFY_USERS` produced by dotenv) caused the host app's inline `JSON.parse` to throw and crash the page. The provider now parses `notifyUsers` internally via the new exported `parseNotifyUsers`, which never throws — it accepts a `NotifyUser[]`, a JSON string, a base64-encoded JSON string, a dotenv double-escaped string, or a quote-wrapped variant, validates each entry to `{ id, name }`, and falls back to `[]` on anything unparseable.
- `FeedbackProvider`'s `notifyUsers` prop now also accepts a raw `string` (e.g. straight from `import.meta.env.VITE_FEEDBACK_NOTIFY_USERS`), not just `NotifyUser[]`.
- Null-safe `isDisabled` check — a missing `projectId`/token (e.g. unset env var) no longer throws via `.startsWith`.

### Added
- `FeedbackErrorBoundary` wraps the widget so any render-time error inside the feedback UI is contained and can never crash the host app.
- `parseNotifyUsers` is now a public export.

## [0.3.1] - 2026-05-22

### Fixed
- README: added missing `notifyUsers` prop, corrected `userName` description, documented `Ctrl+Shift+Alt+F` shortcut, and updated annotation canvas section with colour picker and fill/stroke controls.

## [0.3.0] - 2026-05-22

### Added
- Free color picker on the annotation canvas — replaces the fixed colour swatches. Any CSS colour is accepted.
- Per-object fill and stroke colour controls: when a shape (rect, ellipse) is selected, separate fill and stroke pickers appear; fill can be toggled transparent with a `+`/`×` button. Arrows/lines show stroke only. Text shows a text-colour picker.
- Canvas objects (shapes, arrows, lines, text, notes, images) are now automatically selected immediately after placement — no need to switch back to the select tool manually.
- `userName` prop now pre-fills the "Your name" field in the feedback form on open, so authenticated users don't have to type their name.

## [0.2.1] - 2026-05-13

### Fixed
- FAB could render off-screen or in a non-corner position on first load when the cached coordinates in `localStorage` were from a viewport with different dimensions (e.g., user resized between sessions, switched monitors, or rotated a device). On mount, the widget now re-snaps the FAB to the nearest corner of the current viewport before paint.
- Hardened `localStorage` reader to reject malformed payloads (non-numeric `x`/`y` falls back to the default position).

## [0.2.0] - 2026-05-12

### Changed (BREAKING)
- Widget no longer hard-codes the `/api/projects` and `/files/` path prefixes when calling the microservices. The base URL props now flow through verbatim:
  - **Before:** `projectsMsBaseUrl` (e.g. `https://example.com`) + widget appended `/api/projects/:id/model-feedback`
  - **After:** `projectsMsBaseUrl` must already include the full prefix (e.g. `https://example.com/api/projects`); widget only appends `/:id/model-feedback`
  - **Before:** `filesMsApiBaseUrl` (e.g. `https://example.com/api`) + widget appended `/files/model-feedback/image`
  - **After:** `filesMsApiBaseUrl` must already include the file route prefix (e.g. `https://example.com/api/files`); widget only appends `/model-feedback/image`
- Lets consumers route the widget through a gateway / BFF proxy whose path structure differs from the direct microservice URLs.

### Migration
Update your env values to include the prefixes the widget previously injected:

```diff
- NEXT_PUBLIC_FEEDBACK_PROJECTS_MS_URL=https://projects-api.aime.works
+ NEXT_PUBLIC_FEEDBACK_PROJECTS_MS_URL=https://projects-api.aime.works/api/projects

- NEXT_PUBLIC_FEEDBACK_FILES_MS_URL=https://files-api.aime.works/api
+ NEXT_PUBLIC_FEEDBACK_FILES_MS_URL=https://files-api.aime.works/api/files
```

## [0.1.9] - 2026-05-12

### Changed
- Moved success / error alerts from inside the scrollable form body to the modal footer (left side) so they're always visible regardless of scroll position.
- Feedback type selector now uses a 2×2 grid instead of a stacked single column — saves vertical space, fits better next to the larger annotation canvas.

## [0.1.8] - 2026-05-12

### Added
- Optional "Your name" field at the top of the feedback form. Defaults to `Aime` (placeholder). Whatever the user types — or the default — is sent as `submitted_by_name` on the feedback payload AND used as the author name on annotation comments (no more "Anonymous"). The previously-existing `userName` prop is still respected as a fallback when the field is left blank.

## [0.1.7] - 2026-05-12

### Changed
- Header link now uses the actual AIME logo (embedded as a small data URL — no external asset dependency).
- Restyled as a proper button — background, border, hover state, external-link arrow indicator.

## [0.1.6] - 2026-05-12

### Changed
- Modal header link redesigned: "View in Teams" → **[A] AIME Teams [BADGE]** with a small AIME logo mark and an environment badge auto-derived from the `teamsUrl` hostname.
- Badge tells users which environment the feedback is going to:
  - `localhost` / `127.x` / `192.168.x` / `100.x` → **DEV** (orange)
  - hostname contains `beta` / `staging` / `dev.` → **BETA** (orange)
  - everything else → **GO** (green, production)

## [0.1.5] - 2026-05-12

### Fixed
- Modal canvas could grow unboundedly and push the form column off-screen when the parent app's CSS interacted with flex children's default `min-width: auto`. Added `min-width: 0` to the body's flex columns and made the annotation canvas's `ResizeObserver` defensive (skip sub-pixel changes and absurdly small widths) to break feedback loops.

## [0.1.4] - 2026-05-12

### Fixed
- `FeedbackProvider` was silently dropping the `teamsUrl` prop instead of forwarding it to `FeedbackWidget`. The "View in Teams" link added in 0.1.3 never rendered. Now wired correctly.

## [0.1.3] - 2026-05-12

### Added
- New `teamsUrl` prop on `FeedbackProvider`. When set, the modal header renders a "View in Teams" link deep-linking to `${teamsUrl}/projects/${projectId}/feedback`. Hidden when omitted. **Note: 0.1.3 has a prop-forwarding bug — upgrade directly to 0.1.4.**

## [0.1.2] - 2026-05-12

### Changed
- **Moved to public npmjs.org registry** as `@aime-platform/aime-feedback-module` (was `@theaimegroup/aime-feedback-module` on GitHub Packages). WebContainer's npm proxy can't reach GitHub Packages reliably, so this is necessary for in-browser previews of generated apps.
- Consumers no longer need an `.npmrc` — npm defaults to npmjs.org.

### Migration
- Replace dep `@theaimegroup/aime-feedback-module` → `@aime-platform/aime-feedback-module`.
- Remove the `@theaimegroup:registry=...` line from any `.npmrc`.

## [0.1.1] - 2026-05-11

### Changed
- (Intermediate version on GitHub Packages — superseded by 0.1.2 on npmjs.org.) Public visibility flip; README simplified.

## [0.1.0] - 2026-05-08

### Added
- `FeedbackProvider` with reactive `useFeedback()` hook exposing `{ open, close, isOpen, isCapturing }` for programmatic control from anywhere in the consumer tree.
- `showFab` prop on `FeedbackProvider` to suppress the built-in floating action button (drive entirely via `useFeedback()`).
- Bold / italic text formatting on sticky notes, with toolbar toggles that update the selected note live.
- Note background and text color pickers (visible when the note tool is active or a note is selected).
- Default yellow post-it style for new notes (`#fde68a` background, `#1a1a1a` text).
- Tail-clamping on sticky notes — tail cannot be dragged inside the bubble body, preserving the chat-bubble shape.

### Changed
- **Package renamed** from `@theaimegroup/model-feedback` to `@aime-platform/aime-feedback-module`.
- **Published to GitHub Packages** instead of distributed as a tarball.
- `FeedbackWidget` is no longer exported — `FeedbackProvider` is the only public entry point.
- `useFeedback()` now **throws** when used outside a `<FeedbackProvider>` (previously returned `null`).
- FAB now re-snaps to the nearest corner when the window is resized.
- Keybinding changed from `Shift + F` to `Ctrl + Shift + F` (`Cmd + Shift + F` on macOS) to avoid conflicts with text input.
- Edit-mode textarea for notes now matches the note's corner radius and inherits its bold/italic styling.

### Removed
- `appId` prop — accepted but never used internally. Drop it from consumer call sites.
- Drawing color picker from the annotation toolbar (per-tool colors retained internally; only the user-facing input was removed).
- Undo / Redo toolbar buttons (keyboard shortcuts `Ctrl+Z` / `Ctrl+Y` still work).
