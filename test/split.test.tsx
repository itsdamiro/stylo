import { afterEach, expect, test, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { Stylo } from "../src/Stylo"

afterEach(cleanup)

test("split mode renders both the source surface and the preview, with no warning", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
  const { container } = render(
    <Stylo value={"# heading\n\nbody text"} onChange={() => {}} mode="split" />,
  )

  expect(container.querySelector(".cm-editor")).not.toBeNull()
  expect(container.querySelector('[data-stylo-mode="split"]')).not.toBeNull()

  // Preview is lazy — wait for the chunk to resolve and render.
  expect(await screen.findByRole("heading", { name: "heading" })).toBeInTheDocument()
  expect(warn).not.toHaveBeenCalled()

  warn.mockRestore()
})

test("split hands a link clicked in its preview pane to onLinkClick", async () => {
  const onLinkClick = vi.fn()
  render(
    <Stylo
      value="[ext](https://example.com/a)"
      onChange={() => {}}
      mode="split"
      onLinkClick={onLinkClick}
    />,
  )
  fireEvent.click(await screen.findByRole("link", { name: "ext" }))
  expect(onLinkClick).toHaveBeenCalledExactlyOnceWith("https://example.com/a")
})

test('split forwards frontmatter="code" to its preview pane', async () => {
  const { container } = render(
    <Stylo
      value={"---\ntitle: Shown\n---\n\n# body"}
      onChange={() => {}}
      mode="split"
      frontmatter="code"
    />,
  )

  // The source pane also shows the raw block; assert the preview pane's styled
  // <div class="stylo-frontmatter"> appears, which it only does when the prop
  // reaches LazyPreview.
  await screen.findByRole("heading", { name: "body" })
  const block = container.querySelector(".stylo-frontmatter")
  expect(block?.textContent).toBe("title: Shown")
})
