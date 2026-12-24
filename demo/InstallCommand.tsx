import { useEffect, useState } from "react"

const COMMAND = "npm install @damiro/stylo"

const LABELS = { idle: "Copy", copied: "Copied", failed: "Not copied" }

/** The install command, with a button that copies it and says whether it did. */
export function InstallCommand() {
  const [status, setStatus] = useState<keyof typeof LABELS>("idle")

  useEffect(() => {
    if (status === "idle") return
    const timer = setTimeout(() => setStatus("idle"), 2000)
    return () => clearTimeout(timer)
  }, [status])

  // `navigator.clipboard` is missing on a page not served over HTTPS, and a browser may refuse the write.
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(COMMAND)
      setStatus("copied")
    } catch {
      setStatus("failed")
    }
  }

  return (
    <div className="install">
      <code>{COMMAND}</code>
      <button type="button" onClick={() => void copy()} aria-live="polite">
        {LABELS[status]}
      </button>
    </div>
  )
}
