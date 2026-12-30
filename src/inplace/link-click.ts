/**
 * Click a collapsed `[text](url)` in the seamless canvas and its URL editor
 * opens at the pointer — the same field the right-click menu and the selection
 * bar use. Under `reveal: "never"` the `(url)` is never on screen as text, so a
 * plain click otherwise has nowhere to go for an edit. The read side is
 * `link-hover.ts`; this is the write side (ADR-007 Stage 5, the click half).
 *
 * Scope:
 * - Only under `reveal: "never"`. In `"caret"` mode a click already reveals the
 *   source on that line, so inline editing is the path there.
 * - External links only. A wikilink click is navigation (`onWikiLinkClick`);
 *   its target stays editable through hover + the right-click menu.
 * - In a read-only document the click offers "Open link" alone, with no field.
 */

import { ViewPlugin, type EditorView, type PluginValue, type ViewUpdate } from "@codemirror/view"
import { inPlaceConfigFacet, revealModeFacet } from "./config"
import { createContextMenu, type ContextMenu } from "./context-menu"
import { linkRow, openLinkRows } from "./link-row"
import { hideOnReadOnly } from "./menu-open"

class LinkClickEditor implements PluginValue {
  private menu: ContextMenu
  private contentDOM: HTMLElement
  private onClick: (e: MouseEvent) => void

  constructor(view: EditorView) {
    this.menu = createContextMenu(view.dom.ownerDocument)
    view.dom.appendChild(this.menu.el)
    this.contentDOM = view.contentDOM

    this.onClick = (e: MouseEvent) => {
      if (view.state.facet(revealModeFacet) !== "never") return
      if (!view.state.facet(inPlaceConfigFacet).links) return
      const target = e.target as HTMLElement | null
      const el = target?.closest(".cm-inplace-link")
      if (!el || el.classList.contains("cm-inplace-wikilink")) return

      let pos = view.posAtDOM(el as HTMLElement)
      if (pos < 0) {
        const at = view.posAtCoords({ x: e.clientX, y: e.clientY })
        if (at == null) return
        pos = at
      }
      if (view.state.readOnly) {
        const rows = openLinkRows(view, pos)
        if (rows.length) this.menu.show(rows, e.clientX, e.clientY)
        return
      }
      view.dispatch({ selection: { anchor: pos } })
      this.menu.showField(linkRow(view), e.clientX, e.clientY)
    }
    this.contentDOM.addEventListener("click", this.onClick)
  }

  update(u: ViewUpdate) {
    hideOnReadOnly(u, this.menu)
  }

  destroy() {
    this.contentDOM.removeEventListener("click", this.onClick)
    this.menu.destroy()
  }
}

export const linkClickEditor = ViewPlugin.fromClass(LinkClickEditor)
