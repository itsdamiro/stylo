import { applyChanges, type InlineOp, type InlineStr, wordAt } from "./inline-ops"

const OPEN = "<u>"
const CLOSE = "</u>"

interface UnderlineSpan {
  from: number
  to: number
  inner: string
}

/**
 * The `<u>…</u>` spans of `text`, in either letter case, a nested one before the
 * one around it. A tag with a backslash before it, or with no partner, is text.
 */
export function underlineSpans(text: string): UnderlineSpan[] {
  const opened: number[] = []
  const spans: UnderlineSpan[] = []
  for (const tag of text.matchAll(/(?<!\\)<(\/?)u>/gi)) {
    if (!tag[1]) {
      opened.push(tag.index)
      continue
    }
    const from = opened.pop()
    if (from === undefined) continue
    const inner = text.slice(from + OPEN.length, tag.index)
    spans.push({ from, to: tag.index + CLOSE.length, inner })
  }
  return spans
}

/** The innermost `<u>…</u>` span of `text` that holds all of `[from, to]`, or `null`. */
export function underlineAtIn(text: string, from: number, to = from): UnderlineSpan | null {
  return underlineSpans(text).find((s) => from >= s.from && to <= s.to) ?? null
}

/**
 * Toggle `<u>…</u>` around `[from, to)` of `text`. Markdown has no underline, so
 * this is an HTML tag pair, which Stylo draws (ADR-021); GitHub, for one, drops
 * it. Unwrap the span that holds the range, else wrap it; a bare caret in a word
 * takes the word, as {@link wrapOp} does.
 */
export function underlineOp(text: string, from: number, to: number): InlineOp {
  const hit = underlineAtIn(text, from, to)
  if (hit) {
    return {
      changes: [
        { from: hit.from, to: hit.from + OPEN.length, insert: "" },
        { from: hit.to - CLOSE.length, to: hit.to, insert: "" },
      ],
      from: hit.from,
      to: hit.from + hit.inner.length,
    }
  }
  const range = (from === to && wordAt(text, from)) || { from, to }
  return {
    changes: [
      { from: range.from, to: range.from, insert: OPEN },
      { from: range.to, to: range.to, insert: CLOSE },
    ],
    from: range.from + OPEN.length,
    to: range.to + OPEN.length,
  }
}

/** {@link underlineOp} resolved against a plain string, for editing one table cell. */
export function underlineString(text: string, from: number, to: number): InlineStr {
  const op = underlineOp(text, from, to)
  return { text: applyChanges(text, op.changes), from: op.from, to: op.to }
}
