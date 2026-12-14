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
  vm.runInNewContext(code, {
    exports: api,
    require: (id) => {
      if (id === "react/jsx-runtime") return {
        jsx: (type, props, key) => ({ type, props, key }),
        jsxs: (type, props, key) => ({ type, props, key }),
      }
      if (id === "next/link") return { __esModule: true, default: "Link" }
      if (id === "next/navigation") return {
        usePathname: () => pathname,
        useRouter: () => ({ push: (url, options) => calls.push(["push", url, options?.scroll]) }),
      }
      if (id === "date-fns") return { format: () => "2026" }
      if (id.startsWith("simple-icons/icons/")) return { __esModule: true, default: { src: `/${id.split("/").pop()}` } }
      if (id === "@/components/navigation-loading") return {
        useNavigationLoading: () => ({ navigate: (href, page) => calls.push(["navigate", href, page]) }),
      }
      if (id === "@/lib/i18n") return { useLanguage: () => ({ t: (key) => key }) }
      if (id === "@/lib/recipe-categories") return categories
      if (id === "@/components/scroll-to-top-on-navigation") return {
        scrollToTop: () => calls.push(["scroll"]),
        scrollToTopOnNextNavigation: () => calls.push(["scroll-next"]),
      }
      return new Proxy({}, { get: (_target, name) => String(name) })
    },
  })
  function render() {
    const nodes = []
    function walk(node) {
      if (Array.isArray(node)) node.forEach(walk)
      else if (node && typeof node === "object" && node.props) {
        nodes.push(node)
        walk(node.props.children)
      }
    }
    walk(api.Footer({ onCategorySelect: (category) => calls.push(["select", category]) }))
    return { nodes, links: nodes.filter((node) => node.type === "Link") }
  }
  return { calls, ...render(), render }
}

test("social links use their individual icons and retain accessible labels", () => {
  const { links } = renderFooter("/")
  for (const [label, filename] of [["Facebook", "facebook.svg"], ["Instagram", "instagram.svg"], ["X", "x.svg"], ["YouTube", "youtube.svg"]]) {
    const link = links.find((item) => Array.isArray(item.props.children) && item.props.children[1]?.props.children === label)
    assert.ok(link)
    assert.equal(link.props.target, "_blank")
    assert.match(link.props.className, /hover:text-orange-600/)
    const icon = link.props.children[0].type(link.props.children[0].props)
    assert.equal(icon.props["aria-hidden"], "true")
    assert.match(icon.props.style.mask, new RegExp(filename.replace(".", "\\.")))
    assert.equal(icon.props.style.WebkitMask, icon.props.style.mask)
  }
})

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

test("legal links request the shared legal loading screen while navigating", () => {
  for (const [label, href] of [
    ["footer.imageCredits", "/legal/image-credits"],
    ["footer.privacy", "/legal/privacy-policy"],
    ["footer.terms", "/legal/terms-and-conditions"],
    ["footer.imprint", "/legal/imprint"],
  ]) {
    for (const pathname of ["/", "/recipe", "/legal/other"]) {
      const footer = renderFooter(pathname)
      const link = footer.links.find((item) => item.props.children === label)
      const event = { button: 0, preventDefault: () => footer.calls.push(["prevent"]) }
      link.props.onClick(event)
      assert.deepEqual(footer.calls, [["prevent"], ["navigate", href, "legal"]])
    }
  }
})

test("legal links preserve modified clicks and same-page navigation", () => {
  for (const options of [
    { button: 1 },
    { button: 0, ctrlKey: true },
    { button: 0, metaKey: true },
    { button: 0, shiftKey: true },
    { button: 0, altKey: true },
    { button: 0, defaultPrevented: true },
  ]) {
    const footer = renderFooter("/")
    const link = footer.links.find((item) => item.props.children === "footer.privacy")
    link.props.onClick({ ...options, preventDefault: () => footer.calls.push(["prevent"]) })
    assert.deepEqual(footer.calls, [])
    assert.ok(!footer.render().nodes.some((node) => node.props.role === "status"))
  }
  for (const pathname of ["/legal/privacy-policy", "/legal/privacy-policy/"]) {
    const footer = renderFooter(pathname)
    const link = footer.links.find((item) => item.props.children === "footer.privacy")
    link.props.onClick({ button: 0, preventDefault: () => footer.calls.push(["prevent"]) })
    assert.deepEqual(footer.calls, [])
    assert.ok(!footer.render().nodes.some((node) => node.props.role === "status"))
  }
})
