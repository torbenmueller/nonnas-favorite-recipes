const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const test = require("node:test")
const vm = require("node:vm")
const typescript = require("typescript")

const source = fs.readFileSync(path.join(__dirname, "..", "components", "footer.tsx"), "utf8")
const code = typescript.transpileModule(source, {
  compilerOptions: {
    module: typescript.ModuleKind.CommonJS,
    target: typescript.ScriptTarget.ES2022,
    jsx: typescript.JsxEmit.ReactJSX,
  },
}).outputText

const categories = {}
vm.runInNewContext(typescript.transpileModule(
  fs.readFileSync(path.join(__dirname, "..", "lib", "recipe-categories.ts"), "utf8"),
  { compilerOptions: { module: typescript.ModuleKind.CommonJS } },
).outputText, { exports: categories })

function renderFooter(pathname) {
  const calls = []
  const api = {}
  const icons = new Proxy({}, { get: () => ({ path: "" }) })
  vm.runInNewContext(code, {
    exports: api,
    require: (id) => {
      if (id === "react/jsx-runtime") return {
        jsx: (type, props, key) => ({ type, props, key }),
        jsxs: (type, props, key) => ({ type, props, key }),
      }
      if (id === "next/link") return { default: "Link" }
      if (id === "next/navigation") return {
        usePathname: () => pathname,
        useRouter: () => ({ push: (url, options) => calls.push(["push", url, options.scroll]) }),
      }
      if (id === "date-fns") return { format: () => "2026" }
      if (id === "simple-icons") return icons
      if (id === "@/lib/i18n") return { useLanguage: () => ({ t: (key) => key }) }
      if (id === "@/lib/recipe-categories") return categories
      if (id === "@/components/scroll-to-top-on-navigation") return {
        scrollToTop: () => calls.push(["scroll"]),
        scrollToTopOnNextNavigation: () => calls.push(["scroll-next"]),
      }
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
  walk(api.Footer({ onCategorySelect: (category) => calls.push(["select", category]) }))
  return { calls, links: nodes.filter((node) => node.type === "Link") }
}

test("quick links preserve order and category navigation on home and other pages", () => {
  const expected = [
    ["footer.allRecipes", "All"],
    ["footer.addRecipe", null],
    ["footer.pastaRecipes", "Pasta"],
    ["footer.risottoRecipes", "Risotto"],
    ["footer.antipastiRecipes", "Antipasti"],
    ["footer.soups", "Soups"],
    ["footer.desserts", "Desserts"],
  ]
  for (const pathname of ["/", "/legal/imprint"]) {
    const { links, calls } = renderFooter(pathname)
    const quickLinks = links.filter((link) => expected.some(([label]) => label === link.props.children))
    assert.deepEqual(quickLinks.map((link) => link.props.children), expected.map(([label]) => label))
    for (const [label, category] of expected) {
      const link = quickLinks.find((item) => item.props.children === label)
      assert.equal(link.props.href, category === null ? "/recipe/new" : "/")
      if (category === null) {
        assert.equal(link.props.onClick, undefined)
        continue
      }
      calls.length = 0
      link.props.onClick({ preventDefault: () => calls.push(["prevent"]) })
      assert.deepEqual(calls, pathname === "/"
        ? [["prevent"], ["select", category], ["scroll"]]
        : [["prevent"], ["scroll-next"], ["push", `/?category=${category}`, false]])
    }
  }
})
