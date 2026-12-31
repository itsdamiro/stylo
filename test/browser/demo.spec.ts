import { expect, test, type Page } from "@playwright/test"
import { DEMO_URL } from "../../playwright.config"

/** The built demo page (ADR-019), not the fixture: it has to work from its GitHub Pages path. */
const open = async (page: Page) => {
  await page.goto(DEMO_URL)
  await expect(page.locator(".cm-content .cm-line").first()).toBeVisible()
}

const mode = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click()

test("opens every mode with no error, missing file or request to another site", async ({
  page,
}) => {
  const problems: string[] = []
  page.on("console", (msg) => msg.type() === "error" && problems.push(msg.text()))
  page.on("pageerror", (error) => problems.push(String(error)))
  page.on("response", (res) => res.status() >= 400 && problems.push(`${res.status()} ${res.url()}`))
  page.on("request", (req) => {
    if (!/^(data|blob):/.test(req.url()) && !req.url().startsWith(DEMO_URL))
      problems.push(req.url())
  })

  await open(page)
  await expect(page.locator(".cm-content .katex").first()).toBeVisible()
  for (const [name, id] of [
    ["Source", "source"],
    ["Split", "split"],
    ["Preview", "preview"],
    ["In place", "in-place"],
  ] as const) {
    await mode(page, name)
    await expect(page.locator(`[data-stylo-mode="${id}"]`)).toContainText(
      "A Markdown file you can edit",
    )
  }
  await mode(page, "Preview") // the canvas draws only the lines on screen, so look for the picture here
  const picture = page.getByRole("img", { name: /^The same Markdown/ })
  await expect(picture).toHaveJSProperty("naturalWidth", 560)
  await page.waitForLoadState("networkidle")
  expect(problems).toEqual([])
})

test("typing changes the document, and the other modes show it", async ({ page }) => {
  await open(page)
  await page.locator(".cm-line").first().click()
  await page.keyboard.press("End")
  await page.keyboard.type(" right now")
  await mode(page, "Preview")
  await expect(page.locator(".stylo h1")).toHaveText("A Markdown file you can edit right now")
})

test("a wikilink in preview jumps to its heading", async ({ page }) => {
  await open(page)
  await mode(page, "Preview")
  const heading = page.getByRole("heading", { name: "Math", exact: true })
  const link = page.locator(".stylo").getByRole("link", { name: "Math", exact: true })
  await link.scrollIntoViewIfNeeded()
  await expect(heading).not.toBeInViewport()
  await link.click()
  await expect(heading).toBeInViewport()
})

test("a wikilink on the canvas jumps to its heading on the first click", async ({ page }) => {
  await open(page)
  const link = page.locator('[data-stylo-wikilink="Code"]')
  await page.locator(".cm-scroller").hover()
  await expect(async () => {
    await page.mouse.wheel(0, 200) // the canvas draws only the lines near the screen
    await expect(link).toBeInViewport({ timeout: 100 })
  }).toPass()
  await link.click()
  await expect(page.locator(".cm-content .cm-line", { hasText: /^## Code$/ })).toBeInViewport()
})

test("a footnote link stays on the page, with the visitor's text", async ({ page, context }) => {
  await open(page)
  await mode(page, "Source")
  await page.locator(".cm-content").click()
  await page.keyboard.press("ControlOrMeta+a")
  await page.keyboard.insertText("My text[^1]\n\n[^1]: The note.")
  await mode(page, "Preview")
  await page.locator(".stylo sup a").click()
  await expect(page).toHaveURL(/#user-content-fn-1$/)
  await expect(page.locator(".stylo")).toContainText("My text")
  expect(context.pages()).toHaveLength(1)
})

/** Records what the page asks to open, so no test leaves for another site. */
const recordOpened = (page: Page) =>
  page.addInitScript(() => {
    const opened: string[][] = []
    Object.assign(window, { opened })
    window.open = (...args) => {
      opened.push(args.map(String))
      return null
    }
  })
const opened = (page: Page) =>
  page.evaluate(() => (window as unknown as { opened: string[][] }).opened)
const PROJECT = ["https://github.com/itsdamiro/stylo", "_blank", "noopener"]

for (const name of ["Preview", "Split"]) {
  test(`the tour's ordinary link opens through the app in ${name}`, async ({ page, context }) => {
    await recordOpened(page)
    await open(page)
    await mode(page, name)
    await page.getByRole("link", { name: "Stylo on GitHub" }).click()
    expect(await opened(page)).toEqual([PROJECT])
    expect(context.pages()).toHaveLength(1)
  })
}

test("a click on the tour's ordinary link in place shows its Markdown", async ({ page }) => {
  await recordOpened(page)
  await page.setViewportSize({ width: 1280, height: 2400 }) // tall, so the canvas draws the link
  await open(page)
  const line = page.locator(".cm-line", { hasText: "An ordinary link" })
  await expect(line).not.toContainText(PROJECT[0]!)
  await line.getByText("Stylo on GitHub").click()
  await expect(line).toContainText(`[Stylo on GitHub](${PROJECT[0]})`)
  expect(await opened(page)).toEqual([])
})

test("Cmd / Ctrl+U underlines a word, and no tag shows once the caret has left", async ({
  page,
}) => {
  await open(page)
  const title = page.locator(".cm-line").first()
  await title.getByText("A Markdown file").dblclick({ position: { x: 60, y: 10 } })
  await page.keyboard.press("ControlOrMeta+u")
  await expect(title.locator(".cm-inplace-underline")).toHaveText("Markdown")
  await page.keyboard.press("ArrowDown") // drops the selection
  await page.keyboard.press("ArrowDown")
  await expect(title).toHaveText("A Markdown file you can edit")
  await mode(page, "Preview")
  await expect(page.locator(".stylo h1 u")).toHaveText("Markdown")
  await expect(page.locator(".stylo p u")).toHaveText("underlined")
})

test("`[[` and a letter suggest the tour's headings", async ({ page }) => {
  await open(page)
  await page.locator(".cm-line").first().click()
  await page.keyboard.press("End")
  await page.keyboard.type(" [[t")
  await expect(page.locator(".cm-tooltip-autocomplete li", { hasText: "Tasks" })).toBeVisible()
})

test("a task ticked in preview is written to the Markdown", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 2400 }) // tall, so Source draws every line
  await open(page)
  await mode(page, "Preview")
  await page
    .getByRole("listitem")
    .filter({ hasText: "Tick this box" })
    .getByRole("checkbox")
    .click()
  await mode(page, "Source")
  await expect(page.locator(".cm-line", { hasText: "Tick this box" })).toHaveText(
    "- [x] Tick this box",
  )
})

test("the copy button copies the install command", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await open(page)
  await mode(page, "Copy")
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "npm install @damiro/stylo",
  )
})

test("fits a phone: no sideways scroll, and the toolbar keeps to one row", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await open(page)
  for (const name of ["Source", "Preview", "Split", "In place"]) {
    await mode(page, name)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  }
  const bar = await page.getByRole("toolbar", { name: "Formatting" }).boundingBox()
  expect(bar?.height).toBeLessThan(60)
})
