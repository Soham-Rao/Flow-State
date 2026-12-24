# FlowState UI maintenance

Use the shared controls in client/src/components/ui. Keep data ownership, permission checks, socket subscriptions, timers and save handlers outside the presentation layer.

## Choose a surface

| Task | Surface | Rule |
| --- | --- | --- |
| Page and navigation | canvas and glass | Set data-fs-surface on the page boundary. Keep background art behind navigation or board framing. |
| Reading and editing | reading | Use solid panels under text and fields. Preserve status and priority semantics. |
| Overlay | floating and scrim | Portals need their own material boundary. Check the portal in both themes. Avoid layering blur on each child. |

The token definitions are in client/src/index.css. Use fs-ink, fs-muted, fs-divider, fs-edge, fs-action and fs-on-action. Match the existing theme dataset and dark class. Feedback defaults to 120 ms and panel motion to 180 ms. Use the fs-feedback and fs-panel variables. Honor reduced motion, reduced transparency and forced colors. Keep focus rings visible and never rely on color or hover alone.

## Choose a control

| Import under @/components/ui | Use |
| --- | --- |
| button · Button | Set material for themed actions. Use default for primary, secondary for alternatives and ghost for quiet actions. Specify type inside forms. |
| text-field · TextField | Labeled inputs with hints and inline errors. Set noValidate for forms with constraints and validate in the handler. |
| choice-controls · ChoiceField, ActionMenu, Hint | Select one value, invoke commands or provide additional keyboard-accessible explanation. Give icon buttons their own accessible name. |
| date-control · DateControl | Keep birthdays date-only. Use withTime for wall-clock deadlines and serialize only at the existing API boundary. Block saves while onIncompleteChange reports an invalid draft. |
| material-dialog · EditorDialog, MaterialConfirmDialog | Editors and explicit confirmation. Name the subject and scope. Prefer cancel focus for destructive actions. Test Escape and focus restoration, including nested menus. |
| templates · SettingsPageHeader, SettingsPanel, ListRow, StateNotice | Settings sections, lists and loading, empty or error messages. Put feedback beside the action. |

Use Lucide icons and keep dnd-kit handles and listeners intact. A native button is appropriate for a drag handle, calendar control, menu trigger, list item or explicitly styled icon action. Retain semantic inputs for text, file uploads, numeric durations, consent and mentions. Library-internal hidden select elements support form integration. Visible dropdowns and pickers must use the themed components.

The remaining board-glass and home-page style modules serve existing routes. Avoid new consumers. Before removing a recipe, check board error and archived states, role-restricted paths, light and dark screenshots, keyboard navigation and phone layouts. The historical Phase 03 fixtures are isolated comparisons.

## Before handoff

Run the focused checks for the changed route and its shared control. Use the isolated Phase 10 scripts in client/tests/fixtures/phase10 for cross-route comparisons, with the local Phase 00 harness present. Keep historical evidence separate. Never use production data for fixtures.

Verify a real keyboard, a phone with the software keyboard open, and a restricted account. Include a failed save and a workspace change while a request is outstanding. Record untested combinations explicitly. A viewport screenshot alone cannot establish interaction quality.
