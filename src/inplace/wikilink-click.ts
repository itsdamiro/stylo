/**
 * Calls the host's `onWikiLinkClick` when a rendered `[[wikilink]]` is clicked, on a line or in a table cell.
 *
 * The browser's own `click` is not enough. The press moves the caret, which redraws the line or the cell with its
 * source showing, so by the release the link has moved or is gone, and the browser sends its `click` elsewhere or
 * not at all. So the link is remembered on the press, and the release decides. The caret still moves as usual.
 */

import type { Extension } from "@codemirror/state"
import { ViewPlugin, type EditorView, type PluginValue } from "@codemirror/view"

/** How far the pointer may move, in px, and still be a click rather than a drag that selects text. */
const SLOP = 5

class WikiLinkClick implements PluginValue {
  private press: { target: string; x: number; y: number } | null = null
  private content: HTMLElement
  private win: Window

  constructor(
    view: EditorView,
    private open: (target: string) => void,
  ) {
    this.content = view.contentDOM
    this.win = view.dom.ownerDocument.defaultView ?? window
    // Capture: an editable table stops its presses from reaching the editor.
    this.content.addEventListener("mousedown", this.onDown, true)
    this.content.addEventListener("contextmenu", this.onMenu, true)
    this.content.addEventListener("click", this.onClick)
    // The window, not the document, so CodeMirror has finished its own release handling.
    this.win.addEventListener("mouseup", this.onUp)
  }

  /** The link under the pointer, unless it belongs to another editor that a host shows inside an embed. */
  private targetOf(e: MouseEvent) {
    const link = (e.target as Element).closest("[data-stylo-wikilink]")
    if (link?.closest(".cm-content") !== this.content) return null
    return link.getAttribute("data-stylo-wikilink")
  }

  /** The second press of a double click selects a word, and Shift extends the selection: neither opens the link. */
  private onDown = (e: MouseEvent) => {
    const target = e.button === 0 && !e.shiftKey && e.detail < 2 ? this.targetOf(e) : null
    this.press = target === null ? null : { target, x: e.clientX, y: e.clientY }
  }

  /** Ctrl-click on a Mac is a left press that opens the menu. */
  private onMenu = () => {
    this.press = null
  }

  private onUp = (e: MouseEvent) => {
    const press = this.press
    this.press = null
    if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) <= SLOP) {
      this.open(press.target)
    }
  }

  /** A click with no press behind it (`detail` is 0), from assistive technology or a script. */
  private onClick = (e: MouseEvent) => {
    const target = e.detail === 0 ? this.targetOf(e) : null
    if (target !== null) this.open(target)
  }

  destroy() {
    this.content.removeEventListener("mousedown", this.onDown, true)
    this.content.removeEventListener("contextmenu", this.onMenu, true)
    this.content.removeEventListener("click", this.onClick)
    this.win.removeEventListener("mouseup", this.onUp)
  }
}

export const wikiLinkClick = (open: (target: string) => void): Extension =>
  ViewPlugin.define((view) => new WikiLinkClick(view, open))
