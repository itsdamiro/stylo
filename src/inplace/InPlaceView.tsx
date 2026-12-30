import { useRef, useState, useSyncExternalStore } from "react"
import type { ReactNode } from "react"
import { createPortal } from "react-dom"
import { showPanel } from "@codemirror/view"
import type { Extension } from "@codemirror/state"
import type { EditorView } from "@codemirror/view"
import { CanvasHeaderHost } from "../editor/canvas-header-panel"
import { useCodeMirror } from "../editor/useCodeMirror"
import { Embed } from "../render/Embed"
import { HostImage } from "../render/HostImage"
import styles from "../styles/stylo.module.css"
import type {
  CodeLanguages,
  EmbedSource,
  ImageSource,
  InPlaceConfig,
  ResolveErrorInfo,
  TagSource,
  WikiLinkSource,
} from "../types"
import { EmbedRegistry } from "./embed-registry"
import { inPlaceExtension } from "./extension"

const noopSubscribe = () => () => {}
const noopSnapshot = () => null

export interface InPlaceViewProps {
  value: string
  onChange: (next: string) => void
  readOnly?: boolean
  /** `Mod-u` underlines: the `underline` button is on the bar. */
  underlineKey?: boolean
  placeholder?: string
  onWikiLinkClick?: (target: string) => void
  /** Fired by the link editor's "Open link" action. */
  onLinkClick?: (href: string) => void
  /** Read once, when the canvas mounts — see ADR-005. */
  inPlace?: InPlaceConfig
  /** Fenced-code grammars, forwarded to the Markdown language. Read once. */
  codeLanguages?: CodeLanguages
  /** `[[wikilink]]` autocomplete source. Read once. */
  wikiLinkSource?: WikiLinkSource
  /** `#tag` autocomplete source. Read once. */
  tagSource?: TagSource
  /** Resolves `![[ref]]` embeds. Read once, at mount — see ADR-009. */
  embedSource?: EmbedSource
  /** Resolves a Markdown image, alone on its line or in text. Read once, at mount — see ADR-014. */
  imageSource?: ImageSource
  /** Notified when `embedSource`, `imageSource`, `wikiLinkSource`, or `tagSource` rejects. */
  onResolveError?: (error: unknown, info: ResolveErrorInfo) => void
  /** Called with the doc string on `Mod-s`. */
  onSave?: (value: string) => void
  /** Called with the `EditorView` once created, and with `null` on teardown. */
  onViewChange?: (view: EditorView | null) => void
  /** Host CodeMirror extensions, reconfigured in place when the array changes. */
  hostExtensions?: readonly Extension[]
  /** Host content docked after the search panel, before the document. Read once. */
  canvasHeader?: (ctx: { view: EditorView | null }) => ReactNode
}

/**
 * The in-place canvas: a CodeMirror surface that renders Markdown structure live
 * via view decorations, revealing the raw source under the cursor. Loaded lazily
 * so `mode="source"` consumers never pull it in.
 *
 * The extension array (and the `inPlace` config baked into it) is built once;
 * `onWikiLinkClick` is reached through a ref so a changed handler does not force
 * the editor to be rebuilt.
 *
 * `![[ref]]` embeds (ADR-009): each off-caret lone-line embed contributes an
 * inert slot `<div>` via `EmbedWidget`; this component subscribes to the
 * `EmbedRegistry` and portals a host `<Embed>` into every live slot, so one
 * React tree — reusing `Embed` verbatim — serves the canvas and `preview` alike.
 */
export function InPlaceView({
  value,
  onChange,
  readOnly,
  underlineKey,
  placeholder,
  onWikiLinkClick,
  onLinkClick,
  inPlace,
  codeLanguages,
  wikiLinkSource,
  tagSource,
  embedSource,
  imageSource,
  onResolveError,
  onSave,
  onViewChange,
  canvasHeader,
  hostExtensions,
}: InPlaceViewProps) {
  const clickRef = useRef(onWikiLinkClick)
  clickRef.current = onWikiLinkClick
  const linkRef = useRef(onLinkClick)
  linkRef.current = onLinkClick

  // The right-click items are read through this on every menu open, so their
  // `run` / `disabled` closures are always the latest render's.
  const hostItemsRef = useRef(inPlace?.contextMenu)
  hostItemsRef.current = inPlace?.contextMenu

  const cellMarksRef = useRef(inPlace?.cellMarks)
  cellMarksRef.current = inPlace?.cellMarks
  const cellWidgetsRef = useRef(inPlace?.cellWidgets)
  cellWidgetsRef.current = inPlace?.cellWidgets

  const [registry] = useState(() => new EmbedRegistry())
  const slots = useSyncExternalStore(registry.subscribe, registry.getSnapshot, registry.getSnapshot)

  const [editorView, setEditorView] = useState<EditorView | null>(null)
  const onViewChangeRef = useRef(onViewChange)
  onViewChangeRef.current = onViewChange
  const handleViewChange = useRef((view: EditorView | null) => {
    setEditorView(view)
    onViewChangeRef.current?.(view)
  }).current

  const canvasHeaderRef = useRef(canvasHeader)
  canvasHeaderRef.current = canvasHeader
  const [headerHost] = useState(() => (canvasHeader ? new CanvasHeaderHost() : null))
  const headerDom = useSyncExternalStore(
    headerHost?.subscribe ?? noopSubscribe,
    headerHost?.getSnapshot ?? noopSnapshot,
  )

  // Built once; a changed handler is picked up through the ref, not a rebuild.
  const [extensions] = useState(() => [
    inPlaceExtension({
      onWikiLinkClick: (target) => clickRef.current?.(target),
      linkHandler: () => linkRef.current,
      inPlace,
      hostItems: () => {
        const c = hostItemsRef.current
        return typeof c === "object" ? (c.items ?? []) : []
      },
      cellMarks: (state) => cellMarksRef.current?.(state) ?? [],
      cellWidgets: (state) => cellWidgetsRef.current?.(state) ?? [],
      embedRegistry: embedSource ? registry : undefined,
      imageRegistry: imageSource ? registry : undefined,
    }),
    ...(headerHost ? [showPanel.of(headerHost.panel)] : []),
  ])

  const ref = useCodeMirror({
    value,
    onChange,
    readOnly,
    underlineKey,
    placeholder,
    extensions,
    codeLanguages,
    wikiLinkSource,
    tagSource,
    onResolveError,
    onSave,
    onViewChange: handleViewChange,
    hostExtensions,
  })
  return (
    <div className={styles.inplace} ref={ref}>
      {slots.map((slot) => {
        const { image } = slot
        const node = image
          ? imageSource && (
              <HostImage
                src={image.src}
                alt={image.alt}
                literal={slot.ref}
                source={imageSource}
                inline={slot.inline}
                onError={onResolveError}
              />
            )
          : embedSource && (
              <Embed
                reference={slot.ref}
                source={embedSource}
                onError={onResolveError}
                inline={slot.inline}
              />
            )
        return node ? createPortal(node, slot.el, String(slot.id)) : null
      })}
      {headerDom &&
        canvasHeaderRef.current &&
        createPortal(canvasHeaderRef.current({ view: editorView }), headerDom)}
    </div>
  )
}
