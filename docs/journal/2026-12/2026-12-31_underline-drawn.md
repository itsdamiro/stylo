---
title: "Underline, drawn"
created: 2026-12-31
type: journal
parent: index
tags:
  - stylo/journal
  - engineering/milestone
---

# Underline, drawn

## Context

The `underline` command wrote `<u>…</u>`, and Stylo showed the tags as text. The owner pressed `Mod-u` on the demo page, saw the tags, and could not find the option in any menu. [ADR-021](../../decisions/021-draw-underline.md) says why it is drawn now and on by default; this note is about how it was built.

## What changed

- **`preview`.** The Markdown parser hands over each tag as a separate piece of HTML. `src/render/remark-underline.ts` pairs them within one parent and turns the pair into a `<u>` element. Raw HTML stays off, so there is nothing to sanitise.
- **The canvas.** The editor's grammar has no node for an underline, only one `HTMLTag` per tag. `src/inplace/underline.ts` pairs them by the same rule, and the parts that hide `**`, step the caret over it and keep a keystroke outside it ask that file as well.
- **Table cells.** They have a renderer of their own, `inline-md.ts`. A host's marks in a cell are placed by looking for the cell's text in its source, and the letter "u" could be found inside `<u>`; `table-cell-align.ts` now steps over the tags.
- **One switch.** The facet that turned `Mod-u` on (`underline-key.ts`) now also decides the Format menu's row and the selection bar's default button.

## Found on the way

- Deleting the last underlined letter inside a bold word left `****` behind. A pair counted as "around the caret" from both of its outer edges, so the search for the mark around it found the same pair again. An edge now counts from its own side only, as it does for a syntax node.
- The command itself had two old faults that the default button would have shown to everyone. With the caret in a word it wrote the word "text" there, and a selection over two lines, or around an underlined word, gained a pair on each press instead of losing one. It now finds pairs by counting tags across the paragraph, and `src/toolbar/underline-ops.ts` holds that logic for the editor and for a table cell.
- Underlining the text of a `[[wikilink]]` put the tags into the link's target while the canvas hid them. They now stay in sight there.
- The wiki said that GitHub renders `<u>`. GitHub's renderer drops it and keeps the words. The wiki is corrected.

## Tests

`test/underline.test.tsx` holds one list of cases and runs each through `preview` and the canvas and, where it is one line, a table cell. The wiki names the two rare inputs on which they still differ. `test/browser/underline.spec.ts` presses the real keys and buttons on each surface.
