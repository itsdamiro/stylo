---
title: "The public API, settled before 1.0"
created: 2026-12-31
type: journal
parent: index
tags:
  - stylo/journal
  - engineering/milestone
---

# The public API, settled before 1.0

## Context

A name or a type that is wrong at 1.0 stays wrong until 2.0. A review of every prop and exported type left nine points for the owner, who agreed to eight changes and kept one thing as it was: `inPlace.reveal` stays `"caret"`. The reasons are in [ADR-020](../../decisions/020-public-api-before-1-0.md) and in the amendment to [ADR-007](../../decisions/007-seamless-in-place.md); this note is about how it was built.

## What changed

- **Links in `preview`.** `src/render/preview-link.ts` decides who gets a click: the host's `onLinkClick`, or the browser. The handler is read through a ref at click time. The map of components that `react-markdown` draws with is rebuilt when one of its inputs changes, and a rebuilt map mounts the whole preview again, embeds and code blocks included. A handler written inline is new on every render, so passing it straight through would have done that on every keystroke in `split`.
- **`Mod-u`.** A facet, `src/toolbar/underline-key.ts`, says whether the `underline` button is on the bar. It sits with `readOnly` in the part of the editor that is reconfigured when a prop changes, so the key follows the toolbar without a remount. In an editable table cell the key is still taken when it does nothing, because the browser has an underline of its own for editable text.
- **Names and types.** `from` and `to` in `TaskToggleInfo`, `"always"` and `"focus"` for `stickyVisibility`, `"top"`, `"bottom"` or `false` for `sticky`, an element for a menu item's `icon`, the new type `SelectionBarItemId`, and `^18.0.0 || ^19.0.0` for React. The demo and the playground moved with them.

## Tests

`test/preview-link.test.tsx` holds the rules for a click on a link. `test/browser/preview-link.spec.ts` clicks for real, because only a browser shows that a middle click opens a tab and a footnote moves within the page. `Mod-u` is pressed on each surface, with and without the button, and in a table cell; a browser test presses it in a cell too, where the browser's own underline would show.
