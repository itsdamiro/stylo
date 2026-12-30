import { StateEffect, StateField } from "@codemirror/state"
import type { ViewUpdate } from "@codemirror/view"

/**
 * Tracks whether the in-place right-click menu is open. The selection bar reads
 * it and steps aside while the menu is up, rather than the two floating popups
 * overlapping at the same `z-index` with no awareness of each other. The menu
 * controller (`menu-plugin.ts`) dispatches `setMenuOpen` on open and on every
 * dismissal path.
 */
export const setMenuOpen = StateEffect.define<boolean>()

export const menuOpenField = StateField.define<boolean>({
  create: () => false,
  update(open, tr) {
    for (const e of tr.effects) if (e.is(setMenuOpen)) open = e.value
    return open
  },
})

/**
 * Close a floating menu when the document turns read-only: its rows were built
 * while the document could be edited. Deferred, because closing the right-click
 * menu dispatches, which a view does not allow inside an update.
 */
export function hideOnReadOnly(u: ViewUpdate, menu: { hide: () => void }): void {
  if (u.state.readOnly && !u.startState.readOnly) queueMicrotask(() => menu.hide())
}
