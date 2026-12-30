import { createRef } from "react"
import { afterEach, describe, expect, test, vi } from "vitest"
import { cleanup, render } from "@testing-library/react"
import { EditorView, runScopeHandlers } from "@codemirror/view"
import { Stylo } from "../src/Stylo"
import type { StyloHandle, StyloProps } from "../src/types"

afterEach(() => {
  vi.useRealTimers()
  cleanup()
  document.querySelectorAll(".cm-inplace-menu, .cm-inplace-selbar").forEach((n) => n.remove())
})

async function mount(value: string, readOnly?: boolean) {
  const result = render(
    <Stylo value={value} onChange={() => {}} mode="in-place" readOnly={readOnly} />,
  )
  await vi.waitFor(() => {
    if (!result.container.querySelector(".cm-editor")) throw new Error("not mounted")
  })
  const view = EditorView.findFromDOM(result.container.querySelector(".cm-editor") as HTMLElement)
  if (!view) throw new Error("no EditorView")
  return { view, rerender: result.rerender }
}

function rightClick(view: EditorView): MouseEvent {
  const e = new MouseEvent("contextmenu", {
    bubbles: true,
    cancelable: true,
    clientX: 20,
    clientY: 20,
  })
  view.contentDOM.dispatchEvent(e)
  return e
}

test("readOnly keeps the right-click menu from opening and leaves the browser's own menu alone", async () => {
  const { view } = await mount("a plain paragraph", true)
  const e = rightClick(view)
  expect(e.defaultPrevented).toBe(false)
  expect(document.querySelector(".cm-inplace-menu-panel")).toBeNull()
})

test("readOnly keeps a long-press from opening the menu", async () => {
  const { view } = await mount("Heading here", true)
  vi.useFakeTimers()
  view.contentDOM.dispatchEvent(
    new PointerEvent("pointerdown", {
      bubbles: true,
      clientX: 20,
      clientY: 20,
      pointerType: "touch",
    }),
  )
  vi.advanceTimersByTime(500)
  expect(document.querySelector(".cm-inplace-menu-panel")).toBeNull()
})

test("flipping readOnly live (no remount) stops the menu from opening", async () => {
  const { view, rerender } = await mount("a plain paragraph", false)
  rightClick(view)
  expect(document.querySelector(".cm-inplace-menu-panel"), "opens while writable").not.toBeNull()
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))

  rerender(<Stylo value="a plain paragraph" onChange={() => {}} mode="in-place" readOnly={true} />)
  const e = rightClick(view)
  expect(e.defaultPrevented, "browser menu now allowed through").toBe(false)
  expect(document.querySelector(".cm-inplace-menu-panel"), "no longer opens").toBeNull()
})

describe("a read-only document is never written to", () => {
  async function open(props: Partial<StyloProps>) {
    const ref = createRef<StyloHandle>()
    const onChange = vi.fn()
    const all = { value: "", readOnly: true, ...props, onChange }
    const { container, rerender } = render(<Stylo ref={ref} {...all} />)
    await vi.waitFor(() => {
      if (!ref.current?.getView()) throw new Error("not mounted")
    })
    const set = (next: Partial<StyloProps>) => rerender(<Stylo ref={ref} {...all} {...next} />)
    return { container, onChange, set, handle: ref.current!, view: ref.current!.getView()! }
  }
  const clickOn = (el: Element | null) =>
    el!.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: 5, clientY: 5 }))
  const field = () => document.querySelector<HTMLInputElement>(".cm-inplace-menu-input")
  const rows = () =>
    [...document.querySelectorAll(".cm-inplace-menu-item")].map((row) => row.textContent)

  test("a task checkbox is disabled, and follows a live change of readOnly", async () => {
    const { container, onChange, set } = await open({ value: "tail\n\n- [ ] a" })
    const box = () => container.querySelector<HTMLInputElement>(".cm-inplace-checkbox")!
    expect(box().disabled).toBe(true)
    box().click()
    box().dispatchEvent(new Event("change"))
    expect(onChange).not.toHaveBeenCalled()

    set({ readOnly: false })
    expect(box().disabled).toBe(false)
    box().click()
    expect(onChange).toHaveBeenCalledExactlyOnceWith("tail\n\n- [x] a")
  })

  test.each(["source", "in-place"] as const)("insertAtCursor does nothing (%s)", async (mode) => {
    const { handle, onChange, view, set } = await open({ value: "text", mode })
    handle.insertAtCursor("NEW ")
    expect(view.state.doc.toString()).toBe("text")
    expect(onChange).not.toHaveBeenCalled()

    set({ readOnly: false })
    handle.insertAtCursor("NEW ")
    expect(onChange).toHaveBeenCalledExactlyOnceWith("NEW text")
  })

  test("a click on a link offers to open it, not to edit it", async () => {
    const onLinkClick = vi.fn()
    const { container } = await open({
      value: "see [docs](http://example.com) here",
      inPlace: { reveal: "never" },
      onLinkClick,
    })
    clickOn(container.querySelector(".cm-inplace-link"))
    expect(field()).toBeNull()
    expect(rows()).toEqual(["Open link"])
    document.querySelector<HTMLElement>(".cm-inplace-menu-item")!.click()
    expect(onLinkClick).toHaveBeenCalledExactlyOnceWith("http://example.com")
  })

  test("a link has no menu while the host cannot open links", async () => {
    const { container, set } = await open({
      value: "see [docs](http://example.com) here",
      inPlace: { reveal: "never" },
    })
    clickOn(container.querySelector(".cm-inplace-link"))
    expect(rows()).toEqual([])

    set({ onLinkClick: () => {} }) // read on each click, so a handler added later counts
    clickOn(container.querySelector(".cm-inplace-link"))
    expect(rows()).toEqual(["Open link"])
  })

  test("a click on a formula opens no field", async () => {
    const { container } = await open({ value: "tail\n\na $x$ b", inPlace: { reveal: "never" } })
    clickOn(container.querySelector(".cm-inplace-math"))
    expect(field()).toBeNull()
  })

  test.each([
    ["a [docs](http://example.com) b", ".cm-inplace-link"],
    ["a $x$ b", ".cm-inplace-math"],
  ])("a field left open closes when readOnly turns on (%s)", async (line, target) => {
    const { container, set } = await open({
      value: `tail\n\n${line}`,
      readOnly: false,
      inPlace: { reveal: "never" },
    })
    clickOn(container.querySelector(target))
    expect(field()).not.toBeNull()
    set({ readOnly: true })
    await vi.waitFor(() => expect(field()).toBeNull())
  })

  test("the right-click menu closes when readOnly turns on", async () => {
    const { view, set } = await open({ value: "some words", readOnly: false })
    rightClick(view)
    expect(rows()).toContain("Format")
    set({ readOnly: true })
    await vi.waitFor(() => expect(rows()).toEqual([]))
  })

  test("the selection bar's link field closes when readOnly turns on", async () => {
    const { container, set } = await open({
      value: "some words",
      readOnly: false,
      inPlace: { selectionUI: "bar" },
    })
    clickOn(container.querySelector('.cm-inplace-selbar-btn[aria-label="Link"]'))
    expect(field()).not.toBeNull()
    set({ readOnly: true })
    await vi.waitFor(() => expect(field()).toBeNull())
  })

  // A host can make a read-only surface focusable (a `tabindex`), and then keys reach it.
  const DOC = "# Head\n\n- item\n\n| a | b |\n| - | - |\n| c | d |\n\n---\n\ntail **bold** word"
  const KEYS: [string, number, KeyboardEventInit?][] = [
    ["b", 66, { ctrlKey: true }],
    ["u", 85, { ctrlKey: true }],
    ["k", 75, { ctrlKey: true }],
    ["k", 75, { ctrlKey: true, shiftKey: true }],
    ["1", 49, { ctrlKey: true, altKey: true }],
    ["Backspace", 8],
    ["Delete", 46],
    ["Enter", 13],
    ["Tab", 9],
  ]
  const SURFACES = [
    { mode: "source" },
    { mode: "in-place" },
    { mode: "in-place", inPlace: { reveal: "never" } },
  ] as const

  test.each(SURFACES)("no key edits it: %j", async (surface) => {
    // The underline button is on the bar, so that `Mod-u` is live and this proves it held back.
    const toolbar = { items: ["underline" as const] }
    const { onChange, view } = await open({ value: DOC, toolbar, ...surface })
    for (const [key, keyCode, init] of KEYS)
      for (let anchor = 0; anchor <= DOC.length; anchor++) {
        view.dispatch({ selection: { anchor } })
        const event = new KeyboardEvent("keydown", { key, keyCode, ...init })
        runScopeHandlers(view, event, "editor")
        expect(view.state.doc.toString(), `${key} at ${anchor}`).toBe(DOC)
      }
    expect(onChange).not.toHaveBeenCalled()
  })

  test("find, and saving, still work from the keyboard", async () => {
    const onSave = vi.fn()
    const { container, view } = await open({ value: "text", mode: "source", onSave })
    const press = (key: string, keyCode: number) =>
      runScopeHandlers(
        view,
        new KeyboardEvent("keydown", { key, keyCode, ctrlKey: true }),
        "editor",
      )
    press("s", 83)
    expect(onSave).toHaveBeenCalledWith("text")
    press("f", 70)
    expect(container.querySelector(".cm-panel")).not.toBeNull()
    press("f", 70) // the same key closes it again
    await vi.waitFor(() => expect(container.querySelector(".cm-panel")).toBeNull())
  })

  test("a new value from the host, and the host's own dispatch, still arrive", async () => {
    const { set, view } = await open({ value: "one" })
    set({ value: "two" })
    expect(view.state.doc.toString()).toBe("two")
    view.dispatch({ changes: { from: 0, insert: "remote " } })
    expect(view.state.doc.toString()).toBe("remote two")
  })
})
