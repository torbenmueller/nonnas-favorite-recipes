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

test("shared navigation selects the loading screen until the transition ends", () => {
  const jsx = {
    Fragment: "Fragment",
    jsx: (type, props) => ({ type, props }),
    jsxs: (type, props) => ({ type, props }),
  }
  const destinations = []
  let loadingPage = null
  let pending = false
  const context = { Provider: "Provider" }
  const navigation = {}
  vm.runInNewContext(compile("navigation-loading.tsx"), {
    exports: navigation,
    require: (id) => {
      if (id === "react/jsx-runtime") return jsx
      if (id === "react") return {
        createContext: () => context,
        useContext: () => context.value,
        useState: () => [loadingPage, (value) => { loadingPage = value }],
        useTransition: () => [pending, (callback) => { pending = true; callback() }],
      }
      if (id === "next/navigation") return {
        useRouter: () => ({ push: (href) => destinations.push(href) }),
      }
      throw new Error(`Unexpected import: ${id}`)
    },
  })

  const boundary = {}
  vm.runInNewContext(compile("navigation-loading-boundary.tsx"), {
    exports: boundary,
    require: (id) => {
      if (id === "react/jsx-runtime") return jsx
      if (id === "@/components/navigation-loading") return navigation
      if (id === "@/components/page-loading") return { PageLoading: "PageLoading" }
      if (id === "@/lib/i18n") return { useLanguage: () => ({ t: (key) => key }) }
      throw new Error(`Unexpected import: ${id}`)
    },
  })

  const render = () => {
    context.value = navigation.NavigationLoadingProvider({ children: "page" }).props.value
    return boundary.NavigationLoadingBoundary({ children: "page" })
  }

  assert.equal(render().props.children[1], false)
  for (const [href, page] of [
    ["/legal/imprint", "legal"],
    ["/recipe/?id=123", "recipe"],
  ]) {
    context.value.navigate(href, page)
    const view = render()
    assert.equal(view.props.children[0].props.children, "page")
    const overlay = view.props.children[1]
    assert.match(overlay.props.className, /absolute inset-0/)
    assert.equal(overlay.props.children.type, "PageLoading")
    assert.equal(overlay.props.children.props.variant, page)
    pending = false
    assert.equal(render().props.children[1], false)
  }
  assert.deepEqual(destinations, ["/legal/imprint", "/recipe/?id=123"])
})
