import { afterEach, expect, test, vi } from "vitest"
import { cleanup, render } from "@testing-library/react"
import { EditorView, type WidgetType } from "@codemirror/view"
import { Stylo } from "../src/Stylo"
import { renderInline } from "../src/inplace/inline-md"
import { inPlacePlugin } from "../src/inplace/plugin"
import { Preview } from "../src/render/Preview"

// GHSA-238p-pmpm-9mq7: KaTeX 0.16 reads `trust` through the prototype chain, so
// a polluted `Object.prototype` turns `\href` into a live link unless the call
// passes `trust` itself.
const LINK = "$\\href{https://example.com}{x}$"

const proto = Object.prototype as { trust?: unknown }

function polluteTrust() {
  proto.trust = true
}

afterEach(() => {
  delete proto.trust
  cleanup()
})

/** The math was rendered, and `\href` did not become a link. */
function expectMathWithoutLink(root: ParentNode) {
  expect(root.querySelector(".katex")).not.toBeNull()
  expect(root.querySelector("a")).toBeNull()
}

test("preview: a polluted Object.prototype.trust does not let \\href render a link", () => {
  polluteTrust()
  const { container } = render(<Preview value={LINK} />)
  expectMathWithoutLink(container)
})

test("canvas math: a polluted Object.prototype.trust does not let \\href render a link", async () => {
  const { container } = render(
    <Stylo value={`${LINK}\n\ntail`} onChange={() => {}} mode="in-place" />,
  )
  // The in-place surface is a lazy chunk — wait for the editor to attach.
  await vi.waitFor(() => expect(container.querySelector(".cm-editor")).not.toBeNull())
  const view = EditorView.findFromDOM(container.querySelector<HTMLElement>(".cm-editor")!)!
  view.dispatch({ selection: { anchor: view.state.doc.length } })

  const widgets: WidgetType[] = []
  view.plugin(inPlacePlugin)!.decorations.between(0, view.state.doc.length, (_f, _t, deco) => {
    if (deco.spec.widget) widgets.push(deco.spec.widget as WidgetType)
  })
  expect(widgets).toHaveLength(1)

  polluteTrust()
  const host = document.createElement("div")
  host.append(widgets[0]!.toDOM(view))
  expectMathWithoutLink(host)
})

test("table cell math: a polluted Object.prototype.trust does not let \\href render a link", () => {
  polluteTrust()
  expectMathWithoutLink(renderInline(LINK))
})
