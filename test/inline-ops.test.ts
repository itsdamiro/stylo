import { expect, test } from "vitest"
import { markedContentAt } from "../src/toolbar/marked-content"
import { underlineString, wrapString } from "../src/toolbar/inline-ops"

/** Char span of `markedContentAt`, sliced back to text for readability. */
function content(text: string, pos: number): string | null {
  const run = markedContentAt(text, pos)
  return run ? text.slice(run.from, run.to) : null
}

test("markedContentAt spans a multi-word bold run", () => {
  const t = "x **alpha beta** y"
  expect(content(t, t.indexOf("alpha"))).toBe("alpha beta")
  expect(content(t, t.indexOf("beta") + 2)).toBe("alpha beta")
})

test("markedContentAt handles italic, strike and code", () => {
  expect(content("a *one two* b", 4)).toBe("one two")
  expect(content("a ~~one two~~ b", 5)).toBe("one two")
  expect(content("a `one two` b", 4)).toBe("one two")
})

test("markedContentAt returns the innermost run for a nested stack", () => {
  const t = "x ***alpha beta*** y"
  expect(content(t, t.indexOf("alpha"))).toBe("alpha beta")
})

test("markedContentAt spans the WHOLE link / wikilink, not just the label", () => {
  // Bold must wrap the construct (**[a](b)**), never land marks inside it.
  expect(content("see [two words](http://x) end", 6)).toBe("[two words](http://x)")
  expect(content("go [[Page Name]] now", 6)).toBe("[[Page Name]]")
  expect(content("go [[api/ref|the docs page]] now", 15)).toBe("[[api/ref|the docs page]]")
})

test("markedContentAt is null outside any run", () => {
  expect(content("just plain words", 6)).toBeNull()
  expect(content("x **bold** y", 0)).toBeNull()
})

test("markedContentAt ignores an empty pair", () => {
  expect(content("a **** b", 3)).toBeNull()
})

// A quick guard that wrapString still round-trips through markedContentAt spans.
test("wrapString unbolds the exact span markedContentAt reports", () => {
  const t = "x **alpha beta** y"
  const run = markedContentAt(t, 5)!
  expect(wrapString(t, run.from, run.to, "**").text).toBe("x alpha beta y")
})

test("underlineString takes the word at a caret, and toggles off a phrase that holds a pair", () => {
  expect(underlineString("one word two", 6, 6).text).toBe("one <u>word</u> two")
  const once = underlineString("a <u>b</u> c", 0, 12)
  expect(once.text).toBe("<u>a <u>b</u> c</u>")
  expect(underlineString(once.text, once.from, once.to)).toEqual({
    text: "a <u>b</u> c",
    from: 0,
    to: 12,
  })
  // a selection that starts inside a pair and ends outside it is not held by it
  expect(underlineString("a <u>b</u> c", 2, 12).text).toBe("a <u><u>b</u> c</u>")
  expect(underlineString("\\<u>a</u>", 5, 5).text).toBe("\\<u><u>a</u></u>")
})

test("markedContentAt takes an underlined phrase, or the closer mark inside it", () => {
  expect(markedContentAt("a <u>two words</u> b", 8)).toEqual({ from: 5, to: 14 })
  expect(markedContentAt("<u>x **bold** y</u>", 8)).toEqual({ from: 7, to: 11 })
  expect(markedContentAt("a <u>two words</u> b", 1)).toBeNull()
  expect(markedContentAt("a <u></u> b", 5)).toBeNull()
})
