import { expect, test, type Page } from "@playwright/test"
import { line, openFixture } from "./_fixture"

/**
 * Real presses, not dispatched `click` events: a press moves the caret, which
 * redraws the line or the table cell, so the browser may send no `click` at all.
 */
const open = (page: Page, params: Record<string, string> = {}) =>
  openFixture(page, { doc: "wikilinks", ...params })

const link = (page: Page, target: string) => page.locator(`[data-stylo-wikilink="${target}"]`)

const targets = async (page: Page) => {
  await page.waitForTimeout(100) // long enough for a late or a second call to show
  return page.evaluate(() => (window as unknown as { __wikiClicks?: string[] }).__wikiClicks ?? [])
}

for (const params of [{}, { reveal: "never" }, { readOnly: "1" }] as Record<string, string>[]) {
  test(`the first click fires onWikiLinkClick once (${JSON.stringify(params)})`, async ({
    page,
  }) => {
    await open(page, params)
    await line(page, 2).click() // the caret starts on another line, so the link is collapsed
    await expect(line(page, 0)).toHaveText("See Alpha and the second note here.")
    await link(page, "Alpha").click()
    expect(await targets(page)).toEqual(["Alpha"])
  })
}

test("the click still puts the caret on the line and shows its source", async ({ page }) => {
  await open(page)
  await line(page, 2).click()
  await link(page, "Alpha").click()
  await expect(line(page, 0)).toContainText("[[Alpha]]")
})

test("a link whose text moves away under the pointer still fires", async ({ page }) => {
  await open(page)
  await line(page, 2).click()
  // `[[Beta|` appears in front of the label on the press, so the release is not on the label.
  await link(page, "Beta").click({ position: { x: 3, y: 8 } })
  expect(await targets(page)).toEqual(["Beta"])
})

test("a second click, on the revealed line, fires once more", async ({ page }) => {
  await open(page)
  await line(page, 2).click()
  await link(page, "Alpha").click()
  await page.waitForTimeout(600) // past the double-click interval
  await link(page, "Alpha").click()
  expect(await targets(page)).toEqual(["Alpha", "Alpha"])
})

for (const table of ["source", "cells"]) {
  test(`a link in a table cell fires on the first click (table: ${table})`, async ({ page }) => {
    await open(page, { table })
    await line(page, 2).click()
    await link(page, "Gamma").click()
    expect(await targets(page)).toEqual(["Gamma"])
  })
}

test("a double click fires once", async ({ page }) => {
  await open(page, { reveal: "never" })
  await line(page, 2).click()
  await link(page, "Alpha").dblclick()
  expect(await targets(page)).toEqual(["Alpha"])
})

test("a drag that starts on a link selects text and fires nothing", async ({ page }) => {
  await open(page, { reveal: "never" })
  await line(page, 2).click()
  const box = (await link(page, "Alpha").boundingBox())!
  await page.mouse.move(box.x + 4, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width + 60, box.y + box.height / 2, { steps: 5 })
  await page.mouse.up()
  expect(await page.evaluate(() => String(getSelection()))).not.toBe("")
  expect(await targets(page)).toEqual([])
})

test("Shift-click extends the selection and fires nothing", async ({ page }) => {
  await open(page, { reveal: "never" })
  await line(page, 2).click()
  await link(page, "Alpha").click({ modifiers: ["Shift"] })
  expect(await page.evaluate(() => String(getSelection()))).not.toBe("")
  expect(await targets(page)).toEqual([])
})

test("a right-click opens the menu and fires nothing", async ({ page }) => {
  await open(page)
  await line(page, 2).click()
  await link(page, "Alpha").click({ button: "right" })
  await expect(page.locator(".cm-inplace-menu-panel").first()).toBeVisible()
  expect(await targets(page)).toEqual([])
})
