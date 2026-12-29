---
title: "The first click on a wikilink on the canvas"
created: 2026-12-30
type: journal
parent: index
tags:
  - stylo/journal
  - engineering/milestone
---

# The first click on a wikilink on the canvas

## Context

The [demo page](./2026-12-24_live-demo-page.md) showed that a click on a `[[wikilink]]` on the in-place canvas could do nothing until it was repeated. Browser tests with real presses showed where. A press puts the caret on the line, the line is redrawn with its `[[ ]]` showing, and the text moves. When the release was no longer on the link, the browser sent no `click` for it. A short link clicked in its middle worked; a `[[target|label]]` clicked near its start did not. In a table cell it never worked, because the press swaps the cell, or the whole table, for its source.

## What changed

- **`src/inplace/wikilink-click.ts`** remembers the link on the press and calls `onWikiLinkClick` on the release, if the pointer has not moved further than a click does. It replaces the `click` handler in `extension.ts`. The caret still moves, so editing works as before.
- **Selecting is not opening.** A drag, a Shift-click, the second click of a double click, and a press that opens the context menu do not call it. The old handler fired on a Shift-click, and twice on a double click.
- **A `click` with no press behind it** still counts, for assistive technology and scripts.
- **The demo's tour** no longer sends its readers to Preview for wikilinks.

## Tests

`test/browser/wikilink-click.spec.ts` presses for real; the old unit test dispatched only a `click`, which is why it never saw this. `test/wikilink-click.test.tsx` holds what needs no browser.
