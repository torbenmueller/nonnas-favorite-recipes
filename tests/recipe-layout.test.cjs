const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const test = require("node:test")
const vm = require("node:vm")
const typescript = require("typescript")

function compile(file) {
  const source = fs.readFileSync(path.join(__dirname, "..", ...file), "utf8")
  return typescript.transpileModule(source, {
    compilerOptions: {
      module: typescript.ModuleKind.CommonJS,
      target: typescript.ScriptTarget.ES2022,
      jsx: typescript.JsxEmit.ReactJSX,
    },
  }).outputText
}

test("recipe layout keeps the header and footer through loading, success and failure", () => {
  const recipe = { id: "1", servings: 2, ingredients: [], instructions: [] }
  const state = [null, null, false, 1, true, false, false, false]
  let hook = 0
  const api = {}
  const layout = {}
  const components = new Proxy({}, { get: (_target, name) => String(name) })
  const requireModule = (id) => {
      if (id === "react/jsx-runtime") return {
        jsx: (type, props, key) => ({ type, props, key }),
        jsxs: (type, props, key) => ({ type, props, key }),
      }
      if (id === "react") return {
        useState: () => [state[hook++], () => {}],
        useEffect: () => {},
      }
      if (id === "next/navigation") return { useRouter: () => ({ push: () => {} }) }
      if (id === "next/link") return { default: "Link" }
      if (id === "@/lib/i18n") return { useLanguage: () => ({ language: "en", t: (key) => key }) }
      if (id === "@/lib/recipes") return { getRecipeTranslation: (item) => item }
      if (id === "@/components/recipe-layout") return layout
      return components
  }
  vm.runInNewContext(compile(["components", "recipe-layout.tsx"]), { exports: layout, require: requireModule })
  vm.runInNewContext(compile(["app", "recipe", "page.tsx"]), { exports: api, require: requireModule })

  for (const scenario of [
    { loading: true, recipe: null, error: false, message: "recipe.loading" },
    { loading: false, recipe, error: false },
    { loading: false, recipe: null, error: true, message: "recipe.loadError" },
    { loading: false, recipe: null, error: false, message: "recipe.notFound" },
  ]) {
    state[0] = scenario.recipe
    state[4] = scenario.loading
    state[5] = scenario.error
    hook = 0
    const page = api.default()

    const nodes = []
    function walk(node) {
      if (Array.isArray(node)) node.forEach(walk)
      else if (node && typeof node === "object" && node.props) {
        nodes.push(node)
        if (typeof node.type === "function") walk(node.type(node.props))
        else walk(node.props.children)
      }
    }
    walk(page)
    assert.equal(nodes.filter((node) => node.type === "Header").length, 1)
    assert.equal(nodes.filter((node) => node.type === "Footer").length, 1)
    assert.equal(nodes.filter((node) => node.type === "main").length, 1)
    if (scenario.loading) {
      const status = nodes.find((node) => node.props.role === "status")
      assert.equal(status.props.children[0], scenario.message)
      const spinner = status.props.children[1]
      assert.equal(spinner.type, "LoaderCircle")
      assert.equal(spinner.props["aria-hidden"], "true")
      assert.match(spinner.props.className, /motion-reduce:animate-none/)
    } else if (scenario.message) {
      assert.ok(nodes.some((node) => node.props.children === scenario.message))
    }
  }
})
