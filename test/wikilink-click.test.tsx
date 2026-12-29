import { afterEach, expect, test, vi } from "vitest"
import { cleanup, fireEvent, render } from "@testing-library/react"
import { Stylo } from "../src/Stylo"
import type { EmbedSource } from "../src/types"

afterEach(cleanup)

// What a real browser decides (which element is left under the pointer) is in `test/browser/wikilink-click.spec.ts`.

async function mount(value: string, embedSource?: EmbedSource) {
  const targets: string[] = []
  const { container, unmount } = render(
    <Stylo
      value={value}
      onChange={() => {}}
      mode="in-place"
      embedSource={embedSource}
      onWikiLinkClick={(target) => targets.push(target)}
    />,
  )
  const link = await vi.waitFor(() => {
    const el = container.querySelector("[data-stylo-wikilink]")
    if (!el) throw new Error("no wikilink")
    return el
  })
  return { targets, link, unmount }
}

const at = { button: 0, detail: 1, clientX: 10, clientY: 10 }

test("a press and a release fire once, though the browser's click follows", async () => {
  const { targets, link } = await mount("tail\n\ngo [[Page]] now")
  fireEvent.mouseDown(link, at)
  fireEvent.mouseUp(document.body, at)
  fireEvent.click(link, at)
  expect(targets).toEqual(["Page"])
})

test("a click with no press, as assistive technology sends, fires", async () => {
  const { targets, link } = await mount("tail\n\ngo [[Page]] now")
  ;(link as HTMLElement).click()
  expect(targets).toEqual(["Page"])
})

test("a press that opens the context menu does not fire on release (Ctrl-click on a Mac)", async () => {
  const { targets, link } = await mount("tail\n\ngo [[Page]] now")
  fireEvent.mouseDown(link, { ...at, ctrlKey: true })
  fireEvent.contextMenu(link, { ...at, ctrlKey: true })
  fireEvent.mouseUp(link, { ...at, ctrlKey: true })
  expect(targets).toEqual([])
})

test("spaces inside the brackets are not part of the target, in a table cell too", async () => {
  const inCell = await mount("tail\n\n| H |\n| - |\n| [[ Page ]] |\n\ntail")
  ;(inCell.link as HTMLElement).click()
  const onLine = await mount("tail\n\ngo [[ Page ]] now")
  ;(onLine.link as HTMLElement).click()
  expect([inCell.targets, onLine.targets]).toEqual([["Page"], ["Page"]])
})

test("a middle click does not fire", async () => {
  const { targets, link } = await mount("tail\n\ngo [[Page]] now")
  fireEvent.mouseDown(link, { ...at, button: 1 })
  fireEvent.mouseUp(link, { ...at, button: 1 })
  expect(targets).toEqual([])
})

test("a release after the editor is gone fires nothing", async () => {
  const { targets, link, unmount } = await mount("tail\n\ngo [[Page]] now")
  fireEvent.mouseDown(link, at)
  unmount()
  fireEvent.mouseUp(document.body, at)
  expect(targets).toEqual([])
})

test("a link in another editor inside an embed is not this editor's", async () => {
  const { targets, link } = await mount("tail\n\n![[Note]]\n\ntail", () => (
    <div className="cm-content">
      <span data-stylo-wikilink="Inner">Inner</span>
    </div>
  ))
  expect(link.getAttribute("data-stylo-wikilink")).toBe("Inner")
  fireEvent.mouseDown(link, at)
  fireEvent.mouseUp(link, at)
  ;(link as HTMLElement).click()
  expect(targets).toEqual([])
})
