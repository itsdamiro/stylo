---
title: "Read-only means read-only"
created: 2026-12-30
type: journal
parent: index
tags:
  - stylo/journal
  - engineering/milestone
---

# Read-only means read-only

## Context

A review of the public API before 1.0 found two bugs: a `readOnly` document could still be changed, and `scrollToHeading` could stop at a `# comment` in a code block. Following every place that writes to the document showed that the first was wider than the two cases the review had seen.

## What changed

- **The cause.** CodeMirror's `readOnly` is a flag that each command has to check. Its own commands do; those of `@codemirror/lang-markdown` (Enter and Backspace in a list, a URL pasted over a selection) and several of Stylo's did not.
- **A user's typing, pasting and deleting** is dropped in one place, a change filter in `src/editor/extensions.ts`. It goes by the transaction's user event, so a new `value`, a collaborator's edit and a host's own `dispatch` still apply.
- **Stylo's own commands** carry no such event, so each checks for itself: the formatting shortcuts, the table keys, removing a divider, `insertAtCursor` and the task checkbox, which is also disabled.
- **The edit fields** for a link and a formula no longer open under `reveal: "never"`. A link offers "Open link" alone, so a reader can still follow it. The row now shows only when the host has passed `onLinkClick`; before, it was always there and did nothing without one. A menu or field that is open when `readOnly` turns on closes.
- **`scrollToHeading`** asks the syntax tree whether a matching line is a heading. It parses the document once, and only after a line has matched; asking line by line took 2.5 seconds on a note of 114,000 characters, against 14 ms.

## Not changed

In `preview` a checkbox with `onTaskToggle` stays clickable under `readOnly`. The host asked for those clicks by passing the callback, so it stays that way on purpose.

## Tests

`test/readonly-inplace.test.tsx` presses each editing key at every position of a small document, on three surfaces. `test/browser/read-only.spec.ts` clicks and pastes for real. `test/imperative.test.tsx` holds the headings.
