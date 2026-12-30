import { afterEach, describe, expect, test, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { Preview } from "../src/render/Preview"
import { Stylo } from "../src/Stylo"

afterEach(cleanup)

const link = () => screen.getByRole("link", { name: "ext" })
/** Clicks the link; `true` when the browser is left to follow it. */
const click = (el: Element, init?: MouseEventInit) => {
  // jsdom cannot navigate, so stop it after React has had the click.
  let followed = true
  const last = (e: Event) => {
    followed = !e.defaultPrevented
    e.preventDefault()
  }
  window.addEventListener("click", last, { once: true })
  fireEvent.click(el, init)
  return followed
}

describe("onLinkClick in preview", () => {
  test("takes a plain click, and the browser does not follow the link", () => {
    const onLinkClick = vi.fn()
    render(<Preview value="[ext](https://example.com/a?b=1)" onLinkClick={onLinkClick} />)
    expect(click(link())).toBe(false)
    expect(onLinkClick).toHaveBeenCalledExactlyOnceWith("https://example.com/a?b=1")
  })

  test("without it the browser follows the link", () => {
    render(<Preview value="[ext](https://example.com/a)" />)
    expect(click(link())).toBe(true)
  })

  test("reaches the preview through <Stylo>", async () => {
    const onLinkClick = vi.fn()
    render(
      <Stylo
        value="[ext](notes/plan.md)"
        onChange={() => {}}
        mode="preview"
        onLinkClick={onLinkClick}
      />,
    )
    click(await screen.findByRole("link", { name: "ext" }))
    expect(onLinkClick).toHaveBeenCalledExactlyOnceWith("notes/plan.md")
  })

  test.each(["metaKey", "ctrlKey", "shiftKey", "altKey"])(
    "a click with %s stays with the browser",
    (key) => {
      const onLinkClick = vi.fn()
      render(<Preview value="[ext](https://example.com)" onLinkClick={onLinkClick} />)
      expect(click(link(), { [key]: true })).toBe(true)
      expect(onLinkClick).not.toHaveBeenCalled()
    },
  )

  test("a footnote's links stay with the browser; another #link goes to the host", () => {
    const onLinkClick = vi.fn()
    const { container } = render(
      <Preview value={"[ext](#setup) text[^1]\n\n[^1]: Note."} onLinkClick={onLinkClick} />,
    )
    expect(click(container.querySelector("[data-footnote-ref]")!)).toBe(true)
    expect(click(container.querySelector("[data-footnote-backref]")!)).toBe(true)
    expect(onLinkClick).not.toHaveBeenCalled()
    expect(click(link())).toBe(false)
    expect(onLinkClick).toHaveBeenCalledExactlyOnceWith("#setup")
  })

  test.each(["[ext]()", "[ext](javascript:alert(1))"])(
    "a link with no address left does nothing: %s",
    (value) => {
      const onLinkClick = vi.fn()
      const { container } = render(<Preview value={value} onLinkClick={onLinkClick} />)
      expect(click(container.querySelector("a")!)).toBe(false)
      expect(onLinkClick).not.toHaveBeenCalled()
    },
  )

  test("a click that host content inside the link has handled is not reported", async () => {
    const onLinkClick = vi.fn()
    render(
      <Preview
        value="[see ![[pic]]](https://example.com)"
        onLinkClick={onLinkClick}
        embedSource={() => <button onClick={(e) => e.preventDefault()}>zoom</button>}
      />,
    )
    click(await screen.findByRole("button", { name: "zoom" }))
    expect(onLinkClick).not.toHaveBeenCalled()
  })

  test("a wikilink still goes to onWikiLinkClick alone", () => {
    const onLinkClick = vi.fn()
    const onWikiLinkClick = vi.fn()
    render(<Preview value="[[Note]]" onLinkClick={onLinkClick} onWikiLinkClick={onWikiLinkClick} />)
    click(screen.getByRole("link", { name: "Note" }))
    expect(onWikiLinkClick).toHaveBeenCalledExactlyOnceWith("Note")
    expect(onLinkClick).not.toHaveBeenCalled()
  })

  test("a new handler on a re-render is used, and the preview is not rebuilt", () => {
    const first = vi.fn()
    const second = vi.fn()
    const value = "[ext](https://example.com)"
    const { rerender } = render(<Preview value={value} onLinkClick={first} />)
    const before = link()
    rerender(<Preview value={value} onLinkClick={second} />)
    expect(link()).toBe(before)
    click(link())
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledOnce()
  })
})
