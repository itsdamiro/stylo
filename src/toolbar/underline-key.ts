import { Facet } from "@codemirror/state"

/**
 * Whether `Mod-u` underlines: only while the host has the `underline` button on
 * the bar (ADR-020), because the `<u>` it writes shows as text where inline HTML
 * is not rendered. Follows the `toolbar` prop; read by the keymap and table cells.
 */
export const underlineKeyFacet = Facet.define<boolean, boolean>({
  combine: (values) => values[0] ?? false,
})
