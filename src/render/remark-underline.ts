import type { Emphasis, Html, Parents, PhrasingContent, Root } from "mdast"
import { visit } from "unist-util-visit"

/** Parents of whole blocks: a tag here is on a line of its own, so it has no text to underline. */
const BLOCK_PARENTS = new Set(["root", "blockquote", "listItem", "footnoteDefinition"])

const isTag = (node: { type: string }, tag: string): boolean =>
  node.type === "html" && (node as Html).value.toLowerCase() === tag

/**
 * Draws `<u>…</u>`, the pair the `underline` command writes, as a `<u>` element
 * (ADR-021). Only the bare tag with its partner in the same parent counts. Any
 * other HTML, a `<u>` with attributes included, stays the text it was.
 */
export function remarkUnderline() {
  return (tree: Root) => {
    visit(tree, (node) => {
      if (!("children" in node) || BLOCK_PARENTS.has(node.type)) return
      const parent = node as Parents
      if (!parent.children.some((child) => isTag(child, "<u>"))) return

      const out: PhrasingContent[] = []
      const open: number[] = [] // where in `out` each unpaired `<u>` sits
      for (const child of parent.children as PhrasingContent[]) {
        const at = isTag(child, "</u>") ? open.pop() : undefined
        if (at !== undefined && at < out.length - 1) {
          const children = out.splice(at).slice(1)
          out.push({ type: "emphasis", data: { hName: "u" }, children } satisfies Emphasis)
          continue
        }
        if (isTag(child, "<u>")) open.push(out.length)
        out.push(child)
      }
      parent.children = out
    })
  }
}
