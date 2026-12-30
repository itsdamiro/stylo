import type { Extension } from "@codemirror/state"
import {
  Decoration,
  type DecorationSet,
  EditorView,
  ViewPlugin,
  type ViewUpdate,
} from "@codemirror/view"
import { buildDecorations } from "./decorate"

/**
 * Owns the in-place decoration set and rebuilds it when the document, the
 * viewport, the selection, or `readOnly` changes. Selection is a trigger because
 * the cursor-reveal behaviour depends on where the caret sits; `readOnly`, because
 * it disables the task checkboxes.
 *
 * Also provides `EditorView.atomicRanges` covering every replacing decoration —
 * hidden markers and widgets alike — so the caret steps over hidden syntax
 * instead of into invisible positions.
 *
 * Exported (not just the factory) so tests can read the live sets via
 * `view.plugin(inPlacePlugin)`.
 */
export const inPlacePlugin = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet
    atomic: DecorationSet

    constructor(view: EditorView) {
      const built = buildDecorations(view)
      this.decorations = built.decorations
      this.atomic = built.atomic
    }

    update(update: ViewUpdate) {
      const readOnlyToggled = update.startState.readOnly !== update.state.readOnly
      if (update.docChanged || update.viewportChanged || update.selectionSet || readOnlyToggled) {
        const built = buildDecorations(update.view)
        this.decorations = built.decorations
        this.atomic = built.atomic
      }
    }
  },
  {
    decorations: (plugin) => plugin.decorations,
    provide: (plugin) =>
      EditorView.atomicRanges.of((view) => view.plugin(plugin)?.atomic ?? Decoration.none),
  },
)

export function inPlaceDecorations(): Extension {
  return inPlacePlugin
}
