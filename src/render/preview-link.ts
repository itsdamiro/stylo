import type { MouseEvent } from "react"

/**
 * A click on a normal link in `preview` (ADR-020). With the host's `onLinkClick`
 * the link is the host's to open; without it the browser follows it as usual.
 *
 * The browser also keeps a click with a modifier key (a new tab, a new window, a
 * download), a footnote's links, whose both ends are on this page, and a click
 * that something inside the link, such as a host's embed, has already handled.
 */
export function previewLinkClick(
  event: MouseEvent<HTMLAnchorElement>,
  onLinkClick: ((href: string) => void) | undefined,
): void {
  if (!onLinkClick || event.defaultPrevented) return
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const link = event.currentTarget
  if (link.matches("[data-footnote-ref], [data-footnote-backref]")) return
  event.preventDefault()
  // Empty when the source has no address, or one with a scheme the renderer blanks
  // (`javascript:`, `tel:`). There is nothing to open, and following it reloads the page.
  const href = link.getAttribute("href")
  if (href) onLinkClick(href)
}
