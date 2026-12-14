const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const test = require("node:test")
const vm = require("node:vm")
const React = require("react")
const { renderToStaticMarkup } = require("react-dom/server")
const typescript = require("typescript")
const { clsx } = require("clsx")
const { twMerge } = require("tailwind-merge")

test("calendar renders selection and month navigation with the upgraded day picker", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "components", "ui", "calendar.tsx"), "utf8")
  const code = typescript.transpileModule(source, {
    compilerOptions: {
      module: typescript.ModuleKind.CommonJS,
      target: typescript.ScriptTarget.ES2022,
      jsx: typescript.JsxEmit.ReactJSX,
    },
  }).outputText
  const calendar = {}
  vm.runInNewContext(code, {
    exports: calendar,
    require: (id) => {
      if (id === "@/lib/utils") return { cn: (...values) => twMerge(clsx(values)) }
      if (id === "@/components/ui/button") return { buttonVariants: () => "" }
      return require(id)
    },
  })

  const html = renderToStaticMarkup(React.createElement(calendar.Calendar, {
    mode: "single",
    month: new Date(2026, 0, 1),
    selected: new Date(2026, 0, 10),
  }))
  assert.match(html, /aria-label="Go to the Previous Month"/)
  assert.match(html, /aria-label="Go to the Next Month"/)
  assert.match(html, /aria-selected="true" data-day="2026-01-10"/)
})
