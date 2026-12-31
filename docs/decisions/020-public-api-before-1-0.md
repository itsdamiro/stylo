---
type: decision
status: accepted
date: 2026-12-31
projects: [stylo]
concepts: [Host integration]
amends: [2, 7]
supersedes: []
tags: [type/decision, status/accepted, project/stylo, topic/architecture]
---

# 020 — Settle the public API before 1.0

> **Summary.** Eight small changes to props and types, made together in one 0.x release: two names, three narrower types, one dropped spelling, one shortcut tied to its button, and `onLinkClick` in `preview`. After 1.0 each would need a major version. It costs apps that use those names a small edit now.

Accepted by the owner, point by point, on 2026-12-30; the go-ahead to build it came on 2026-12-31.

## Context

From 1.0.0 the project follows Semantic Versioning, so a name or a type that is wrong at 1.0 stays wrong until 2.0. Every prop, exported type and handle method was read on 2026-12-30 with that in mind. Most of it stays. These parts did not hold up:

- `onLinkClick` was called only by the canvas's "Open link" row. In `preview` a normal link opened by itself in the same tab and left the app, while `onWikiLinkClick` worked in both. A host that passed the prop to `preview` got nothing, and no error.
- `TaskToggleInfo` names its positions `start` and `end`. `CellMark`, and CodeMirror itself, say `from` and `to`.
- `toolbar.stickyVisibility` took `"consistent"` or `"dynamic"`, which do not say when the bar shows.
- `toolbar.sticky: true` was a second spelling of `"bottom"`.
- `inPlace.selectionBarItems` accepted any toolbar id in its type. Seven work; the others were ignored without a word.
- `ContextMenuItem.icon` took a string as SVG path data, while a string in `ToolbarCustomItem.icon` shows as text.
- `Mod-u` wrote `<u>…</u>` even with no underline button on the bar. Stylo's own `preview` shows that as literal text.
- The peer range for `react` and `react-dom` was `>=18`, which promises a React 20 nobody has tested.

## Decision

1. **`onLinkClick` also handles a normal link in `preview` and in `split`'s preview pane.** With the prop, a plain click calls it with the link's `href` and Stylo does not navigate. Without it the link opens as before.
   - **The browser keeps a click with Cmd, Ctrl, Shift or Alt, and a middle click.** They ask for a new tab, a new window or a download, and app routers leave them alone too.
   - **The browser keeps footnote links,** the reference and the way back, because both ends are on the page.
   - **Any other `#…` link goes to the host.** Stylo gives headings no `id`, so the browser would have nowhere to go, and the canvas already hands such a link over.
   - **A link with no address left** does nothing; the browser would reload the page. That is an empty link, or one whose scheme the renderer blanks: `javascript:`, but also `tel:` and an app's own scheme. Which schemes `preview` lets through is unchanged.
   - **The handler is read at click time,** so passing a new function on each render does not rebuild the preview.
2. **`TaskToggleInfo` has `from` and `to`** in place of `start` and `end`, with the same meaning.
3. **`toolbar.stickyVisibility` is `"always"` (the default) or `"focus"`.**
4. **`toolbar.sticky` is `"top"`, `"bottom"` or `false`.**
5. **`inPlace.selectionBarItems` takes `SelectionBarItemId[]`,** a new exported type with the seven ids that work. Unknown ids from untyped code are still skipped.
6. **`ContextMenuItem.icon` is a React element.**
7. **`Mod-u` underlines only while `underline` is in `toolbar.items`,** and follows the prop live. Otherwise CodeMirror's own binding for the key, undo selection, applies. Inside an editable table cell, which CodeMirror's keys do not reach, it then does nothing. The command itself stays.
8. **The peer range is `^18.0.0 || ^19.0.0`.** A new React major is added once Stylo has been tested on it.

The default of `inPlace.reveal` was reviewed too and stays `"caret"`: see the amendment to [ADR-007](./007-seamless-in-place.md).

There are no aliases for the old spellings. All of it ships in one 0.x release, so that apps can try it before 1.0.

## Consequences

- **Easier.** An app opens web links its own way in every mode with one prop. TypeScript names each of the removed spellings at build time.
- **Harder.** An app without type checking gets no message: an old `stickyVisibility: "dynamic"` keeps the bar visible, `sticky: true` leaves it unpinned, a string icon draws nothing, and `start` and `end` are `undefined`. The changelog lists each old and new form.
- **A host that already passes `onLinkClick` sees its `preview` links change** from opening by themselves to calling it. That is the point of the change, but such a host has to open the link in the handler.
- **React 20 will need a Stylo release** before npm installs the two together without a warning or an error.
- **Left open.** What 1.0 promises (props, exported types, `--stylo-*` tokens, the class names the wiki lists) still has to be written down.

## Alternatives rejected

- **Leave the names and types as they are.** No work for anyone now, but each one becomes a 2.0 change. Right only if 1.0 were far away.
- **Keep the old spellings as deprecated aliases.** Kinder to apps, but it doubles the surface just before the version meant to fix it, and few apps use these names yet. Becomes right after 1.0, when a rename has to wait for a major version.
- **A separate prop for `preview` links.** No host would see a change it did not ask for, but the same event would have two names. Becomes right if a host needs the two surfaces to differ.
- **Send every click to `onLinkClick`, modified ones too.** A host could then not tell Cmd-click from a click, because the prop receives only the address. Becomes right if the prop ever receives the event.
- **Remove the `underline` command.** Its output shows only where the host renders inline HTML, but some hosts do, and they put the button on the bar on purpose.

## Amendment (2026-12-31): the underline button is on by default

[ADR-021](./021-draw-underline.md) draws `<u>…</u>` and adds `underline` to the default bar and to `SelectionBarItemId`, which now has eight ids. The rule in decision 7 stands: `Mod-u` underlines only while the button is on the bar, so by default it does.
