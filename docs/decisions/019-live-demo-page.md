---
type: decision
status: accepted
date: 2026-12-24
projects: [stylo]
concepts: [Host integration]
amends: []
supersedes: []
tags: [type/decision, status/accepted, project/stylo, topic/architecture, topic/privacy]
---

# 019 — A live demo page, built from this repository and published on GitHub Pages

> **Summary.** A small static page in `demo/` lets anyone type in Stylo without installing it. GitHub Pages serves it, and a version tag publishes it, so it shows what `npm install` gives. It costs one page, one workflow and one more gate to keep working; the npm package does not change.

Accepted by the owner on 2026-12-24, as a plan with three steps: the page with its build and its test, then the publish workflow, then the links to it.

## Context

Someone who finds Stylo on npm or GitHub sees one screenshot. To try it they have to install the package and seven CodeMirror and Lezer peers, then write a component around it.

`playground/` cannot be published as it is. It is a test bench with debug controls, and it loads and saves through `/api/doc`, an endpoint that exists only in the dev server (`vite.config.ts`).

A throwaway static build of a minimal page was tried on 2026-12-24, served from `/stylo/`:

- In Chromium at 1280 px and at a 390 px phone size, all four modes opened and typing worked, with no console error, no missing file, no request to another site and no sideways scroll. Real phones and Safari were not tried.
- The first load was 478 kB in 10 requests: 393 kB of JavaScript, 11 kB of CSS (both gzipped) and 73 kB of fonts.
- It needed no new dependency. Everything it used was already in `devDependencies`.

## Decision

1. **A `demo/` folder with its own Vite config,** importing Stylo from `src/`. The package's `files` stays `dist` only, so nothing in `demo/` reaches npm.
2. **One screen.** The name, one sentence, the install command with a copy button, links to GitHub and npm, then the editor with a mode switch and a light/dark switch. There is no settings panel; the playground keeps those.
3. **The document is a short guided tour, edited in place:** headings and marks, math, a table, tasks, a callout, a wikilink, an image and code. Each paragraph is one line, because the canvas shows a hard wrap as a line break, and there is no frontmatter, because it would be the first thing a visitor sees.
4. **Nothing is saved or sent.** A reload brings the tour back, and the page says so. It has no analytics, no cookies and no storage. Its own files come from its own origin; the one exception is an image address a visitor types, which the browser then fetches.
5. **`npm run build:demo` is a gate and a CI step,** and a browser test drives the built page under `/stylo/`, the path GitHub Pages will use. An API change that breaks the demo fails there.
6. **GitHub Actions publishes to GitHub Pages on a version tag (`v*`),** plus a manual run. This is a separate pull request, and the owner turns GitHub Pages on.
7. **The README, `homepage` in `package.json` and the repository's website field link to the page** once it is live and checked.

## Consequences

- **Easier.** Trying Stylo takes one click, on a phone too. The demo is also a second real host in the repository, next to the consumer in `scripts/consumer/`.
- **Harder.** A breaking API change before 1.0 has to be made in the demo as well.
- **The demo can differ from the npm package in one way:** it compiles `src/` with this repository's lockfile, not the published `dist/`. `npm run check:package` is what tests the package.
- **Left open.** Real phones and Safari have to be checked by hand once the page is live.

## Alternatives rejected

- **Vercel, Netlify or Cloudflare Pages.** A second account and service for a static page. Becomes right if a preview per pull request or a server is wanted.
- **Only a StackBlitz or CodeSandbox link.** No hosting, and visitors see the code, but it starts slowly and works poorly on a phone. Could be added beside the page later.
- **Publish the playground.** The least work, but it would show debug controls as if they were the product, and it needs the dev server. Becomes right if the playground ever loses both.
- **Publish on every push to `main`.** Simpler to set up, but the demo would run ahead of npm. Becomes right if releases become as frequent as merges.
- **Build the demo from the npm package.** It would show exactly what a visitor installs, but a breaking change would surface only after the release that made it. Becomes right if the demo moves to its own repository.
