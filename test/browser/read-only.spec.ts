import { expect, test, type Page } from "@playwright/test"
import { line, openFixture } from "./_fixture"

/** A reader's real clicks and keys in a read-only document, which must never change it. */
const open = async (page: Page, params: Record<string, string> = {}) => {
  await openFixture(page, { doc: "tasks", readOnly: "1", ...params })
  await expect(page.locator(".cm-inplace-checkbox")).toBeVisible()
}

/** The last `onChange` value: `undefined` while nothing was written. */
const written = async (page: Page) => {
  await page.waitForTimeout(100)
  return page.evaluate(() => (window as unknown as { __value?: string }).__value)
}

test("a click on a task checkbox does not tick it", async ({ page }) => {
  await open(page)
  const box = page.locator(".cm-inplace-checkbox")
  await box.click({ force: true }) // Playwright would wait for a disabled box to be enabled
  await expect(box).not.toBeChecked()
  expect(await written(page)).toBeUndefined()
})

test("a URL pasted over selected text does not make a link", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await open(page)
  await page.evaluate(() => navigator.clipboard.writeText("https://example.com/pasted"))
  await line(page, 6).dblclick({ position: { x: 12, y: 8 } })
  expect(await page.evaluate(() => String(getSelection()).trim())).toBe("Plain")
  await page.keyboard.press("ControlOrMeta+v")
  expect(await written(page)).toBeUndefined()
})

test("a click on a link offers only to open it, and one on a formula offers nothing", async ({
  page,
}) => {
  await open(page, { reveal: "never" })
  await page.locator(".cm-inplace-math .katex-html .mord").first().click()
  await expect(page.locator(".cm-inplace-menu-panel")).toHaveCount(0)
  await page.locator(".cm-inplace-link").click()
  await expect(page.locator(".cm-inplace-menu-item")).toHaveText(["Open link"])
  await expect(page.locator(".cm-inplace-menu-input")).toHaveCount(0)
  await page.locator(".cm-inplace-menu-item").click()
  const opened = () => (window as unknown as { __linkClicks?: string[] }).__linkClicks
  expect(await page.evaluate(opened)).toEqual(["https://example.com/docs"])
})
