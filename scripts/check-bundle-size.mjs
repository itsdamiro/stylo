/**
 * Bundle-size guard. "Zero-bloat" is the pitch, so a chunk that balloons should
 * fail CI, not be noticed months later. Run after `npm run build`.
 *
 * Budgets are gzipped bytes, per chunk, matched by filename prefix (chunks are
 * content-hashed). A legitimate increase means bumping the number here in the
 * same commit — deliberately.
 */
import { gzipSync } from "node:zlib"
import { readdir, readFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"

const dist = fileURLToPath(new URL("../dist/", import.meta.url))

/** prefix -> max gzipped bytes */
const BUDGETS = {
  "stylo.js": 6_500, // entry, always loaded — keep it tiny. Bumped from 4,000: the
  // toolbar overflow menu (fit, hook, menu) adds ~2,000 B and lives in the bar; from 6,000: telling
  // a heading from a `# comment` in `scrollToHeading` adds ~170 B
  InPlaceView: 28_000, // in-place canvas glue — bumped from 22,000, then 23,000, then 24,000, 26,000, 27,000, 27,500:
  // the readOnly table-cell guard and the exitBelow / insertTable fixes (2026-09-13) left only
  // 27 B of headroom; host items in the context menu (2026-10-05) add ~630 B; host cell marks
  // (0.20.0) took it over 24,000, and host cell widgets (0.21.0) add ~570 B; the Markdown image
  // widget and its portal (ADR-014) add ~480 B; keeping a read-only document unchanged adds ~160 B;
  // drawing `<u>` underlines (ADR-021) adds ~700 B
  Preview: 4_000, // preview glue
  useCodeMirror: 13_000, // editor glue shared by every CodeMirror surface
  icons: 3_000, // toolbar glyphs, labels, and item config — shared by the bar and the customizer
  "toolbar-settings": 5_000, // the opt-in <StyloToolbarSettings /> entry (@damiro/stylo/toolbar-settings)
  wikilink: 2_000,
  callout: 2_000,
  embed: 2_000, // <Embed> — the ![[ref]] resolver shared by preview and the in-place canvas
  image: 2_000, // parseImage and the imageSource cache adapter (ADR-014) — shared by preview and the canvas; ~1,300 B and ~1,900 B
  highlight: 2_000, // SYNTAX_TAG_GROUPS + styloHighlightStyle — shared by the in-place canvas and preview's highlightCode.ts
  frontmatter: 2_000, // frontmatterRange / splitFrontmatter — shared by the entry, in-place, and preview
}

// CodeMirror and Lezer (ADR-008), KaTeX and the remark/rehype libraries (ADR-018)
// are external, so there is no chunk of theirs to budget here. Bundling one again
// shows up as a new unbudgeted chunk, which this script already fails on.

const files = (await readdir(dist)).filter((f) => f.endsWith(".js"))
const rows = []
const over = []

for (const f of files) {
  const prefix = Object.keys(BUDGETS).find((p) => f === p || f.startsWith(p.replace(/\.js$/, "")))
  const gz = gzipSync(await readFile(dist + f)).length
  if (!prefix) {
    over.push(`  ${f} — no budget entry (add one to scripts/check-bundle-size.mjs)`)
    continue
  }
  const max = BUDGETS[prefix]
  rows.push({ f, gz, max, ok: gz <= max })
  if (gz > max) over.push(`  ${f} — ${gz} B gzip > ${max} B budget (${prefix})`)
}

for (const { f, gz, max, ok } of rows.sort((a, b) => b.gz - a.gz)) {
  console.log(`${ok ? "  " : "✗ "}${f.padEnd(28)} ${String(gz).padStart(7)} B  / ${max} B`)
}

if (over.length) {
  console.error(`\n✗ bundle-size check failed\n${over.join("\n")}\n`)
  process.exit(1)
}
console.log(`\n✓ ${rows.length} chunks within budget`)
