import { expect, test, type Locator } from "@playwright/test"
import { line, openFixture } from "./_fixture"

const decoration = (el: Locator) => el.evaluate((n) => getComputedStyle(n).textDecorationLine)

test("the canvas underlines the text and shows the tags only while the caret is on the line", async ({
  page,
}) => {
  await openFixture(page, { doc: "underline" })
  await line(page, 2).click()
  await expect(line(page, 0)).toHaveText("Some marked words here.")
  const underlined = line(page, 0).locator(".cm-inplace-underline")
  await expect(underlined).toHaveText("marked words")
  expect(await decoration(underlined)).toBe("underline")

  await underlined.click()
  await expect(line(page, 0)).toHaveText("Some <u>marked words</u> here.")
  await line(page, 2).click()
  await expect(line(page, 0)).toHaveText("Some marked words here.")
})

for (const mode of ["preview", "split"]) {
  test(`${mode} underlines it, in text and in a table cell`, async ({ page }) => {
    await openFixture(page, { doc: "underline", mode })
    const words = page.locator("p u")
    await expect(words).toHaveText("marked words")
    expect(await decoration(words)).toBe("underline")
    await expect(page.locator("td u")).toHaveText("cell")
  })
}

test("Mod-u underlines a word and takes it off again, and the button shows it", async ({
  page,
}) => {
  await openFixture(page, { doc: "underline", reveal: "never" })
  const plain = line(page, 2)
  const button = page.locator('button[data-command="underline"]')
  await plain.dblclick({ position: { x: 10, y: 10 } })
  await page.keyboard.press("ControlOrMeta+u")
  await expect(plain.locator(".cm-inplace-underline")).toHaveText("Plain")
  await expect(plain).toHaveText("Plain words.")
  await expect(button).toHaveAttribute("aria-pressed", "true")
  await page.keyboard.press("ControlOrMeta+u")
  await expect(plain.locator(".cm-inplace-underline")).toHaveCount(0)
  await expect(plain).toHaveText("Plain words.")
})

test("typing after an underlined phrase is not underlined, and Backspace keeps the tags", async ({
  page,
}) => {
  await openFixture(page, { doc: "underline", reveal: "never" })
  const first = line(page, 0)
  const underlined = first.locator(".cm-inplace-underline")
  await first.click({ position: { x: 5, y: 10 } })
  await page.keyboard.press("Home")
  for (let i = 0; i < "Some marked words".length; i++) await page.keyboard.press("ArrowRight")
  await page.keyboard.type("!")
  await expect(first).toHaveText("Some marked words! here.")
  await expect(underlined).toHaveText("marked words")
  await page.keyboard.press("Backspace")
  await page.keyboard.press("Backspace")
  await expect(first).toHaveText("Some marked word here.")
  await expect(underlined).toHaveText("marked word")
})

test("the selection bar and the Format menu both underline", async ({ page }) => {
  await openFixture(page, { doc: "underline", selectionUI: "bar", reveal: "never" })
  const plain = line(page, 2)
  await plain.dblclick({ position: { x: 10, y: 10 } })
  await page.locator('.cm-inplace-selbar-btn[aria-label="Underline"]').click()
  await expect(plain.locator(".cm-inplace-underline")).toHaveText("Plain")

  await openFixture(page, { doc: "underline", reveal: "never" })
  await plain.dblclick({ position: { x: 10, y: 10 } })
  await plain.click({ button: "right", position: { x: 10, y: 10 } })
  await page.getByText("Format", { exact: true }).click()
  await page.getByText("Underline", { exact: true }).click()
  await expect(plain.locator(".cm-inplace-underline")).toHaveText("Plain")
})

test("a table cell draws it, and Mod-u in a cell shows once the cell is left", async ({ page }) => {
  await openFixture(page, { doc: "underline", table: "cells" })
  const cell = page.locator("td.cm-inplace-tcell")
  await expect(cell).toHaveText("a cell b")
  expect(await decoration(cell.locator("u"))).toBe("underline")
  await page.locator("th.cm-inplace-tcell").dblclick()
  await page.keyboard.press("ControlOrMeta+u")
  await line(page, 0).click()
  await expect(page.locator("th.cm-inplace-tcell u")).toHaveText("Note")
})
