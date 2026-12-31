import { Facet } from "@codemirror/state"

/**
 * Whether underline is offered: `Mod-u`, the Format menu's row and the selection
 * bar's default button. On while `underline` is in `toolbar.items`, as it is by
 * default (ADR-021), so a host whose own renderer drops `<u>` turns all of it off
 * in one place. Follows the `toolbar` prop.
 */
export const underlineKeyFacet = Facet.define<boolean, boolean>({
  combine: (values) => values[0] ?? false,
})
