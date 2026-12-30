import { useImperativeHandle, useRef } from "react"
import type { Ref } from "react"
import { ensureSyntaxTree, syntaxTree } from "@codemirror/language"
import type { EditorState } from "@codemirror/state"
import { EditorView } from "@codemirror/view"
import type { SyntaxNode } from "@lezer/common"
import { frontmatterRange } from "./frontmatter"
import { invalidateEmbed } from "./render/embed-cache"
import { invalidateImage } from "./render/image-cache"
import type { EmbedSource, ImageSource, StyloHandle } from "./types"

/** How long `scrollToHeading` may spend parsing, in ms; half a megabyte takes about 75. */
const PARSE_LIMIT = 500

/**
 * Tells a real heading from a `# comment` in a code block, an HTML comment or the
 * frontmatter. Parses the whole document, once: asked line by line, the parser starts
 * over each time and a long note takes seconds. Past the limit, a line the parser did
 * not reach counts as a heading by its text.
 */
function headingCheck(state: EditorState): (pos: number) => boolean {
  const bodyFrom = frontmatterRange(state.doc)?.to ?? 0
  const tree = ensureSyntaxTree(state, state.doc.length, PARSE_LIMIT) ?? syntaxTree(state)
  return (pos) => {
    if (pos < bodyFrom) return false
    if (pos >= tree.length) return true
    for (let node: SyntaxNode | null = tree.resolveInner(pos, 1); node; node = node.parent)
      if (node.name.startsWith("ATXHeading")) return true
    return false
  }
}

/** Select the first ATX heading whose text matches, and scroll it to the top. */
function scrollToHeading(view: EditorView, text: string): boolean {
  const target = text.trim().toLowerCase()
  const { doc } = view.state
  let isHeading: ((pos: number) => boolean) | null = null
  for (let n = 1; n <= doc.lines; n++) {
    const line = doc.line(n)
    const m = /^ {0,3}#{1,6}[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/.exec(line.text)
    if (!m || m[1] === undefined) continue
    if (m[1].trim().toLowerCase() !== target) continue
    isHeading ??= headingCheck(view.state) // only once a line has matched
    if (!isHeading(line.from + line.text.indexOf("#"))) continue
    view.dispatch({
      selection: { anchor: line.from },
      effects: EditorView.scrollIntoView(line.from, { y: "start" }),
    })
    view.focus()
    return true
  }
  return false
}

/**
 * The imperative handle `Stylo` exposes through its ref. The two sources are
 * read through refs, so a changed `embedSource` or `imageSource` does not
 * rebuild the handle; it is rebuilt only when the surface's `view` changes.
 */
export function useStyloHandle(
  ref: Ref<StyloHandle>,
  view: EditorView | null,
  sources: { embedSource?: EmbedSource; imageSource?: ImageSource },
): void {
  const embedSourceRef = useRef(sources.embedSource)
  embedSourceRef.current = sources.embedSource
  const imageSourceRef = useRef(sources.imageSource)
  imageSourceRef.current = sources.imageSource

  useImperativeHandle(
    ref,
    () => ({
      focus: () => view?.focus(),
      getView: () => view,
      insertAtCursor: (md) => {
        if (!view || view.state.readOnly) return
        view.dispatch(view.state.replaceSelection(md))
        view.focus()
      },
      scrollToHeading: (text) => (view ? scrollToHeading(view, text) : false),
      invalidateEmbed: (ref) => {
        const source = embedSourceRef.current
        if (source) invalidateEmbed(source, ref)
      },
      invalidateImage: (src) => {
        const source = imageSourceRef.current
        if (source) invalidateImage(source, src)
      },
    }),
    [view],
  )
}
