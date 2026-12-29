---
title: "A live demo page"
created: 2026-12-24
type: journal
parent: index
tags:
  - stylo/journal
  - engineering/milestone
---

# A live demo page

## Context

Trying Stylo meant installing it and its peers first. [ADR-019](../../decisions/019-live-demo-page.md) decides on a static page that anyone can type in, and has the alternatives. This is its first step: the page, its build and its test. It is not published yet.

## What changed

- **`demo/`** is the page: the name, the install command, links, a mode switch, a light/dark switch and the editor, opened on a short tour (`demo/tour.md`) that the visitor edits. It imports Stylo from `src/` and adds no dependency.
- **`npm run build:demo`** builds it for `/stylo/`, the path GitHub Pages will serve. It is a gate and a CI step.
- **`test/browser/demo.spec.ts`** drives the built page, not the dev server. Playwright builds it first and never reuses a running server, so the spec cannot pass on an old build.

On a wide window the page fills the screen and only the editor scrolls, which keeps the toolbar in view. On a phone the page scrolls as one.

## What the page found

With `reveal: "caret"`, the default, the first click on a `[[wikilink]]` on the in-place canvas does not reach `onWikiLinkClick`. The press moves the caret to that line, the line is redrawn with its marks showing, and the browser sends no `click` because the element it pressed is gone. A second click works. The unit test missed it because it dispatches a `click` on its own, without the press. The tour points at Preview for wikilinks until this is fixed.

## Left open

Publishing the page and linking to it are the next two steps in the record. Real phones and Safari have not been tried.

## 2026-12-29: the publish workflow

`.github/workflows/demo.yml` builds the page and publishes it to GitHub Pages when a version tag is pushed, or when it is run by hand. The build and the deployment are separate jobs: only the second holds the permission to publish, and it installs no packages.

- **No tag up to `v0.26.0` holds the page or the workflow,** so the first publication is either a manual run from `main` or the next release.
- **A release pushes its tag before `npm publish`,** so the page is ahead of npm until that publish succeeds.
- **GitHub Pages has to be set to "GitHub Actions" first,** and its `github-pages` environment has to allow `v*` tags. GitHub's documentation does not say what a new environment allows, so that is checked when it is set up.

## 2026-12-30: live, and linked

The page is at [itsdamiro.github.io/stylo](https://itsdamiro.github.io/stylo/), first published by a manual run from `main`. The tests in `test/browser/demo.spec.ts` passed against that address in Chromium. The README and `homepage` in `package.json` link to it; npm shows both with the next release.

A new `github-pages` environment allows only the default branch, which answers the question left open above. A rule for `v*` tags was added to it, so the next release publishes the page; no tag has done so yet.
