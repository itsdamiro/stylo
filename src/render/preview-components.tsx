import { Children, isValidElement, type ReactNode } from "react"
import type { Components } from "react-markdown"
import type {
  CodeLanguages,
  EmbedSource,
  ImageSource,
  ResolveErrorInfo,
  TaskToggleInfo,
} from "../types"
import { CodeBlock } from "./CodeBlock"
import { Embed } from "./Embed"
import { HostImage } from "./HostImage"
import { previewLinkClick } from "./preview-link"
import { enableLeadingCheckbox, makeToggleHandler } from "./taskCheckbox"

export interface PreviewComponentsOptions {
  /** Read at click time, not baked into the closure — kept fresh across
   *  re-renders without forcing `buildPreviewComponents` itself to depend on
   *  `value` (which changes every keystroke and would defeat memoizing it). */
  valueRef: { current: string }
  onWikiLinkClick?: (target: string) => void
  /** The host's `onLinkClick`, read at click time like `valueRef`, for the same reason. */
  linkClickRef: { current: ((href: string) => void) | undefined }
  embedSource?: EmbedSource
  imageSource?: ImageSource
  onResolveError?: (error: unknown, info: ResolveErrorInfo) => void
  codeLanguages?: CodeLanguages
  onTaskToggle?: (info: TaskToggleInfo) => void
}

/** One `data-*` attribute off a component's spread props, as a string. */
function dataAttr(rest: object, key: string): string | undefined {
  const v = (rest as Record<string, unknown>)[key]
  return typeof v === "string" ? v : undefined
}

/** The `![[ref]]` embed for a `data-stylo-embed(-inline)` node, or `children` unchanged. */
function embedOrChildren(
  reference: string | undefined,
  embedSource: EmbedSource | undefined,
  onResolveError: PreviewComponentsOptions["onResolveError"],
  inline: boolean,
  children: ReactNode,
): ReactNode {
  if (reference === undefined || !embedSource) return children
  return (
    <Embed reference={reference} source={embedSource} onError={onResolveError} inline={inline} />
  )
}

/** The `HostImage` for a `data-stylo-image` carrier (block or inline), or `children` unchanged. */
function imageOrChildren(
  rest: object,
  imageSource: ImageSource | undefined,
  onResolveError: PreviewComponentsOptions["onResolveError"],
  inline: boolean,
  children: ReactNode,
): ReactNode {
  const src = dataAttr(rest, "data-stylo-image")
  if (src === undefined || !imageSource) return children
  return (
    <HostImage
      src={src}
      alt={dataAttr(rest, "data-stylo-image-alt") ?? ""}
      literal={dataAttr(rest, "data-stylo-image-raw") ?? ""}
      source={imageSource}
      inline={inline}
      onError={onResolveError}
    />
  )
}

/**
 * Builds `react-markdown`'s `components` map for `Preview`: the wikilink
 * and link click handlers on `a`, the embed slots on `div` / `span`, the task-checkbox
 * wiring on `li`, the table wrapper, and fenced-code highlighting.
 */
export function buildPreviewComponents({
  valueRef,
  onWikiLinkClick,
  linkClickRef,
  embedSource,
  imageSource,
  onResolveError,
  codeLanguages,
  onTaskToggle,
}: PreviewComponentsOptions): Components {
  return {
    a({ node: _node, children, ...rest }) {
      const target = dataAttr(rest, "data-wikilink")
      if (target !== undefined) {
        return (
          <a
            {...rest}
            href="#"
            onClick={(event) => {
              event.preventDefault()
              onWikiLinkClick?.(target)
            }}
          >
            {children}
          </a>
        )
      }
      return (
        <a {...rest} rel="noreferrer" onClick={(e) => previewLinkClick(e, linkClickRef.current)}>
          {children}
        </a>
      )
    },
    div({ node: _node, children, ...rest }) {
      return (
        <div {...rest}>
          {embedOrChildren(
            dataAttr(rest, "data-stylo-embed"),
            embedSource,
            onResolveError,
            false,
            imageOrChildren(rest, imageSource, onResolveError, false, children),
          )}
        </div>
      )
    },
    span({ node: _node, children, ...rest }) {
      return (
        <span {...rest}>
          {embedOrChildren(
            dataAttr(rest, "data-stylo-embed-inline"),
            embedSource,
            onResolveError,
            true,
            imageOrChildren(rest, imageSource, onResolveError, true, children),
          )}
        </span>
      )
    },
    li({ node, children, ...rest }) {
      const handleToggle = makeToggleHandler(node, rest.className, valueRef.current, onTaskToggle)
      if (handleToggle) {
        // A loose list (blank line between items) keeps the `<li>`'s content
        // wrapped in a `<p>`, itself preceded by a formatting `"\n"` text
        // node — skip past that to the first real element.
        const kids = Children.toArray(children)
        const firstElementIndex = kids.findIndex((kid) => isValidElement(kid))
        const enabled =
          firstElementIndex === -1
            ? null
            : enableLeadingCheckbox(kids[firstElementIndex], handleToggle)
        if (enabled?.done) {
          const nextKids: ReactNode[] = kids.map((kid, i) =>
            i === firstElementIndex ? enabled.node : kid,
          )
          return <li {...rest}>{nextKids}</li>
        }
      }
      return <li {...rest}>{children}</li>
    },
    table({ node: _node, children, ...rest }) {
      return (
        <div className="stylo-table-wrap">
          <table {...rest}>{children}</table>
        </div>
      )
    },
    code({ node: _node, className, children, ...rest }) {
      const language = /language-(\w+)/.exec(className || "")?.[1]
      if (language && codeLanguages) {
        return (
          <CodeBlock
            className={className}
            language={language}
            code={String(children).replace(/\n$/, "")}
            codeLanguages={codeLanguages}
          />
        )
      }
      return (
        <code {...rest} className={className}>
          {children}
        </code>
      )
    },
  }
}
