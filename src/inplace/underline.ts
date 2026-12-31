/**
 * The `<u>…</u>` pairs of the canvas (ADR-021). Markdown has no underline node:
 * the parser gives each tag its own `HTMLTag`, so they are paired here, by the
 * rule of `preview`'s `remark-underline.ts`: bare tags only, both in the same
 * parent, with something between them. The two can still differ where this
 * grammar reads more than `preview`'s: `^` and `~` as super- and subscript.
 */

import type { Text } from "@codemirror/state"
import { Decoration } from "@codemirror/view"
import type { SyntaxNode, SyntaxNodeRef } from "@lezer/common"
import type { NodeCtx } from "./nodes"
import { rangeRevealed } from "./scan"

/** The nodes that hold inline text. */
const INLINE_PARENT =
  /^(Paragraph|Task|TableCell|(ATX|Setext)Heading\d|StrongEmphasis|Emphasis|Strikethrough|Link)$/

interface Span {
  from: number
  to: number
}

/** The pairs directly inside `parent`, a nested one before the one around it. */
export function underlinePairs(parent: SyntaxNode, doc: Text): { open: Span; close: Span }[] {
  if (!INLINE_PARENT.test(parent.name)) return []
  // The inside of a `[[wikilink]]`: its target is taken as written, tags and all.
  if (parent.name === "Link" && doc.sliceString(parent.from - 1, parent.from) === "[") return []
  const opened: Span[] = []
  const pairs: { open: Span; close: Span }[] = []
  for (const tag of parent.getChildren("HTMLTag")) {
    const text = doc.sliceString(tag.from, Math.min(tag.to, tag.from + 5)).toLowerCase()
    if (text === "<u>") opened.push(tag)
    if (text !== "</u>") continue
    const open = opened.pop()
    if (open && tag.from > open.to) pairs.push({ open, close: tag })
  }
  return pairs
}

/** The half of a pair that `node` is in, or `null`. */
export function underlineTagAt(node: SyntaxNode, doc: Text): Span | null {
  let tag: SyntaxNode | null = node
  while (tag && tag.name !== "HTMLTag") tag = tag.parent
  if (!tag?.parent) return null
  const { from } = tag
  const paired = underlinePairs(tag.parent, doc).some(
    (p) => p.open.from === from || p.close.from === from,
  )
  return paired ? tag : null
}

/** Underline the text of each pair directly inside `node`, and hide its tags off-caret. */
export function decorateUnderlines(node: SyntaxNodeRef, ctx: NodeCtx): void {
  if (!ctx.toggles.emphasis || !INLINE_PARENT.test(node.name)) return
  const { doc, revealed, out, visible } = ctx
  for (const { open, close } of underlinePairs(node.node, doc)) {
    if (close.to < visible.from || open.from > visible.to) continue
    out.push(Decoration.mark({ class: "cm-inplace-underline" }).range(open.to, close.from))
    if (rangeRevealed(revealed, doc, open.from, close.to)) continue
    out.push(Decoration.replace({}).range(open.from, open.to))
    out.push(Decoration.replace({}).range(close.from, close.to))
  }
}
