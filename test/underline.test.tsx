import { markdownLanguage } from "@codemirror/lang-markdown"
import { EditorSelection, EditorState } from "@codemirror/state"
import { EditorView } from "@codemirror/view"
import { cleanup, render } from "@testing-library/react"
import { afterEach, describe, expect, test, vi } from "vitest"
import { Stylo, type InPlaceConfig, type ToolbarConfig } from "../src"
import { inPlaceConfigFacet, resolveToggles, revealModeFacet } from "../src/inplace/config"
import { menuRows } from "../src/inplace/context-menu-actions"
import type { MenuAction, MenuSubmenu } from "../src/inplace/context-menu"
import {
  arrowAcrossMarkerRight,
  deleteAcrossMarkerBackward,
  deleteAcrossMarkerForward,
} from "../src/inplace/edit-boundaries"
import { inPlaceInsertAssociation } from "../src/inplace/edit-insert-assoc"
import { inPlaceDecorations } from "../src/inplace/plugin"
import { wrapAt } from "../src/inplace/wrap-at"
import { renderInline } from "../src/inplace/inline-md"
import { Preview } from "../src/render/Preview"
import { underlineKeyFacet } from "../src/toolbar/underline-key"

afterEach(() => {
  cleanup()
  document.querySelectorAll(".cm-inplace-menu, .cm-inplace-selbar").forEach((n) => n.remove())
})

/** `md` with each drawn underline as `{…}`, so a stray tag shows as text. */
const inPreview = (md: string) => {
  const { container, unmount } = render(<Preview value={md} />)
  container.querySelectorAll("u").forEach((u) => (u.prepend("{"), u.append("}")))
  const text = container.textContent!.trim()
  unmount()
  return text
}

const canvas = (doc: string, head = doc.length, emphasis = true) =>
  new EditorView({
    parent: document.body,
    state: EditorState.create({
      doc,
      selection: EditorSelection.single(head),
      extensions: [
        markdownLanguage,
        inPlaceConfigFacet.of(resolveToggles({ decorations: { emphasis } })),
        revealModeFacet.of("never"),
        inPlaceDecorations(),
        inPlaceInsertAssociation,
      ],
    }),
  })

/** The same for the canvas. An underline is several spans when another mark splits it. */
const onCanvas = (md: string, emphasis = true) => {
  const view = canvas(md, md.length, emphasis)
  view.contentDOM
    .querySelectorAll(".cm-inplace-underline")
    .forEach((u) => (u.prepend("{"), u.append("}")))
  const text = [...view.contentDOM.querySelectorAll(".cm-line")]
    .map((l) => l.textContent)
    .join("\n")
  view.destroy()
  return text.trim()
}

/** The same for the text of a table cell. */
const inCell = (md: string) => {
  const cell = document.createElement("td")
  cell.append(renderInline(md))
  cell.querySelectorAll("u").forEach((u) => (u.prepend("{"), u.append("}")))
  return cell.textContent
}

describe("what counts as an underline is the same in preview, on the canvas and in a cell", () => {
  test.each([
    ["in a sentence", "a <u>full menu</u> b", "a {full menu} b"],
    ["at the start of a line", "<u>first</u> b", "{first} b"],
    ["capitals", "a <U>caps</U> b", "a {caps} b"],
    ["inside bold", "a **<u>x</u>** b", "a {x} b"],
    ["in a heading", "# a <u>x</u>", "a {x}"],
    ["two in one line", "<u>a</u> and <u>b</u>", "{a} and {b}"],
    ["nested", "<u>a <u>b</u> c</u>", "{a {b} c}"],
    ["over two lines of a paragraph", "a <u>one\ntwo</u> b", "a {one\ntwo} b"],
    ["never closed", "a <u>x b", "a <u>x b"],
    ["never opened", "a x</u> b", "a x</u> b"],
    ["nothing inside", "a <u></u> b", "a <u></u> b"],
    ["nothing inside, beside a full one", "<u></u> <u>x</u>", "<u></u> {x}"],
    ["with an attribute", 'a <u class="k">x</u> b', 'a <u class="k">x</u> b'],
    ["another tag", "a <b>x</b> b", "a <b>x</b> b"],
  ])("%s", (_name, md, drawn) => {
    expect(inPreview(md)).toBe(drawn)
    // Two lines are two elements on the canvas.
    const split = drawn.replace("one\ntwo", "one}\n{two")
    expect(onCanvas(md)).toBe(split)
    // A cell is one line, and holds no heading.
    if (!/^#|\n/.test(md)) expect(inCell(md)).toBe(drawn)
  })

  test("code, an escaped tag and tags split by a mark stay text in both", () => {
    expect(inPreview("a `<u>x</u>` b")).toBe("a <u>x</u> b")
    expect(onCanvas("a `<u>x</u>` b")).toBe("a <u>x</u> b")
    expect(inPreview("a \\<u>x\\</u> b")).toBe("a <u>x</u> b")
    expect(onCanvas("a \\<u>x\\</u> b")).not.toContain("{")
    expect(inPreview("a <u>**x</u>** b")).toBe("a <u>x</u> b")
    expect(onCanvas("a <u>**x</u>** b")).toBe("a <u>x</u> b")
  })
})

test("tags typed into a wikilink stay in sight, as its target is what is written", () => {
  expect(onCanvas("see [[<u>Page</u>]] x")).toBe("see <u>Page</u> x")
  expect(onCanvas("see [<u>label</u>](https://x.y) x")).toBe("see {label} x")
})

test("a long paragraph is drawn only where it is visible", () => {
  const view = canvas("<u>word</u> ".repeat(3000), 0)
  const drawn = view.contentDOM.querySelectorAll(".cm-inplace-underline").length
  let decorated = 0
  for (const source of view.state.facet(EditorView.decorations)) {
    const set = typeof source === "function" ? source(view) : source
    set.between(0, view.state.doc.length, (_f, _t, d) => {
      if (d.spec.class === "cm-inplace-underline") decorated++
    })
  }
  const visible = view.visibleRanges.reduce((n, r) => n + r.to - r.from, 0)
  view.destroy()
  expect(drawn).toBeGreaterThan(0)
  expect(decorated).toBeLessThanOrEqual(visible / 12 + 2)
})

test("preview lets no other HTML through, inside an underline or around blocks", () => {
  const { container } = render(
    <Preview
      value={"<u><script>alert(1)</script><img src=x onerror=alert(1)></u>\n\n<u>\n\npara\n\n</u>"}
    />,
  )
  expect(container.querySelectorAll("u")).toHaveLength(1)
  expect(container.querySelector("script, img")).toBeNull()
  expect(container.querySelector("u")!.textContent).toContain("<script>")
})

test("preview keeps bold and a link inside an underline, and draws one in a table cell", () => {
  const { container } = render(
    <Preview value={"<u>**b** [l](https://x.y)</u>\n\n| a |\n| - |\n| <u>c</u> |"} />,
  )
  expect(container.querySelector("u strong")!.textContent).toBe("b")
  expect(container.querySelector("u a")!.getAttribute("href")).toBe("https://x.y")
  expect(container.querySelector("td u")!.textContent).toBe("c")
})

test("`decorations.emphasis: false` leaves the tags on the canvas", () => {
  expect(onCanvas("a <u>x</u> b", false)).toBe("a <u>x</u> b")
})

describe("editing at a hidden tag, as at a hidden **", () => {
  // `a <u>word</u> b`: the text is 5–9, the whole pair 2–13
  const DOC = "a <u>word</u> b"
  const after = (head: number, act: (view: EditorView) => void, doc = DOC) => {
    const view = canvas(doc, head)
    act(view)
    const text = view.state.doc.toString()
    view.destroy()
    return text
  }

  test("Backspace and Delete take the character beyond the tag", () => {
    expect(after(5, deleteAcrossMarkerBackward)).toBe("a<u>word</u> b")
    expect(after(13, deleteAcrossMarkerBackward)).toBe("a <u>wor</u> b")
    expect(after(9, deleteAcrossMarkerForward)).toBe("a <u>word</u>b")
  })

  test("deleting the last character takes the tags with it, and a bold around them", () => {
    expect(after(6, deleteAcrossMarkerBackward, "a <u>w</u> b")).toBe("a <u>w</u> b")
    expect(after(10, deleteAcrossMarkerBackward, "a <u>w</u> b")).toBe("a  b")
    expect(after(14, deleteAcrossMarkerBackward, "a **<u>w</u>** b")).toBe("a  b")
    expect(after(14, deleteAcrossMarkerBackward, "a <u>**w**</u> b")).toBe("a  b")
    expect(after(17, deleteAcrossMarkerBackward, "a <u><u>w</u></u> b")).toBe("a  b")
  })

  test("typing at either edge lands outside the tags, and outside a bold around them", () => {
    const type = (view: EditorView) => view.dispatch(view.state.replaceSelection("x"))
    expect(after(9, type)).toBe("a <u>word</u>x b")
    expect(after(5, type)).toBe("a x<u>word</u> b")
    expect(after(7, type)).toBe("a <u>woxrd</u> b")
    expect(after(8, type, "a **<u>w</u>** b")).toBe("a **<u>w</u>**x b")
    expect(after(7, type, "a <u>**w**</u> b")).toBe("a x<u>**w**</u> b")
  })

  test("an arrow key passes the tag in one press", () => {
    const view = canvas(DOC, 2)
    arrowAcrossMarkerRight(view)
    expect(view.state.selection.main.head).toBe(6)
    view.destroy()
  })

  test("a right-click inside takes the whole underlined phrase", () => {
    const { state } = canvas("a <u>two words</u> b", 0)
    expect(wrapAt(state, 7, false, true)).toMatchObject({ contentFrom: 5, contentTo: 14 })
  })
})

describe("where underline is offered", () => {
  const formatLabels = (offered: boolean) => {
    const state = EditorState.create({
      doc: "hello world",
      selection: EditorSelection.single(0, 5),
      extensions: [markdownLanguage, underlineKeyFacet.of(offered)],
    })
    const format = menuRows(new EditorView({ state })).find(
      (r): r is MenuSubmenu => r !== "separator" && (r as MenuSubmenu).label === "Format",
    )!
    return format.rows.map((r) => (r as MenuAction).label)
  }

  test("the Format menu has it between Italic and Strikethrough, only while it is offered", () => {
    expect(formatLabels(true).slice(0, 4)).toEqual(["Bold", "Italic", "Underline", "Strikethrough"])
    expect(formatLabels(false)).not.toContain("Underline")
  })

  const barButton = async (toolbar?: boolean | ToolbarConfig, inPlace: InPlaceConfig = {}) => {
    const ui = (t: typeof toolbar) => (
      <Stylo
        value="hello"
        onChange={() => {}}
        mode="in-place"
        toolbar={t}
        inPlace={{ selectionUI: "bar", ...inPlace }}
      />
    )
    const { container, rerender } = render(ui(toolbar))
    const find = () =>
      container.querySelector<HTMLElement>('.cm-inplace-selbar-btn[aria-label="Underline"]')
    await vi.waitFor(() => expect(container.querySelector(".cm-inplace-selbar")).not.toBeNull())
    const shown = () => find() !== null && find()!.style.display !== "none"
    return { shown, setToolbar: (t: typeof toolbar) => rerender(ui(t)) }
  }

  test("the selection bar has it by default, and follows `toolbar.items` live", async () => {
    const { shown, setToolbar } = await barButton()
    expect(shown()).toBe(true)
    setToolbar({ items: ["bold"] })
    expect(shown()).toBe(false)
    setToolbar(true)
    expect(shown()).toBe(true)
  })

  test("the bar mounts without it when the toolbar leaves it out", async () => {
    expect((await barButton(false)).shown()).toBe(false)
  })

  test("a host's own `selectionBarItems` decides for the bar", async () => {
    const own = { selectionBarItems: ["underline", "bold"] } satisfies InPlaceConfig
    expect((await barButton(false, own)).shown()).toBe(true)
    cleanup()
    expect((await barButton(true, { selectionBarItems: ["bold"] })).shown()).toBe(false)
  })
})
