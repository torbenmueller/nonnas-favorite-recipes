const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const test = require("node:test")
const vm = require("node:vm")
const typescript = require("typescript")

function compile(file) {
  return typescript.transpileModule(fs.readFileSync(path.join(__dirname, "..", "components", file), "utf8"), {
    compilerOptions: {
      module: typescript.ModuleKind.CommonJS,
      target: typescript.ScriptTarget.ES2022,
      jsx: typescript.JsxEmit.ReactJSX,
    },
  }).outputText
}

test("the header stays outside the page content and is hidden when printing a recipe", () => {
  let pathname = "/"
  const shell = {}
  vm.runInNewContext(compile("page-shell.tsx"), {
    exports: shell,
    require: (id) => {
      if (id === "react/jsx-runtime") return {
        jsx: (type, props) => ({ type, props }),
        jsxs: (type, props) => ({ type, props }),
      }
      if (id === "next/navigation") return { usePathname: () => pathname }
      if (id === "@/components/header") return { Header: "Header" }
      throw new Error(`Unexpected import: ${id}`)
    },
  })

  for (const [route, printHidden] of [["/", false], ["/legal/imprint", false], ["/recipe/", true], ["/recipe/new/", false]]) {
    pathname = route
    const [header, content] = shell.PageShell({ children: "page" }).props.children
    assert.equal(header.props.children.type, "Header")
    assert.equal(header.props.className.includes("print:hidden"), printHidden)
    assert.equal(content.props.children, "page")
  }
})

test("scroll-to-top targets the content area and honors reduced motion", () => {
  const calls = []
  let reducedMotion = false
  const api = {}
  vm.runInNewContext(compile("scroll-to-top-on-navigation.tsx"), {
    exports: api,
    document: { querySelector: (selector) => {
      assert.equal(selector, "[data-page-scroll]")
      return { scrollTo: (options) => calls.push(options) }
    } },
    window: { matchMedia: () => ({ matches: reducedMotion }) },
    require: (id) => {
      if (id === "react" || id === "next/navigation") return {}
      throw new Error(`Unexpected import: ${id}`)
    },
  })
  api.scrollToTop()
  reducedMotion = true
  api.scrollToTop()
  assert.equal(calls[0].top, 0)
  assert.equal(calls[0].behavior, "smooth")
  assert.equal(calls[1].behavior, "instant")
})

test("explicit navigation requests scroll the content area to the top once", () => {
  const calls = []
  let effect
  let frame
  const api = {}
  vm.runInNewContext(compile("scroll-to-top-on-navigation.tsx"), {
    exports: api,
    document: { querySelector: () => ({ scrollTo: (options) => calls.push(options) }) },
    window: { matchMedia: () => ({ matches: true }) },
    requestAnimationFrame: (callback) => { frame = callback; return 1 },
    cancelAnimationFrame: () => {},
    require: (id) => {
      if (id === "react") return { useEffect: (callback) => { effect = callback } }
      if (id === "next/navigation") return { usePathname: () => "/" }
      throw new Error(`Unexpected import: ${id}`)
    },
  })
  api.ScrollToTopOnBack()
  effect()
  assert.equal(frame, undefined)
  api.scrollToTopOnNextNavigation()
  effect()
  frame()
  assert.equal(calls.length, 1)
  assert.equal(calls[0].top, 0)
  frame = undefined
  effect()
  assert.equal(frame, undefined)
})
