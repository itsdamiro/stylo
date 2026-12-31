# A Markdown file you can edit

Click into this paragraph and the `#` in front of the title hides. Click the title and it comes back, because the text underneath is plain Markdown. Everything here can be edited, so change what you like.

Text can be **bold**, _italic_, <u>underlined</u>, ~~struck out~~ or `code`. Select a few words to get a small bar with the same commands, or right-click (press and hold on a phone) for the full menu.

## Math

Inline math such as $e^{i\pi} + 1 = 0$ sits in the sentence. A block gets its own line, and clicking it shows the LaTeX:

$$
\int_{-\infty}^{\infty} e^{-x^2} \, dx = \sqrt{\pi}
$$

## A table you can type in

Click a cell and type. With a mouse, hover over the table for the row and column controls.

| Mode     | What you see                            |
| -------- | --------------------------------------- |
| In place | Rendered text, marks where the caret is |
| Source   | The Markdown as it is stored            |
| Preview  | The finished page, read only            |
| Split    | Source beside the finished page         |

## Tasks

- [x] Open the demo
- [ ] Tick this box
- [ ] Switch to **Source** and find the `[x]` it wrote

## Links between notes

> [!tip] Wikilinks
> `[[Name]]` links to another note. What a click does is up to the app. In this demo it jumps to the heading with that name: [[Math]], or [[Code|the code block]]. Type `[[` and a letter to get suggestions.

An ordinary link, such as [Stylo on GitHub](https://github.com/itsdamiro/stylo), is the app's to open too. In **Preview** and **Split**, a click opens it in a new tab. While you edit in place, a click shows its Markdown instead, so you can change the address.

## Images

![The same Markdown file goes into Stylo and comes out](round-trip.svg)

The text you put in is the text you get back. There is no other format in between, so the file still opens in Obsidian or any other Markdown editor.

## Code

```tsx
import { useState } from "react"
import { Stylo } from "@damiro/stylo"
import "@damiro/stylo/styles.css"
import "@damiro/stylo/katex.css"

export function Editor() {
  const [text, setText] = useState("# Hello")
  return <Stylo value={text} onChange={setText} />
}
```
