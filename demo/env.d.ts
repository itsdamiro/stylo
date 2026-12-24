// The asset import the demo uses. Declared here rather than through
// `vite/client`, whose `*.module.css` type clashes with the one in `src/env.d.ts`.

declare module "*.md?raw" {
  const text: string
  export default text
}
