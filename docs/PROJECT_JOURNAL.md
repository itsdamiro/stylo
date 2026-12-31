---
title: "Stylo — Project Journal"
created: 2026-09-01
type: journal
parent: index
tags:
  - stylo/journal
  - engineering/standard
---

# Stylo — Project Journal

Master index for the engineering journal (`docs/journal/YYYY-MM/`). Chronological milestones, newest first. Decision records live in `docs/decisions/`.

## Architectural Decision Records

The records moved to [`docs/decisions/`](./decisions/README.md) (ADR-013, 2026-10-09), which holds the index. New decisions are written there.

## Milestones

| Date       | Entry                                                                                                                                                                                   |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-31 | [Underline, drawn](./journal/2026-12/2026-12-31_underline-drawn.md)                                                                                                                     |
| 2026-12-31 | [The public API, settled before 1.0](./journal/2026-12/2026-12-31_api-settled-before-1-0.md)                                                                                            |
| 2026-12-30 | [Read-only means read-only](./journal/2026-12/2026-12-30_read-only-and-headings.md)                                                                                                     |
| 2026-12-30 | [The first click on a wikilink on the canvas](./journal/2026-12/2026-12-30_wikilink-first-click.md)                                                                                     |
| 2026-12-24 | [A live demo page](./journal/2026-12/2026-12-24_live-demo-page.md)                                                                                                                      |
| 2026-12-24 | [KaTeX and the remark/rehype libraries leave the bundle](./journal/2026-12/2026-12-24_preview-libraries-external.md)                                                                    |
| 2026-10-16 | [Images in a sentence, and a width the host chooses](./journal/2026-10/2026-10-16_images-in-a-sentence-and-wide.md)                                                                     |
| 2026-10-15 | [The nine files over the ceiling, split](./journal/2026-10/2026-10-15_split-files-over-ceiling.md)                                                                                      |
| 2026-10-15 | [A line-count gate for the 200-line ceiling](./journal/2026-10/2026-10-15_line-count-gate.md)                                                                                           |
| 2026-10-15 | [Stylo.tsx split under the 200-line ceiling](./journal/2026-10/2026-10-15_split-stylo-tsx.md)                                                                                           |
| 2026-10-15 | [The arrow keys stop on a rendered image's line](./journal/2026-10/2026-10-15_arrow-keys-stop-on-a-rendered-image.md)                                                                   |
| 2026-10-15 | [Markdown images through a host `imageSource`, on every surface](./journal/2026-10/2026-10-15_markdown-images-imagesource.md)                                                           |
| 2026-10-09 | [Markdown prose on one line, links checked, browser tests on Linux](./journal/2026-10/2026-10-09_docs-one-line-links-and-linux-browser-tests.md)                                        |
| 2026-10-05 | [Host marks and widgets on the rendered table of source mode](./journal/2026-10/2026-10-05_host-marks-and-widgets-in-source-mode-tables.md)                                             |
| 2026-10-05 | [Host widgets inside table cells: `cellWidgets`](./journal/2026-10/2026-10-05_host-widgets-inside-table-cells.md)                                                                       |
| 2026-10-05 | [Host marks inside table cells: `cellMarks`, and a selection `rect` for host items](./journal/2026-10/2026-10-05_host-marks-inside-table-cells.md)                                      |
| 2026-10-05 | [Host items in the right-click menu: `contextMenu.items` and a `host` group](./journal/2026-10/2026-10-05_host-items-in-the-context-menu.md)                                            |
| 2026-10-04 | [Toolbar overflow menu: `overflow: "menu"` folds buttons into a `⋯` menu](./journal/2026-10/2026-10-04_toolbar-overflow-menu.md)                                                        |
| 2026-10-04 | [ADR-012 — a host `extensions` prop, and gutters a host can show](./decisions/012-host-extensions-prop.md)                                                                              |
| 2026-09-17 | [Codebase review remediation: all five tiers closed](./journal/2026-09/2026-09-17_full-codebase-review-remediation.md)                                                                  |
| 2026-09-17 | [Full codebase review — findings and remediation order](./journal/2026-09/2026-09-17_full-codebase-review-findings.md)                                                                  |
| 2026-09-14 | [Audit: is display-overriding-native-layout a recurring footgun beyond the table fixes?](./journal/2026-09/2026-09-14_table-layout-footgun-audit.md)                                    |
| 2026-09-14 | [`preview`'s table gets a real wrapper — `display: block` was disabling its own layout algorithm](./journal/2026-09/2026-09-14_preview-table-wrapper.md)                                |
| 2026-09-13 | [`#tag` autocomplete — mirrors `wikiLinkSource` exactly](./journal/2026-09/2026-09-13_tag-autocomplete.md)                                                                              |
| 2026-09-13 | [Opt-in soft line breaks in preview — `softBreaks`](./journal/2026-09/2026-09-13_preview-soft-breaks.md)                                                                                |
| 2026-09-13 | [`preview`'s fenced code blocks wrap by default, behind a new override token](./journal/2026-09/2026-09-13_preview-code-wrap-token.md)                                                  |
| 2026-09-13 | [In-place table reaches the wrap's full width — gizmo gutter moved off the table's own box](./journal/2026-09/2026-09-13_inplace-table-full-width.md)                                   |
| 2026-09-13 | [Clickable task checkboxes in preview — `onTaskToggle`](./journal/2026-09/2026-09-13_preview-task-checkboxes.md)                                                                        |
| 2026-09-13 | [`readOnly` reaches editable table cells too — the same gap, one layer deeper](./journal/2026-09/2026-09-13_readonly-table-cells.md)                                                    |
| 2026-09-13 | [Preview and the in-place canvas now share their rhythm values, instead of each authoring their own copy](./journal/2026-09/2026-09-13_rhythm-shared-values.md)                         |
| 2026-09-13 | [Exiting an editable table downward could land the caret above it; `insertTable` now leaves room to move past one](./journal/2026-09/2026-09-13_table-exit-caret-and-insert-spacing.md) |
| 2026-09-13 | [`preview` gets a scroll container; `readOnly` actually blocks the in-place menu and selection bar](./journal/2026-09/2026-09-13_preview-scroll-and-readonly-guards.md)                 |
| 2026-09-13 | [A surface-parity rule for `--stylo-*` tokens — in-place leads, preview's reach is decided, not assumed](./journal/2026-09/2026-09-13_surface-parity-rule.md)                           |
| 2026-09-12 | [Two caret/layout bugs after a table and an embed](./journal/2026-09/2026-09-12_table-caret-and-embed-rail-fixes.md)                                                                    |
| 2026-09-12 | [Toolbar groups wrap as a unit; the search button shows pressed](./journal/2026-09/2026-09-12_toolbar-group-wrap-and-search-toggle.md)                                                  |
| 2026-09-11 | [Tracker — making Stylo dependable for downstream projects](./journal/2026-09/2026-09-11_dependable-tracker.md)                                                                         |
| 2026-09-11 | [`![[embed]]` reaches the in-place canvas — a portal registry](./journal/2026-09/2026-09-11_inplace-embeds.md)                                                                          |
| 2026-09-10 | [`![[embed]]` transclusion — Stylo detects, the host renders (`embedSource`)](./journal/2026-09/2026-09-10_embed-transclusion.md)                                                       |
| 2026-09-10 | [`[[wikilink]]` autocomplete — the host indexes, Stylo triggers and inserts](./journal/2026-09/2026-09-10_wikilink-autocomplete.md)                                                     |
| 2026-09-10 | [A browser test harness — Playwright over the in-place canvas](./journal/2026-09/2026-09-10_browser-test-harness.md)                                                                    |
| 2026-09-10 | [Font-family tokens — the prose and mono stacks move onto the contract](./journal/2026-09/2026-09-10_font-family-tokens.md)                                                             |
| 2026-09-10 | [A font-size token, and the selection bar yielding to the right-click menu](./journal/2026-09/2026-09-10_font-size-token-and-menu-selbar-coordination.md)                               |
| 2026-09-10 | [Toolbar customizer — step 2, drag-and-drop (feature complete)](./journal/2026-09/2026-09-10_toolbar-customizer-step-2.md)                                                              |
| 2026-09-10 | [Toolbar customizer — step 1, the keyboard-only core](./journal/2026-09/2026-09-10_toolbar-customizer-step-1.md)                                                                        |
| 2026-09-10 | [Design — the `<StyloToolbarSettings />` toolbar customizer](./journal/2026-09/2026-09-10_toolbar-customizer-design.md)                                                                 |
| 2026-09-10 | [Find / replace — `@codemirror/search` wired in](./journal/2026-09/2026-09-10_find-and-replace.md)                                                                                      |
| 2026-09-10 | [Token decoupling — floating-surface token, ring/accent split, scrollbar styling](./journal/2026-09/2026-09-10_token-decoupling-and-scrollbars.md)                                      |
| 2026-09-09 | [Touch context menu, and the layout that pins a toolbar for free](./journal/2026-09/2026-09-09_touch-menu-and-full-height-layout.md)                                                    |
| 2026-09-04 | [Frontmatter as a raw callback](./journal/2026-09/2026-09-04_frontmatter-callback.md)                                                                                                   |
| 2026-09-04 | [Save hook, imperative ref handle, and a dark palette](./journal/2026-09/2026-09-04_save-imperative-handle-dark-mode.md)                                                                |
| 2026-09-03 | [In-place canvas — menu groups, selection bar in cells, callouts](./journal/2026-09/2026-09-03_menu-groups-cell-bar-callouts.md)                                                        |
| 2026-09-03 | [In-place canvas — shared table menu, table style hooks, list indent guides](./journal/2026-09/2026-09-03_table-menu-shell-and-list-guides.md)                                          |
| 2026-09-03 | [In-place canvas — right-click menu and selection bar](./journal/2026-09/2026-09-03_context-menu-and-selection-bar.md)                                                                  |
| 2026-09-03 | [In-place canvas — boxed blocks hold off the editor frame](./journal/2026-09/2026-09-03_boxed-block-gutter.md)                                                                          |
| 2026-09-02 | [Structural controls on the editable table](./journal/2026-09/2026-09-02_table-structural-controls.md)                                                                                  |
| 2026-09-02 | [Syntax highlighting — a token palette for fenced code](./journal/2026-09/2026-09-02_syntax-highlighting.md)                                                                            |
| 2026-09-02 | [Toolbar inline commands inside editable table cells](./journal/2026-09/2026-09-02_table-cell-inline-commands.md)                                                                       |
| 2026-09-02 | [Editable table cells — per-cell Markdown reveal](./journal/2026-09/2026-09-02_table-cell-reveal.md)                                                                                    |
| 2026-09-02 | [In-place table cells — inline formatting](./journal/2026-09/2026-09-02_table-cell-inline-formatting.md)                                                                                |
| 2026-09-02 | [Toolbar — inline marks nest, a wikilink button, table-aware block commands](./journal/2026-09/2026-09-02_toolbar-inline-nesting-and-wikilink.md)                                       |
| 2026-09-02 | [Interactive table cells — editing inside the rendered `<table>`](./journal/2026-09/2026-09-02_interactive-table-cells.md)                                                              |
| 2026-09-02 | [Table editing — insert, cell navigation, live pipe alignment](./journal/2026-09/2026-09-02_table-editing.md)                                                                           |
| 2026-09-02 | [Typography rhythm — Tailwind `prose` as the reference](./journal/2026-09/2026-09-02_typography-rhythm.md)                                                                              |
| 2026-09-02 | [Preview frontmatter display — the `frontmatter` prop](./journal/2026-09/2026-09-02_preview-frontmatter.md)                                                                             |
| 2026-09-02 | [Declarative formatting toolbar](./journal/2026-09/2026-09-02_toolbar.md)                                                                                                               |
| 2026-09-02 | [`codeLanguages` prop — fenced-code sub-highlighting, opt-in](./journal/2026-09/2026-09-02_code-languages-prop.md)                                                                      |
| 2026-09-02 | [In-place canvas — click-to-position accuracy](./journal/2026-09/2026-09-02_in-place-click-mapping.md)                                                                                  |
| 2026-09-01 | [Customization API — in-place decoration toggles](./journal/2026-09/2026-09-01_customization-in-place-toggles.md)                                                                       |
| 2026-09-01 | [In-place canvas — build tracker](./journal/2026-09/2026-09-01_in-place-canvas.md)                                                                                                      |
| 2026-09-01 | [Split mode — source and preview side by side](./journal/2026-09/2026-09-01_split-mode.md)                                                                                              |
| 2026-09-01 | [Foundation milestone — build, source and preview modes](./journal/2026-09/2026-09-01_foundation-milestone.md)                                                                          |
| 2026-09-01 | [Drop `@codemirror/language-data` for a pass-through `codeLanguages` prop](./journal/2026-09/2026-09-01_drop-codemirror-language-data.md)                                               |
| 2026-09-01 | [Project Genesis — Stylo extracted from Sympose](./journal/2026-09/2026-09-01_project-genesis.md)                                                                                       |
