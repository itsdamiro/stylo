import { expect, test, type Page } from "@playwright/test"
import { openFixture } from "./_fixture"

/** Real clicks on a link in `preview`, with `onLinkClick` set: what the host gets, what the browser keeps. */
const docs = (page: Page) => page.getByRole("link", { name: "the docs" })
const reported = (page: Page) =>
  page.evaluate(() => (window as unknown as { __linkClicks?: string[] }).__linkClicks ?? [])

for (const mode of ["preview", "split"])
  test(`a click goes to the host and the page stays, in ${mode}`, async ({ page, context }) => {
    await openFixture(page, { mode, doc: "links" })
    const url = page.url()
    await docs(page).click()
    expect(await reported(page)).toEqual(["/fixture.html?doc=basic"])
    expect(page.url()).toBe(url)
    expect(context.pages()).toHaveLength(1)
  })

test("Enter on a focused link goes to the host too", async ({ page }) => {
  await openFixture(page, { mode: "preview", doc: "links" })
  await docs(page).focus()
  await page.keyboard.press("Enter")
  expect(await reported(page)).toEqual(["/fixture.html?doc=basic"])
})

const NEW_TAB = [
  { name: "Cmd or Ctrl", options: { modifiers: ["ControlOrMeta" as const] } },
  { name: "the middle button", options: { button: "middle" as const } },
]
for (const { name, options } of NEW_TAB)
  test(`a click with ${name} opens a new tab, as on any page`, async ({ page, context }) => {
    await openFixture(page, { mode: "preview", doc: "links" })
    const tab = context.waitForEvent("page")
    await docs(page).click(options)
    await expect(await tab).toHaveURL(/\/fixture\.html\?doc=basic$/)
    expect(await reported(page)).toEqual([])
  })

test("a footnote link moves within the page", async ({ page }) => {
  await openFixture(page, { mode: "preview", doc: "links" })
  await page.locator("[data-footnote-ref]").click()
  await expect(page).toHaveURL(/#user-content-fn-1$/)
  expect(await reported(page)).toEqual([])
})
