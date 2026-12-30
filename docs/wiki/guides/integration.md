---
title: "Integrating Stylo"
created: 2026-09-10
type: wiki-guides
parent: index
tags:
  - stylo/wiki
  - engineering/standard
---

# Integrating Stylo

Practical notes for dropping `<Stylo>` into an app: the module format and setup it expects, which props are live, how persistence is meant to work, the stylesheet and peer-dependency setup, and the theming contract. Each section links to the reference page that covers it in full.

## Requirements

- **A bundler, or a native-ESM runtime.** Stylo ships **ES modules only** — there is no CommonJS (`require`) build and no `main` entry. Any current bundler (Vite, Next.js, Rspack, webpack 5, Parcel) handles it; a project that still `require()`s its dependencies does not.
- **React 18 or 19**, as peer dependencies — `react` and `react-dom`. A later major is added once Stylo has been tested on it. Stylo shares the host's copy (see [Peer dependencies](#peer-dependencies--one-copy-each)).
- **CodeMirror 6 and Lezer**, as peer dependencies — the package list is in that same section.
- **Node 20.19 or later** for installing and building; nothing Stylo needs at runtime in the browser. The floor comes from `entities`, which `rehype-katex` brings in through `parse5`. On an older Node, npm warns and Yarn 1 stops with an engine error.

Two stylesheet imports, once, anywhere in your app entry:

```tsx
import "@damiro/stylo/styles.css" // required — structural CSS
import "@damiro/stylo/katex.css" // only if you render math
```

Each of these is expanded on below.

## `<Stylo>` is fully controlled

`value` is the document; `onChange(next)` fires on every edit. Stylo keeps **no internal copy and no dirty state** — render it from your own state and feed `value` straight back:

```tsx
const [doc, setDoc] = useState(initialMarkdown)
return <Stylo value={doc} onChange={setDoc} />
```

An "unsaved changes" indicator, undo history beyond the editor session, conflict resolution — all of that is app state you layer on top, because only the app knows the persistence policy.

## Most props are reactive; five are read at mount

`value`, `onChange`, `onSave`, `mode`, `toolbar`, `frontmatter`, `icons`, `readOnly`, `placeholder`, `className`, the click callbacks, and the styling tokens all update live.

**`inPlace`, `codeLanguages`, `wikiLinkSource`, `tagSource`, and `canvasHeader` are read once, when the editing surface mounts.** They feed the CodeMirror extension configuration, which is built at construction. Changing one after mount has no effect until the surface is recreated — give `<Stylo>` a `key` derived from the config:

```tsx
<Stylo
  key={`${theme}:${JSON.stringify(inPlaceConfig)}`}
  value={doc}
  onChange={setDoc}
  inPlace={inPlaceConfig}
  codeLanguages={languages}
  wikiLinkSource={wikiLinkSource}
/>
```

`embedSource` and `imageSource` are reactive on `preview` / `split` but **also read once at mount on the in-place canvas** — keep their identity stable there and remount to change them.

See [props · applied at mount](../reference/props.md#config-applied-at-mount) for the rationale and the full list.

## Persistence: `onChange` to debounce, `onSave` for `Mod-s`

There is no `autoSave` prop — persistence is a policy that belongs to the app. Wire a manual save (`onSave`, fired by `Cmd/Ctrl+S` and the opt-in `save` toolbar item) and your debounced auto-save to **one** "save now" path.

The [Auto-save guide](autosave.md) has a `useAutosave` hook that debounces `onChange`, skips a no-op save, flushes before the tab closes, and reports status — copy it rather than re-deriving the edge cases.

## Frontmatter is handed back raw

`onFrontmatter(raw)` gives you the YAML block between the leading `---` fences as a string, on mount and on every change. Stylo bundles **no YAML parser** — parse it with whatever your app already uses. The same split is available synchronously from the exported `splitFrontmatter(md)`, which returns `{ frontmatter, body } | null`. The `frontmatter` prop (`"hidden"` | `"code"`) controls only how the block appears on the `preview` / `split` surfaces. See [props · frontmatter](../reference/props.md#frontmatter-in-preview).

## Resolver failures are quiet — `onResolveError` to hear them

`embedSource`, `imageSource`, `wikiLinkSource` and `tagSource` swallow their own failures: a rejected embed falls back to literal `![[ref]]`, a rejected image to its literal `![alt](src)`, a rejected wikilink search shows no completions. When either is network-backed, wire **`onResolveError(error, info)`** so a backend outage is a log line or a toast, not a silent blank. It is observation only — the fallback is unchanged — and a resolver returning `null` is a valid result, not an error. See [props · resolver errors](../reference/props.md#resolver-errors).

## Stylesheets — import once

```tsx
import "@damiro/stylo/styles.css" // required — structural CSS
import "@damiro/stylo/katex.css" // only if you use math
```

`@damiro/stylo/katex.css` re-exports the stylesheet, with its fonts, of the KaTeX copy Stylo resolves, so it follows the engine when you update or override `katex`. Import it once and leave out `katex/dist/katex.min.css`. That file is right only when your app's `katex` is the same version as Stylo's (`npm ls katex` shows both): KaTeX 0.18.0 renamed its CSS classes, and a stylesheet from the other side of that change draws sub- and superscripts at the wrong size.

## KaTeX and the Markdown libraries

`katex`, `react-markdown`, `rehype-katex`, the `remark-*` plugins and `unist-util-visit` are regular dependencies. They install with Stylo, and your bundler takes them from `node_modules`; `dist/` has no copy of its own. An app that already uses them at compatible versions ships them once. See [ADR-018](../../decisions/018-preview-libraries-external.md).

### Overriding `katex`

`katex@0.16.47`, the version a default install gets, has a low-severity advisory, [GHSA-238p-pmpm-9mq7](https://github.com/advisories/GHSA-238p-pmpm-9mq7), fixed in 0.18.2: code on the page that has polluted `Object.prototype.trust` can switch on KaTeX's `trust` option, which lets `\href` and similar commands through. In releases after 0.26.0 Stylo passes `trust: false` at every KaTeX call, so its own math is not affected. `npm audit` goes by the installed version and still reports it. `rehype-katex` and `micromark-extension-math` (under `remark-math`) still ask for `^0.16.0`, so no ordinary update reaches the fix. To clear the report, or to take the fix for other code in your app that calls KaTeX, override `katex` in your app and keep `@damiro/stylo/katex.css` as the stylesheet. **On 0.25.1 and earlier the same override breaks math layout and leaves the old engine running**, although `npm audit` stops reporting it.

npm, in the app's `package.json` (if the app also depends on `katex` directly, write `"$katex"` as the value so that it follows that entry):

```json
{ "overrides": { "katex": "0.19.1" } }
```

pnpm, in `pnpm-workspace.yaml` (pnpm 12 ignores the older `pnpm.overrides` field in `package.json`):

```yaml
overrides:
  katex: 0.19.1
```

Yarn, in the app's `package.json`:

```json
{ "resolutions": { "katex": "0.19.1" } }
```

`katex@0.19.1` depends on a command-line parser that asks for Node 22.12 or later. Nothing in the browser uses it. npm and pnpm install it on an older Node anyway, but Yarn 1 stops with an engine error; `0.18.2` has the fix without that requirement.

If your app depends on a newer `katex` and sets no override, the build carries your copy plus the 0.16 copies nested under Stylo and `rehype-katex`. The override brings that down to one.

## Peer dependencies — one copy each

CodeMirror, Lezer, and React are peer dependencies. Stylo shares the host's copy so editor state, facets, and the syntax tree have a **single identity** — a second copy of `@codemirror/state` in the tree breaks `getView()`, custom extensions, and command dispatch in ways that are hard to trace. Install the same versions your app uses (or let it resolve to one), and add any `@codemirror/*` / `@lezer/*` packages that are not already there. See [ADR-008](../../decisions/008-codemirror-peer-dependency.md).

`@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` are **optional** peers — needed only if you render [`<StyloToolbarSettings />`](../reference/toolbar-settings.md). A plain `@damiro/stylo` import never pulls them.

## Extending the editor through `getView()`

The `ref` handle exposes `focus()`, `scrollToHeading(text)`, `insertAtCursor(md)`, `invalidateEmbed(ref?)`, `invalidateImage(src?)`, and `getView()` — the raw CodeMirror `EditorView`. Use `getView()` to dispatch commands, rather than importing a separate `EditorView` elsewhere and expecting shared state (see the peer-dependency note above). To add your own CodeMirror extensions, use the supported [`extensions` prop](host-extensions.md) instead of a post-mount `StateEffect.appendConfig`. Full list at [props · ref](../reference/props.md#ref--imperative-handle).

## Theming: override tokens, cover both modes

The palette is CSS custom properties on `.stylo` or any ancestor. Two rules:

- **When you override a colour token, set its dark value too.** The built-in dark palette activates under a `.dark` or `[data-theme="dark"]` ancestor (the `next-themes` / shadcn convention) — Stylo does **not** switch on `prefers-color-scheme`, so your theme layer toggles the class. Override a token and you own both states.
- `--stylo-radius`, `--stylo-font-size`, `--stylo-font-family`, and `--stylo-font-family-mono` are not colours — one setting serves both themes.

The full token tables (palette, table/guide, syntax colours) are in [props · styling tokens](../reference/props.md#styling-tokens).

## Fenced-code highlighting is opt-in

Stylo bundles no language grammars — the full set is ~110 lazy chunks. Fenced code renders in flat monospace until you pass `codeLanguages`: either `@codemirror/language-data`'s `languages` array, a curated subset of it, or a resolver function `(info) => Language | LanguageDescription | null`. It is a mount-time prop (see above). Details in [Fenced-code highlighting](../reference/code-languages.md).
