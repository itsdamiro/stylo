---
title: "KaTeX and the remark/rehype libraries leave the bundle"
created: 2026-12-24
type: journal
parent: index
tags:
  - stylo/journal
  - engineering/milestone
---

# KaTeX and the remark/rehype libraries leave the bundle

## Context

`dist/` carried its own KaTeX and Markdown libraries while `package.json` also listed them as dependencies. A host that overrode `katex` to clear an advisory got a clean `npm audit`, the old engine, and a stylesheet that no longer fitted it. [ADR-018](../../decisions/018-preview-libraries-external.md) has the measurements and the alternatives.

## What changed

- **`vite.config.ts`** marks `katex`, `react-markdown`, `rehype-katex`, `/^remark-/` and `unist-util-visit` external. `manualChunks` is gone, with nothing left to split.
- **`scripts/check-bundle-size.mjs`** has no `katex` or `markdown` budget, so bundling either again fails as an unbudgeted chunk.
- **`scripts/smoke-package.mjs`** installs a second consumer with `katex` overridden to 0.19.1 and fails unless the engine and the stylesheet in the built app are both that version.
- **Docs.** ADR-003 is amended, and the integration guide has a section on overriding `katex` with npm, pnpm and Yarn.

No source file and no dependency range changed.

## Proof

- **The new check fails on the old build:** with the previous `vite.config.ts` it reports engine 0.16.47 and stylesheet 0.19.1, exit 1. With the new one both are 0.19.1.
- **In Chromium, on packed builds in a consumer app,** with a display sum, inline math and math in a table cell. `preview` and `in-place` gave the same numbers:

| Build            | `katex`            | Display formula | Superscript size, relative to the base |
| ---------------- | ------------------ | --------------- | -------------------------------------- |
| Bundled (before) | default            | 53 px           | 0.7                                    |
| Bundled (before) | overridden, 0.19.1 | 58.7 px         | 1.0                                    |
| External (after) | default            | 53 px           | 0.7                                    |
| External (after) | overridden, 0.19.1 | 53 px           | 0.7                                    |

- `source` mode fetched one JavaScript file and no KaTeX in all four.

## Left open

A default install still shows the advisory until `rehype-katex` and `micromark-extension-math` release support for a newer KaTeX. Both pull requests are linked in the record, to be checked before each release.
