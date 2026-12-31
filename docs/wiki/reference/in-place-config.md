---
title: "In-place canvas configuration"
created: 2026-09-01
type: wiki-reference
parent: index
tags:
  - stylo/wiki
  - engineering/standard
---

# In-place canvas configuration

The `inPlace` prop turns individual [in-place canvas](../architecture/overview.md) decoration types off, leaving that construct rendered exactly as it appears in `mode="source"` — plain text, no cursor-reveal behaviour, nothing atomic. Specified in [ADR-005](../../decisions/005-in-place-decoration-toggles.md).

```tsx
<Stylo
  value={doc}
  onChange={setDoc}
  inPlace={{
    decorations: { tables: false, frontmatter: false },
    table: "cells",
    reveal: "caret",
    contextMenu: true,
    selectionUI: "menu",
  }}
/>
```

## `inPlace.decorations`

Every key is optional and defaults to `true`.

| Key              | Turns off                                                            |
| ---------------- | -------------------------------------------------------------------- |
| `headings`       | ATX heading sizing and `#` hiding                                    |
| `emphasis`       | bold / italic / underline / strikethrough / inline-code styling      |
| `links`          | `[text](url)` collapse to the link text                              |
| `wikilinks`      | `[[target\|label]]` collapse to the label                            |
| `math`           | `$…$` and `$$…$$` KaTeX widgets                                      |
| `lists`          | `-` / `*` / `+` bullet-glyph substitution                            |
| `tasks`          | interactive `[ ]` / `[x]` checkboxes                                 |
| `blockquote`     | left-border / muted framing, `>` hiding off-caret, and callouts      |
| `horizontalRule` | the rendered `<hr>`                                                  |
| `code`           | inline `` `code` `` styling and the fenced / indented code container |
| `frontmatter`    | the recessed in-place styling of the leading YAML block              |
| `tables`         | the rendered `<table>`                                               |
| `embeds`         | `![[ref]]` transclusion blocks (needs `embedSource`; see ADR-009)    |

With `headings` on, a heading line also carries `role="heading"` and `aria-level` so screen readers and outline tools see the structure — the `#` markers themselves are hidden (and, under `reveal: "never"`, never in the DOM), so the ARIA role stands in for an `<hN>` tag.

## `inPlace.table`

How the caret entering a table behaves. Optional, defaults to `"source"`.

| Value      | Behaviour                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `"source"` | The rendered `<table>` reveals its aligned pipe source under the caret — Tab / Shift-Tab / Enter walk the cells, widths and the delimiter rebuild live. `↓` from the line above (`↑` from the line below) steps onto that source rather than skipping the table. Obsidian's _Source mode_.                                                                                                                                                                                                                                                                                                                        |
| `"cells"`  | The rendered `<table>` stays on screen with `contenteditable` cells. Typing rewrites the matching Markdown, re-aligned on every keystroke. `↓` / `↑` from the surrounding lines move into the first / last cell; inside, arrow keys walk the grid — `↓` `↑` down the column, `←` `→` across at the text edge — and step back out past the first or last row. Tab / Enter also move between cells, past the last cell adds a row. Hovering the table shows an edge `+` to append a column or row; right-click (or long-press on touch) a cell for insert, delete, and column alignment. Obsidian's _Live Preview_. |

Either way a rendered cell shows inline formatting — `**bold**`, `*em*`, `~~strike~~`, `<u>underline</u>`, `` `code` ``, `[links]`, `[[wikilinks]]`, `$math$`. In `"source"` mode the whole table reveals its pipe source when the caret lands on it; in `"cells"` mode each cell swaps to its raw Markdown **while it has focus** and re-renders on blur, so you edit the source in place. With a cell focused the toolbar's inline buttons and their shortcuts (`Mod-b`, `Mod-i`, `Mod-u` with its button on the bar, `Mod-k`, `Mod-Shift-k`) wrap the cell's selection; `codeBlock` / `mathBlock` degrade to inline `` `code` `` / `$math$` there. Specified in [ADR-006](../../decisions/006-interactive-table-editing.md).

## `inPlace.contextMenu`

Optional, defaults to `true`. A right-click inside the canvas opens Stylo's own menu instead of the browser's. It has **one shape everywhere** (Obsidian's layout), so nothing jumps around:

| Row                    | Opens                                                                                                                                                                                                                                         |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Add link**           | A `[[target]]` field. Prefilled + **Remove link** and labelled **Edit link** when the caret is in one.                                                                                                                                        |
| **Add external link**  | A `[text](url)` field. Prefilled + **Open link** (fires `onLinkClick`; absent without it) + **Remove link**, labelled **Edit external link**, when the caret is in one.                                                                       |
| **Format** ›           | Bold · Italic · Underline (while [`toolbar.items`](./toolbar.md) has it) · Strikethrough · Inline code · a **Math** field (LaTeX for `$…$` / one-line `$$…$$`; prefilled + **Remove math**, labelled **Edit math**, when the caret is in one) |
| **Paragraph** ›        | Bulleted / Numbered / Task list · Heading 1–3 · **Body** (strip the heading) · Blockquote                                                                                                                                                     |
| **Insert** ›           | Table · Divider · Code block · Block math · Frontmatter — **greyed unless the line is empty**                                                                                                                                                 |
| **Cut / Copy / Paste** | Clipboard                                                                                                                                                                                                                                     |

A right-click with no selection first **selects the word under the pointer**, so the menu acts on that word. Items that can't produce valid Markdown where the caret sits are shown greyed. On a **blank line** the whole **Format** group is disabled and **Insert** is the live one (they swap on a line with text); on a bare caret with no word, the marks are disabled too. Inside an inline `` `code` `` / `$math$` span every other mark is disabled. Under `selectionUI: "bar"` or `"none"` the link rows and **Format** are dropped from the menu (they live on the floating bar or the toolbar); **Paragraph** and **Insert** always stay.

A right-click in an **editable table cell** opens the table's own structural menu (insert / delete row and column, align); on a word — or over an existing selection — it also carries a **Format** group and clipboard, so one menu covers the table and the text. Like the canvas, a right-click on a word with nothing selected selects that word first. A right-click **inside a fenced code block** replaces the menu with a **Language** field (edits the ` ```lang ` info string) and **Remove code block**, plus clipboard. A right-click on a **rendered thematic break** (`---` / `***` shown as an `<hr>` under `reveal: "never"`) offers **Remove divider** and clipboard — there is nothing to edit in a rule, so removal is the only action; Backspace or Delete on the rule does the same. A right-click outside the text area gets the browser's own menu. Set `contextMenu: false` to keep the browser menu everywhere.

A right-click with no selection first checks whether the pointer is inside a marked run. For an inline mark — `**bold**`, `*italic*`, `<u>underline</u>`, `~~strike~~`, `` `code` `` — it selects the run's text, so a toggle covers the whole phrase. For a `[label](url)` link or `[[Page|label]]` wikilink it selects the **entire construct**, so **Bold** / **Italic** / **Strike** wrap the link (`**[label](url)**`) rather than dropping marks inside the label, and **Edit link** still targets it. The same applies inside an editable table cell.

### Picking and ordering the groups

`contextMenu` also takes an object to choose which top-level groups appear and in what order:

```tsx
inPlace={{ contextMenu: { groups: ["paragraph", "insert", "clipboard"] } }}
```

`groups` is any subset of `"host" | "link" | "format" | "paragraph" | "insert" | "clipboard"`, in the order you want them (separated in the rendered menu). Omit it for all six in the default order (`host` first). `link` and `format` still yield to `selectionUI` — listing them has no effect when the marks live on the bar or the toolbar. The table-cell and fenced-code contexts honour `format` / `clipboard` from the list but are otherwise fixed.

### Host items

`contextMenu.items` adds the host's own entries, the way `toolbar.items` adds buttons. They are drawn as the `host` group, which is **first** unless `groups` places it elsewhere; a `groups` list without `"host"` hides them. The types `ContextMenuConfig`, `ContextMenuItem` and `MenuGroupId` are exported from the package entry.

```tsx
inPlace={{
  contextMenu: {
    items: [
      {
        id: "comment",
        title: "Comment",
        icon: <CommentIcon />, // an element that renders to an SVG
        when: "selection",
        readOnlySafe: true,
        run: (view) => openCommentBox(view.state.selection.main),
      },
    ],
  },
}}
```

| Field                 | Meaning                                                                                                                                                                                                                              |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `id`                  | Stable identity; the row carries `data-menu-item="<id>"` for styling.                                                                                                                                                                |
| `title`               | The label.                                                                                                                                                                                                                           |
| `icon`                | A React element that renders to an SVG. It is rendered once and copied as static markup: no state, no handlers.                                                                                                                      |
| `run(view, { rect })` | Called with the live view (the latest render's closure), the selection as it was when the menu opened (a right-click on a word selects it first), and `rect`: the screen `DOMRect` of that selection, to anchor a popover beside it. |
| `disabled`            | `(state) => boolean`, read each time the menu opens; the row is greyed.                                                                                                                                                              |
| `when`                | `"selection"` (non-empty selection only), `"no-selection"`, or `"always"` (default).                                                                                                                                                 |
| `readOnlySafe`        | Offer the item in a read-only note. Without it the item is hidden there, like every built-in row. Use it only for an item that never edits.                                                                                          |

The group appears in every context the menu has: the canvas, a fenced code block, the divider menu and an editable table cell (above **Format**, under the structural rows). A `when: "selection"` item simply hides where nothing is selected, such as on the divider. In a table cell the selection lives in the DOM, so just before `run` the selected text is mapped to its range in the document and set as the state selection; the cell keeps focus. `view.coordsAtPos` inside a table lands on the widget's edge, so `rect` there comes from the DOM selection (the cell itself when nothing is selected).

A **read-only** note shows no built-in row (they all edit), so its menu opens only when a listed `readOnlySafe` item applies to the selection; otherwise the browser's own menu is left alone.

### Marks inside table cells

A table cell is DOM outside CodeMirror's decoration system, so a host's `Decoration.mark` never reaches it. `inPlace.cellMarks` hands Stylo the marks in document positions instead, and Stylo draws them on the cell's characters:

```tsx
inPlace={{
  table: "cells",
  cellMarks: (state) => [
    { from: 120, to: 127, class: "my-hl", attributes: { "data-comment-id": "c1" }, cellClass: "has-note" },
  ],
}}
```

Each mark wraps the characters of a cell that fall inside `from`–`to` in an element with `class` and `attributes`, and adds `cellClass` to the `<td>` / `<th>` holding them (draw a dot with `::after`). The function is called with the state on each editor update; only cells whose marks changed are repainted, and the cell being edited is left alone until it loses focus. Syntax (`**`, link targets, `\|`) is skipped when mapping; a mark that covers no visible character, or a cell whose text cannot be aligned, marks the whole cell instead of nothing.

Marks and widgets draw on the rendered table of **either** `table` mode and of a `readOnly` document, so they work on Stylo's default (`"source"`), where a table is rendered until the caret enters it. There a press on a marked word or a host widget stays in the table: it does not reveal the source (which would remove the element before its `click` arrives), so a host's handler runs and its popup keeps its anchor. While the caret is inside the table its raw rows show, and the host's own `Decoration`s apply to them as to any text.

### Widgets inside table cells

A host's `Decoration.widget` is dropped inside a table for the same reason, so `inPlace.cellWidgets` takes elements in document positions:

```tsx
inPlace={{
  table: "cells",
  cellWidgets: (state) => [
    { pos: 127, key: `${id}:${text}`, toDOM: (view) => makeButton(view), cellClass: "has-change" },
  ],
}}
```

The element is inserted after the characters that end at `pos`, is `contenteditable="false"`, and is skipped whenever Stylo reads the cell's text, so its label never reaches the Markdown. A press on it does not focus the cell (that would rebuild the cell and the browser would send no `click`), so a button in it works. A position inside hidden syntax snaps to the nearest visible character; one that cannot be mapped goes at the end of the cell; one outside any cell is ignored.

A cell is repainted only when its widgets' `pos` or `key` change, so **`key` must change whenever what `toDOM` draws changes**; a host that forgets leaves a stale element in the cell. A cell being edited shows its raw source, with its marks but without widgets; they return when it loses focus.

### On touch

A right-click has no touch equivalent, so a **long-press** (roughly half a second, holding still) opens the same menu — both the canvas menu and the editable table's structural menu. A tap outside closes it. On a coarse-pointer device the table's edge `+` "add row" / "add column" strips, hover-only on a mouse, stay faintly visible so they can be tapped.

The long-press path is unit-tested; the gesture has not yet been through a hands-on pass on real iOS / Android hardware. On iOS in particular the system's own text-selection callout may still appear alongside Stylo's menu — Stylo does not suppress it (that would also remove the native paste bubble).

## `inPlace.selectionUI`

Optional, defaults to `"menu"`. Picks the affordance a non-empty text selection gets. Only one applies at a time, so the same buttons never appear twice.

| Value    | A selection gets                                                                                                                                       |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `"menu"` | The inline-mark group inside the right-click menu (bold / italic / underline / strike / code, Link and Wikilink fields, inline math). No floating bar. |
| `"bar"`  | A floating bar above the selection with those same inline-mark buttons; the right-click menu drops its inline group.                                   |
| `"none"` | Neither — the main toolbar is the only formatting surface.                                                                                             |

The main editor toolbar is independent of this setting: it is always present unless hidden through the `toolbar` prop, and it always acts on the current selection.

The floating bar's link and wikilink buttons open the same URL / target field the right-click menu uses, rather than dropping a `[text](url)` / `[[target]]` placeholder.

The bar also follows a text selection **inside an editable table cell** (`table: "cells"`), where the mark buttons apply to the cell; the link and wikilink buttons there fall back to the plain toggle, since the field editor works on the document selection.

### `inPlace.selectionBarItems`

Optional. An ordered subset of `bold` / `italic` / `underline` / `strike` / `code` / `link` / `wikilink` / `math` — the bar shows exactly these, in this order. Omit for all eight, with `underline` only while [`toolbar.items`](./toolbar.md) has it. The type `SelectionBarItemId`, exported from the package entry, is those eight ids, so TypeScript rejects any other. In untyped code an unknown id is ignored, and an empty or all-invalid list falls back to the default.

```tsx
inPlace={{ selectionUI: "bar", selectionBarItems: ["bold", "italic", "link"] }}
```

Both surfaces are styled through stable class names — `.cm-inplace-menu`, `.cm-inplace-menu-item`, `.cm-inplace-selbar`, `.cm-inplace-selbar-btn` — and inherit the `--stylo-*` tokens. Specified in the [right-click menu and selection bar note](../../journal/2026-09/2026-09-03_context-menu-and-selection-bar.md) and the [ADR-002 §Deferred amendment](../../decisions/002-editor-ux-and-customization.md).

## Callouts

A blockquote whose first line is `> [!type]` (optionally `> [!type] Title`, or a `-` / `+` fold marker that Stylo parses but ignores) renders as a tinted box on both the in-place canvas and the preview surface. The many Obsidian type names collapse to five colour buckets — `note`, `tip`, `warn`, `danger`, `example` — and the raw type is kept on a `data-callout` attribute that a `::before` label reads. Off-caret the `[!type]` token is hidden and the rest of the line is the title. Gated by `decorations.blockquote`.

Style hooks: `.cm-inplace-callout` / `.cm-inplace-callout-<bucket>` / `.cm-inplace-callout-head` on the canvas, `.stylo-callout` / `.stylo-callout-<bucket>` in preview. Each bucket sets `--stylo-callout-accent` from `--stylo-callout-<bucket>` (`#3b82f6` / `#22c55e` / `#f59e0b` / `#ef4444` / `#a855f7` by default) — override either level to reskin.

## Clicking a wikilink

A click on a rendered `[[wikilink]]`, on a line or in a table cell, calls `onWikiLinkClick` with its target. The click also puts the caret there, as a click on any text does, so under `reveal: "caret"` the line shows its source and a table cell opens for editing. Selecting is not opening: a drag that starts on the link, a Shift-click and the second click of a double click do not call it, and neither does a right-click.

The call comes on the release of the press, not from the browser's `click` event. The press redraws the line or the cell, which moves or removes the link, and a browser sends `click` only to an element that both the press and the release touched (`src/inplace/wikilink-click.ts`).

## Link & wikilink hover

Hovering a link or `[[wikilink]]` in the canvas shows a small bubble with its destination — the raw `(url)` or the `[[target]]`. Under `reveal: "never"` that destination is otherwise never on screen, so this is the way to read it without turning the link into an edit. Gated by `decorations.links` / `decorations.wikilinks`; styled through `.cm-inplace-href-tip`.

A rendered `$…$` / one-line `$$…$$` math widget gets the same treatment — hovering it shows its raw LaTeX, and clicking it opens the same **Math** field the right-click menu uses, at the pointer. Gated by `decorations.math`. A multi-line `$$` block is unaffected — it keeps its existing caret-reveal, the way a fenced code block did before it got the same treatment (ADR-007 rollout log).

In a `readOnly` document neither click edits: a link offers only **Open link** (nothing at all without `onLinkClick`), and a formula does nothing. The hover bubbles stay.

## Autoformat on type

On the canvas, a few Markdown shorthands expand as you finish typing them, so the seamless surface never leaves you looking at a raw marker. Each expansion is folded into the triggering keystroke's own transaction, so a single undo returns the literal text. Specified in [ADR-007](../../decisions/007-seamless-in-place.md) (Stage 5).

| You type                                | You get                                                                                                                                                                                                                         |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `[] ` / `[ ] ` at the start of a line   | `- [ ] ` — a task item                                                                                                                                                                                                          |
| ` ``` ` or `$$` alone on a line         | the block scaffolded with its closing fence, caret on the empty line between                                                                                                                                                    |
| `---` / `***` / `___` completing a line | a thematic break; a blank line is inserted above a `---` that sits directly under text so it is a rule, not a Setext `<h2>` underline, and a trailing newline is added when the rule is the last line so the caret steps off it |

`# `, `- `, `> ` and the other line prefixes need no expansion — their markers already hide as they are typed. Numbered-list markers keep their visible number, and inline `**…**` / `` `…` `` / `[…](…)` collapse on their own once the closing pair is typed. Pasted Markdown is **not** autoformatted — the rules fire only on single-character typing.

## Applied at mount

The **entire `inPlace` object** — `decorations`, `table`, `reveal`, `contextMenu`, `selectionUI`, `selectionBarItems` — is read once, when the in-place canvas is constructed. Changing it on an already-mounted `<Stylo>` has no effect, with one exception: the **`contextMenu.items`** list is read each time the menu opens, so a re-render's new `run` / `disabled` closures apply (`groups` and the on/off switch are still read once). **`cellMarks`** and **`cellWidgets`** are likewise read through a ref and called on each editor update (it is repainted when the document or its returned marks change, not on a re-render alone: a host whose marks live outside the editor state dispatches an empty transaction after changing them). The rest is a deliberate contract, not a gap: it is applied through the CodeMirror extension configuration, the same way `codeLanguages` and the toolbar shortcuts are, and a live-reconfiguration path was evaluated and rejected in the [ADR-005 config-lifecycle amendment](../../decisions/005-in-place-decoration-toggles.md).

To apply a change, remount the component with a `key` derived from the config:

```tsx
<Stylo
  key={inPlace.table} // or a hash of the whole config
  value={doc}
  onChange={setDoc}
  inPlace={inPlace}
/>
```

`value`, `onChange`, the callback props, `readOnly`, `placeholder`, `toolbar`, and `icons` are all fully reactive — only `inPlace`, `codeLanguages`, `wikiLinkSource`, `tagSource`, and `canvasHeader` need the remount.

## Not in this pass

Deferred, each its own later decision:

- `inPlace.frontmatter` — a `source` / `inline` / `properties` display mode; the `properties` panel needs YAML parsing and its own dependency.
- Drag-to-reorder rows / columns and multi-cell selection on the `"cells"` widget.
- A consumer-supplied decorator hook for custom in-place node types.

See the [in-place canvas tracker](../../journal/2026-09/2026-09-01_in-place-canvas.md) for what each of the thirteen constructs above does when it is on.
