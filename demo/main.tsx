import { StrictMode, useLayoutEffect, useRef, useState, type MouseEvent } from "react"
import { createRoot } from "react-dom/client"
import { languages } from "@codemirror/language-data"
import {
  Stylo,
  type ImageSource,
  type InPlaceConfig,
  type StyloHandle,
  type StyloMode,
  type TaskToggleInfo,
  type ToolbarConfig,
  type WikiLinkSource,
} from "../src/index"
import { InstallCommand } from "./InstallCommand"
import tour from "./tour.md?raw"
import "../katex.css"
import "./styles.css"

const MODES: { id: StyloMode; label: string }[] = [
  { id: "in-place", label: "In place" },
  { id: "source", label: "Source" },
  { id: "preview", label: "Preview" },
  { id: "split", label: "Split" },
]

// Read once when the editor mounts, so they live outside the component.
const IN_PLACE: InPlaceConfig = { table: "cells", selectionUI: "bar" }
const TOOLBAR: ToolbarConfig = { overflow: "menu" }

/** Without it the canvas shows an image as its Markdown source. */
const imageSource: ImageSource = (src, alt) => (
  <img src={src} alt={alt} referrerPolicy="no-referrer" style={{ maxWidth: "100%" }} />
)

/** `[[` suggests the tour's headings, standing in for an app's list of notes. */
const headings = [...tour.matchAll(/^#+ (.+)$/gm)].map((match) => match[1] ?? "")
const wikiLinkSource: WikiLinkSource = (query) =>
  headings
    .filter((heading) => heading.toLowerCase().includes(query.trim().toLowerCase()))
    .map((target) => ({ target }))

/** `preview` has no editor for `scrollToHeading` to act on, so look in the page there. */
function scrollPreviewTo(target: string) {
  const name = target.toLowerCase()
  const rendered = document.querySelectorAll(".stylo :is(h1, h2, h3, h4, h5, h6)")
  const heading = [...rendered].find((el) => el.textContent?.trim().toLowerCase() === name)
  heading?.scrollIntoView()
}

/** `index.html` opens every link in a new tab; a footnote's stays here. */
function stayOnPage(event: MouseEvent) {
  const link = (event.target as Element).closest('a[href^="#"]')
  link?.setAttribute("target", "_self")
}

function Demo() {
  const [text, setText] = useState(tour)
  const [mode, setMode] = useState<StyloMode>("in-place")
  const [dark, setDark] = useState(() => matchMedia("(prefers-color-scheme: dark)").matches)
  const editor = useRef<StyloHandle>(null)

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light"
  }, [dark])

  const toggleTask = ({ from, to, checked }: TaskToggleInfo) =>
    setText((prev) => prev.slice(0, from) + (checked ? "[x]" : "[ ]") + prev.slice(to))

  return (
    <div className="page" data-mode={mode}>
      <header>
        <div className="intro">
          <h1>Stylo</h1>
          <p>
            A Markdown editor for React, with LaTeX math. The document stays plain text while you
            edit it.
          </p>
        </div>
        <nav aria-label="Project">
          <a href="https://github.com/itsdamiro/stylo">GitHub</a>
          <a href="https://www.npmjs.com/package/@damiro/stylo">npm</a>
        </nav>
        <InstallCommand />
      </header>

      <main onClick={stayOnPage}>
        <div className="controls">
          <div className="modes" role="group" aria-label="Editor mode">
            {MODES.map(({ id, label }) => (
              <button key={id} type="button" aria-pressed={mode === id} onClick={() => setMode(id)}>
                {label}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setDark(!dark)}>
            {dark ? "Light" : "Dark"}
            <span className="wide-only"> theme</span>
          </button>
        </div>

        <Stylo
          ref={editor}
          value={text}
          onChange={setText}
          mode={mode}
          inPlace={IN_PLACE}
          toolbar={TOOLBAR}
          codeLanguages={languages}
          imageSource={imageSource}
          wikiLinkSource={wikiLinkSource}
          onTaskToggle={toggleTask}
          onWikiLinkClick={(target) => {
            if (!editor.current?.scrollToHeading(target)) scrollPreviewTo(target)
          }}
          onLinkClick={(href) => {
            if (!href.startsWith("#")) window.open(href, "_blank", "noopener")
          }}
        />
      </main>

      <footer>Nothing you type is saved or sent. Reload the page to get the tour back.</footer>
    </div>
  )
}

const container = document.getElementById("root")
if (!container) throw new Error("#root not found")

createRoot(container).render(
  <StrictMode>
    <Demo />
  </StrictMode>,
)
