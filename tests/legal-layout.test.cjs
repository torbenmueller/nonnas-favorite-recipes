const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const test = require("node:test")
const vm = require("node:vm")
const typescript = require("typescript")

function compile(...file) {
  return typescript.transpileModule(fs.readFileSync(path.join(__dirname, "..", ...file), "utf8"), {
    compilerOptions: {
      module: typescript.ModuleKind.CommonJS,
      target: typescript.ScriptTarget.ES2022,
      jsx: typescript.JsxEmit.ReactJSX,
    },
  }).outputText
}

test("legal pages share their layout and preserve back navigation", () => {
  const calls = []
  const layout = {}
  const jsx = {
    jsx: (type, props) => ({ type, props }),
    jsxs: (type, props) => ({ type, props }),
  }
  const requireModule = (id) => {
    if (id === "react/jsx-runtime") return jsx
    if (id === "next/navigation") return { useRouter: () => ({ back: () => calls.push("back") }) }
    if (id === "@/lib/i18n") return { useLanguage: () => ({ t: (key) => key }) }
    if (id === "@/components/legal-layout") return layout
    if (id === "@/components/scroll-to-top-on-navigation") {
      return { scrollToTopOnNextNavigation: () => calls.push("scroll") }
    }
    return new Proxy({}, { get: (_target, name) => String(name) })
  }
  vm.runInNewContext(compile("components", "legal-layout.tsx"), { exports: layout, require: requireModule })

  for (const [page, title, content] of [
    ["imprint", "imprint.title", "imprint.responsible"],
    ["privacy-policy", "privacy.title", "privacy.introduction"],
    ["terms-and-conditions", "terms.title", "terms.acceptance"],
    ["image-credits", "imageCredits.title", "imageCredits.ownPhotos"],
  ]) {
    const api = {}
    vm.runInNewContext(compile("app", "legal", page, "page.tsx"), { exports: api, require: requireModule })
    const nodes = []
    function walk(node) {
      if (Array.isArray(node)) node.forEach(walk)
      else if (node && typeof node === "object" && node.props) {
        nodes.push(node)
        if (typeof node.type === "function") walk(node.type(node.props))
        else walk(node.props.children)
      }
    }
    walk(api.default())
    assert.equal(nodes.filter((node) => node.type === "Header").length, 1)
    assert.equal(nodes.filter((node) => node.type === "Footer").length, 1)
    assert.ok(nodes.some((node) => node.type === "h1" && node.props.children === title))
    assert.ok(nodes.some((node) => node.type === "h2" && node.props.children === content))
    const back = nodes.find((node) => node.type === "BackNavigation")
    assert.equal(back.props.children, "legal.back")
    calls.length = 0
    back.props.onClick()
    assert.deepEqual(calls, ["scroll", "back"])
  }
})

test("legal loading retains the header, footer, and localized status", () => {
  const loading = {}
  const jsx = {
    jsx: (type, props) => ({ type, props }),
    jsxs: (type, props) => ({ type, props }),
  }
  vm.runInNewContext(compile("components", "page-loading.tsx"), {
    exports: loading,
    require: (id) => {
      if (id === "react/jsx-runtime") return jsx
      if (id === "@/lib/i18n") return { useLanguage: () => ({ t: (key) => key }) }
      return new Proxy({}, { get: (_target, name) => String(name) })
    },
  })
  const nodes = []
  function walk(node) {
    if (Array.isArray(node)) node.forEach(walk)
    else if (node && typeof node === "object" && node.props) {
      nodes.push(node)
      walk(node.props.children)
    }
  }
  walk(loading.PageLoading({ variant: "legal" }))
  assert.ok(nodes.some((node) => node.type === "Header"))
  assert.ok(nodes.some((node) => node.type === "Footer"))
  const status = nodes.find((node) => node.props.role === "status")
  assert.equal(status.props.children[0], "legal.loading")
  assert.equal(status.props.children[1].type, "LoaderCircle")
  assert.match(status.props.children[1].props.className, /motion-reduce:animate-none/)
})
