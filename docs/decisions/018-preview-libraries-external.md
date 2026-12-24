---
type: decision
status: accepted
date: 2026-12-24
projects: [stylo]
concepts: [Math rendering, Host integration]
amends: [3]
supersedes: []
tags: [type/decision, status/accepted, project/stylo, topic/architecture]
---

# 018 — KaTeX and the remark/rehype libraries stay out of the bundle

> **Summary.** `dist/` stops carrying its own copy of KaTeX, `react-markdown` and the remark/rehype libraries; they stay regular dependencies and the host's bundler takes them from `node_modules`. Hosts already install them, and a host that overrides `katex` today gets a clean audit while Stylo still runs the old engine under a stylesheet that no longer fits it. It costs a little more JavaScript for a host with no Markdown libraries of its own, and it does not clear the KaTeX advisory by itself.

Accepted by the owner on 2026-12-24 as written: the libraries go external, stay in `dependencies`, and the KaTeX fix comes from upstream. Built the same day; the amendment at the end has what the build added.

## Context

`vite.config.ts` marks React, CodeMirror, Lezer and dnd-kit external. Everything else is bundled, so `dist/` holds KaTeX 0.16.47 (a 361 kB chunk) and the Markdown libraries (237 kB). `package.json` also lists those libraries under `dependencies`, so a host installs them too. The published JavaScript imports none of the installed copies. Only `dist/katex.css` reaches one, through `@import "katex/dist/katex.min.css"`.

**How this was measured.** On 2026-12-24, in scratch copies of 0.25.0 (`cb8edde`), with Node 20.20 and npm 11.8. Each variant was built, packed and installed into a small app based on `scripts/consumer/` (React 18, Vite 5), then built and opened in Chromium. kB is 1,000 bytes; "gzip" is the sum of the app's JavaScript files gzipped one by one.

- **A, today:** bundled, and listed as dependencies.
- **B, proposed:** external, and listed as dependencies.
- **C:** bundled, moved to `devDependencies`, with KaTeX's stylesheet and its 20 woff2 fonts copied into `dist/`.
- **D:** C, built with KaTeX 0.19.1 through an override in Stylo's own `package.json`.

### The package

|                                                      | A, today | B, external | C, bundled only | D, C on KaTeX 0.19.1 |
| ---------------------------------------------------- | -------- | ----------- | --------------- | -------------------- |
| JavaScript in `dist/`, without source maps           | 785 kB   | 187 kB      | 785 kB          | 785 kB               |
| Tarball, packed                                      | 906 kB   | 345 kB      | 1,171 kB        | 1,173 kB             |
| Tarball, unpacked                                    | 3.78 MB  | 1.20 MB     | 4.06 MB         | 4.06 MB              |
| Production packages a host installs, peers included  | 158      | 158         | 29              | 29                   |
| Size of those packages on disk                       | 24.0 MB  | 21.4 MB     | 13.6 MB         | 13.6 MB              |
| `npm audit` reports the KaTeX advisory through Stylo | yes      | yes         | no              | no                   |
| KaTeX that runs                                      | 0.16.47  | 0.16.47     | 0.16.47         | 0.19.1               |

`npm run check:package` passes for A and B. For C and D the same three steps (install, `tsc`, `vite build`) passed in the measuring app; the script itself was not run on them. `npm run check:size` passes for B, and the `katex` and `markdown` chunks are gone.

### What a host's app ends up with

| Host                                                                    | A, gzip | B, gzip | KaTeX copies in the app's JavaScript, A / B |
| ----------------------------------------------------------------------- | ------- | ------- | ------------------------------------------- |
| Uses Stylo only                                                         | 419 kB  | 424 kB  | 1 / 1                                       |
| Also uses `react-markdown`, `remark-gfm`, `remark-math`, `rehype-katex` | 553 kB  | 425 kB  | 2 / 1                                       |
| Depends on `katex@^0.19.1` itself, with no override                     | 497 kB  | 580 kB  | 2 / 3                                       |
| Overrides `katex` to 0.19.1                                             | 419 kB  | 424 kB  | 1 / 1                                       |

- B saves nothing for a host that uses Stylo only. It is 4.6 kB larger there.
- The saving is 128 kB for a host with the same Markdown libraries.
- The third row is the bad case for B. npm nests a 0.16 copy under Stylo and another under `rehype-katex`, and both reach the app. With an override as well (`"katex": "$katex"`, since npm wants it to match the direct dependency), B drops to one copy and 424 kB.

### Splitting, stylesheet and types

- **Lazy loading works in both.** In `source` mode the browser fetched one JavaScript file and no KaTeX, in A and in B. Opened in `preview` or `in-place`, it also fetched that view's chunk and a KaTeX chunk. The first load is 260 kB gzipped in both; `preview` then adds 134 kB in A and 139 kB in B, `in-place` 103 kB in both.
- **`katex.css` does not always match the engine today.** [ADR-003](003-katex-math-rendering.md) says the re-export guarantees a match. That holds only while the host resolves the version Stylo was built with, because the engine is frozen in `dist/` and the stylesheet is not. With `katex` overridden to 0.19.1, A ran the 0.16.47 engine under the 0.19.1 stylesheet. KaTeX 0.18.0 renamed its CSS classes, so sub- and superscripts came out nearly full size and the test formula grew from 44 to 50 px tall. `npm audit` no longer reported KaTeX, although the unpatched engine was still the one running.
- **B matches in that case:** engine and stylesheet were both 0.19.1 and the formula measured 44 px again.
- **One mismatch exists in both.** A host that imports `katex/dist/katex.min.css` from its own newer `katex`, instead of `@damiro/stylo/katex.css`, styles a 0.16 engine with a newer stylesheet.
- **The public types need none of these packages.** Five internal declaration files under `dist/render/` import types from `react-markdown` or `mdast`, but `dist/index.d.ts` does not reach them: `tsc` with `skipLibCheck: false` passed in C and D, where neither package was installed.

Bundling also carries a licence duty that Stylo does not meet today. KaTeX and the unified libraries are MIT, which asks that their copyright notice travel with copies. The tarball holds only Stylo's own `LICENSE`, and the built chunks contain no notices.

### The KaTeX advisory

[GHSA-238p-pmpm-9mq7](https://github.com/advisories/GHSA-238p-pmpm-9mq7) covers `katex` from 0.11.0 up to, not including, 0.18.2. It is rated low: if other code on the page has already polluted `Object.prototype`, KaTeX may read an inherited `trust` option as if the app had set it. Neither Stylo nor `rehype-katex` as Stylo calls it sets `trust`, so it relies on the default that the polluted prototype would replace.

`rehype-katex@7.0.1` and `micromark-extension-math@3.1.0` (under `remark-math`) both ask for `katex: ^0.16.0`. The last 0.16 release is 0.16.47, from May 2026, so no update inside that range has the fix. These are the ways out:

| Route                                                    | Fixes the engine that runs                  | Clears a host's audit | Notes                                                                                                                                                                                                                                                                                                   |
| -------------------------------------------------------- | ------------------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Wait for upstream                                        | Once both release and Stylo updates         | Same                  | [rehype-katex](https://github.com/remarkjs/remark-math/pull/122) and [micromark-extension-math](https://github.com/micromark/micromark-extension-math/pull/14) each have an open pull request to `^0.19`. A micromark maintainer wrote that this is not urgent and would go in the next major. No date. |
| The host overrides `katex` to 0.19.1                     | With B, yes. Today, no                      | Yes                   | With A it also breaks the layout, as above.                                                                                                                                                                                                                                                             |
| Stylo ships an `overrides` field                         | No                                          | No                    | npm reads the field only from the root project. Tested: the host still got 0.16.47.                                                                                                                                                                                                                     |
| Stylo raises only its own `katex` to `^0.19.1`, external | On the canvas only; `preview` stays on 0.16 | No                    | Two engines and one stylesheet: canvas math was right, `preview` math was wrong.                                                                                                                                                                                                                        |
| Stylo replaces `rehype-katex` with its own plugin        | Not built                                   | No                    | `remark-math` still installs KaTeX 0.16; `npm audit` flags `remark-math` with no `rehype-katex` present.                                                                                                                                                                                                |
| D, bundle 0.19.1                                         | Yes                                         | Yes                   | Works today without upstream. See Alternatives rejected.                                                                                                                                                                                                                                                |

KaTeX 0.19.1 works with Stylo's code as it is. In D's copy the typecheck, all 615 unit tests and the five math browser tests passed with no source change. The rest of the browser suite was not run against it.

## Decision

1. **Mark the libraries external in `vite.config.ts`:** `katex`, `react-markdown`, `rehype-katex`, `/^remark-/` and `unist-util-visit`. Remove the `manualChunks` function, which has nothing left to split (the output is the same without it).
2. **Keep them in `dependencies`, with the ranges they have.** They are not peers: a host should not have to install or name them, and a second copy costs size, not correctness (ADR-008 rejected a `katex` peer for that reason).
3. **Delete the `katex` and `markdown` budgets in `scripts/check-bundle-size.mjs`.** The script fails on a chunk without a budget, so bundling them again by accident fails CI; tried against today's build, it does.
4. **Keep `dist/katex.css` as the re-export it is.** Document it as the import to use, because it follows Stylo's copy of KaTeX. Say that `katex/dist/katex.min.css` is right only when the host's `katex` is the version Stylo resolves.
5. **Document the override for hosts that want the fix now:** `"overrides": { "katex": "0.19.1" }` in the host's `package.json`, with the pnpm and Yarn equivalents (only npm was tested here), valid from the release that carries this change. The release note says that on earlier versions the same override breaks math layout and leaves the old engine running.
6. **Take the fix from upstream when both packages release it.** Move `katex`, `rehype-katex` and `remark-math` in one change, so a single KaTeX version serves the canvas, `preview` and the stylesheet. Check on both pull requests before each Stylo release.
7. **Closing the slice.** Add an override run to `check:package` that fails when engine and stylesheet versions differ. Amend ADR-003 (the match guarantee and its "Bundle placement" section), and update the integration guide, the architecture overview, the README and the CHANGELOG. Ship it as a minor release.

## Consequences

- **Easier.** A host can patch or override KaTeX and the patched copy is the one that runs, with a stylesheet that fits. `npm audit` describes the code in the app. A host that already renders Markdown with these libraries stops shipping them twice. The tarball drops by 62%, and the missing licence notices stop being a question for these packages.
- **Harder.** Stylo no longer fixes the exact versions that run. A bad release inside a range reaches hosts without a Stylo release, and it has happened: `katex@0.16.34` threw on import in Node ([KaTeX issue 4152](https://github.com/KaTeX/KaTeX/issues/4152)). A host's lockfile is the protection.
- **Worse for one kind of host.** An app that depends on a newer `katex` itself and sets no override ships two old copies beside its own, about 82 kB gzipped more than today.
- **Hosts without a bundler** have to resolve these imports too, as they already do for React and CodeMirror. Not tested.
- **Left open.** A default install still shows the low advisory until upstream releases. Source maps are 684 kB of B's 1.20 MB unpacked size, and whether to publish them is a separate question.

## Alternatives rejected

- **Keep today's setup.** The host pays for the libraries twice, once in `dist/` and once in the install, and the override that people use for this advisory gives a false clean audit and broken math. Never right as it stands: either the bundle or the dependency entries should go.
- **Bundle and move the libraries to `devDependencies` (C).** The lightest install by far (29 packages instead of 158), and Stylo ships exactly what it tested. It loses because a host then has no way to patch KaTeX and `npm audit` cannot see it, so every advisory waits for a Stylo release. It also leaves the 128 kB of duplicates in apps that render Markdown, adds a font-copying step that ADR-003 rejected, and requires third-party notices in the package. Becomes right if install size or a quiet audit matters more to hosts than being able to patch.
- **C with KaTeX 0.19.1 (D).** The only route that clears the advisory for every host now, and it passed the tests listed above. It has C's costs, and Stylo would run its Markdown libraries outside the range they declare. Becomes right if a host cannot use an override and needs a clean audit before upstream releases, or if the advisory is raised above low.
- **Make the libraries peer dependencies.** One copy, but up to eight more packages for every host to install, for code that has no shared identity to protect. Becomes right if a host passes its own remark or rehype plugins through Stylo's API.
- **Make only `katex` external and keep bundling the Markdown libraries.** The bundled `rehype-katex` would import the same external `katex`, so overrides would work. The other libraries would still be installed and unused, and still duplicated. Becomes right if a remark release breaks hosts and Stylo needs to hold those versions. Not measured.
- **Fork the math parser and `rehype-katex` into `src/`.** About 740 lines to own, before counting `mdast-util-math`, to remove a low advisory. Becomes right if upstream is abandoned.
- **Replace KaTeX with Temml and MathML.** It would end the stylesheet problem as well. ADR-003 already sets when to revisit it.

## Amendment (2026-12-24): what the build found

- **pnpm and Yarn overrides, tested on the packed build** with `katex` at 0.19.1. In each case below, engine and stylesheet in the built app were both 0.19.1.

  | Manager                         | Where the override goes                                                     |
  | ------------------------------- | --------------------------------------------------------------------------- |
  | npm 11.8                        | `overrides` in `package.json`                                               |
  | pnpm 10.34                      | `overrides` in `pnpm-workspace.yaml`, or `pnpm.overrides` in `package.json` |
  | pnpm 12.30                      | `overrides` in `pnpm-workspace.yaml` only                                   |
  | Yarn 1.22                       | `resolutions` in `package.json`                                             |
  | Yarn 4 (PnP and `node-modules`) | `resolutions` in `package.json`                                             |

  pnpm 12 ignores `pnpm.overrides` with a warning, and the app stays on 0.16.47. The integration guide gives the `pnpm-workspace.yaml` form.

- **`katex@0.19.1` asks for Node 22.12 or later,** through `commander@15`, which only its command-line tool uses. On Node 20 npm and pnpm installed it anyway; Yarn 1 refused until told to ignore engines. `katex@0.18.2`, the first fixed release, still uses `commander@8`: it installed with Yarn 1 on Node 20 and drew the same math. The guide names it for that case.
- **0.25.1 is affected like 0.25.0.** It was released the same day and still bundles KaTeX, so the release note says "0.25.1 and earlier".
- **The override run in `check:package`,** against the old bundled configuration, fails with engine 0.16.47 and stylesheet 0.19.1.

## Amendment (2026-12-24): Stylo passes `trust: false` itself

Approved by the owner on 2026-12-24.

- **What is passed.** Every KaTeX call in Stylo names `trust: false`: the `rehype-katex` options in `src/render/Preview.tsx`, the canvas widget in `src/inplace/math.ts`, and math in a table cell in `src/inplace/inline-md.ts`. It is KaTeX's own default, so math renders as before. A new KaTeX call has to pass it too.
- **Why.** The advisory needs `trust` to be missing from the options: only then does KaTeX read a polluted `Object.prototype.trust`. Tested on 0.16.47 with that property set to `true`: `\href`, `\url`, `\includegraphics` and the `\html*` commands all took effect with `trust` left out, and none did with `trust: false`. This changes the Context above, which says that Stylo relies on the default.
- **What it does not do.** `npm audit` goes by the installed version, so it keeps listing the advisory until upstream releases and decision 6 is carried out. KaTeX 0.16 still reads its other options, such as `macros`, from a polluted prototype; what they expand to is still held to `trust: false`.
