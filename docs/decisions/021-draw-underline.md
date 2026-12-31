---
type: decision
status: accepted
date: 2026-12-31
projects: [stylo]
concepts: [In-place canvas, Host integration]
amends: [2, 20]
supersedes: []
tags: [type/decision, status/accepted, project/stylo, topic/architecture]
---

# 021 — Draw underline, and offer it by default

> **Summary.** Stylo draws a plain `<u>…</u>` as underlined text in every rendered view, and `underline` joins the default toolbar, the Format menu and the selection bar. Today the command writes tags that Stylo itself shows as text. It costs a default that writes HTML into the document, which some other renderers drop.

Accepted by the owner on 2026-12-31 as proposed, with the button on by default.

## Context

Markdown has no underline. The `underline` command writes a `<u>…</u>` pair, and Stylo shows both tags as text on the canvas and in `preview`. That is why the button is off by default ([ADR-002](./002-editor-ux-and-customization.md)) and why `Mod-u` works only with the button on the bar ([ADR-020](./020-public-api-before-1-0.md), decision 7).

On 2026-12-31 the owner pressed `Mod-u` on the live demo page (then 0.27.0), saw the tags, and looked for the option in the menus: "I dont have any idea how to access underline option". On drawing a real underline: "yes, I think we need it".

What was checked that day:

- **`preview` can draw it without allowing HTML.** A throwaway plugin of about 15 lines paired `<u>` with `</u>` in the parsed document. It handled bold and links inside, an underline inside bold, nesting, a table cell and two lines of one paragraph. A tag with an attribute, a `<script>` inside, an unclosed tag, an escaped tag and tags in code all stayed text. It needed no new dependency.
- **The editor's parser already marks both tags** (`HTMLTag`), so the canvas can hide them the way it hides `**`.
- **GitHub drops `<u>`.** Its own renderer returns the words with no underline and no tags; it keeps `<ins>`, which it underlines. The wiki says GitHub renders `<u>`, which is wrong.
- **The default bar already writes syntax that plain Markdown lacks:** wikilinks, math and frontmatter.

## Decision

1. **The text stays `<u>…</u>`.** No new syntax, and documents that already hold it are drawn without a change.
2. **`preview` and `split` draw the pair as a `<u>` element,** through a small remark plugin in `src/render/`. Only the bare tag counts, in either letter case, with both ends in the same parent. Everything else, attributes included, stays text, and no other HTML is let through.
3. **The canvas underlines the text and hides the tags** the way it does for bold, under the `emphasis` toggle and by the `reveal` setting. The caret, Backspace and Delete treat the hidden tags as they treat a hidden `**`, and a table cell draws the pair too. The class is `cm-inplace-underline`, for a host's own style.
4. **`underline` joins the default sets,** after `italic`: the toolbar, the right-click Format menu and the selection bar. `SelectionBarItemId` gains `"underline"`.
5. **`toolbar.items` stays the switch.** A host that passes its own list without `underline` has no button, no `Mod-u` and no `underline` row in the Format menu. The same goes for `toolbar={false}`. The selection bar follows the same switch unless the host lists its own `selectionBarItems`.
6. **The wiki is corrected** where it says that GitHub renders `<u>`, and says what other renderers do with it.
7. **The demo tour shows an underlined word,** so that a visitor finds it.

It ships as its own 0.x release after 0.28.0, before 1.0, because it changes a default.

## Consequences

- **Size.** It adds about 700 B to the canvas chunk, 350 B to the shared editor chunk and 230 B to `preview`, gzipped, so the canvas budget went from 27,500 to 28,000 B.
- **Easier.** What a person underlines looks underlined in every view but `source`, and the button is where they look for it.
- **Harder.** An app on the default bar gets one more button, and `Mod-u` writes tags there. If that app shows its documents with another renderer, the tags may show or the underline may be lost, as on GitHub. Leaving `underline` out of `toolbar.items` turns it off; the changelog has to say so.
- **A document that shows `<u>` as text on purpose** is drawn underlined after the update. Backticks or a backslash keep it as text.
- **An underline looks like a link** to some readers. Stylo's links are told apart by colour, not underline, so the two stay different here.
- **Left open.** Other simple tags (`<sub>`, `<sup>`, `<kbd>`, `<mark>`) could be drawn the same way, each on its own request.

## Alternatives rejected

- **Draw it, but keep the button off by default.** No app would see a change it did not ask for. But the owner looked for the option and did not find it, and the main reason for hiding it, that Stylo shows the tags, is gone. Becomes right if apps on the default bar mostly show their documents with a renderer that drops `<u>`.
- **Write `<ins>` instead.** GitHub underlines it, but it means "inserted text", which some screen readers and styles treat as an edit, and existing documents hold `<u>`. Becomes right if showing Stylo's documents on GitHub is a main use.
- **Allow raw HTML with `rehype-raw`.** Every tag would work, but it is a new dependency, and an app would then have to sanitise what people write. Becomes right only as a host's own opt-in.
- **A syntax of its own, such as `++text++`.** Shorter to type, but no common renderer knows it, so the plus signs would show everywhere else.
- **Remove underline.** The smallest surface, and true to plain Markdown. It is what the owner decided against here.
