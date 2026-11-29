const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const test = require("node:test")
const vm = require("node:vm")
const typescript = require("typescript")

const source = fs.readFileSync(path.join(__dirname, "..", "app", "page.tsx"), "utf8")
const code = typescript.transpileModule(source, {
  compilerOptions: {
    module: typescript.ModuleKind.CommonJS,
    target: typescript.ScriptTarget.ES2022,
    jsx: typescript.JsxEmit.ReactJSX,
  },
}).outputText

function createHome(recipeCount) {
  const recipes = Array.from({ length: recipeCount }, (_, index) => ({
    id: `recipe-${index + 1}`,
    title: `Recipe ${String(index + 1).padStart(2, "0")}`,
    category: index < 14 ? "Pasta" : "Soup",
    difficulty: "Easy",
    image: "/recipe.jpg",
    cookTime: 10,
    servings: 2,
    description: "Description",
  }))
  const state = ["All", "", recipes, false, false, 1]
  let hook = 0
  let scrolls = 0
  const api = {}
  const components = new Proxy({}, { get: (_target, name) => String(name) })
  vm.runInNewContext(code, {
    exports: api,
    require: (id) => {
      if (id === "react/jsx-runtime") return {
        jsx: (type, props, key) => ({ type, props, key }),
        jsxs: (type, props, key) => ({ type, props, key }),
        Fragment: "Fragment",
      }
      if (id === "react") return {
        useState: () => {
          const index = hook++
          return [state[index], (value) => {
            state[index] = typeof value === "function" ? value(state[index]) : value
          }]
        },
        useEffect: () => {},
        useRef: () => ({ current: { scrollIntoView: () => { scrolls++ } } }),
      }
      if (id === "next/link" || id === "next/image") return { default: id }
      if (id === "@/lib/i18n") return { useLanguage: () => ({ language: "en", t: (key) => key }) }
      if (id === "@/lib/recipes") return {
        getRecipeTranslation: (recipe) => recipe,
        getRecipes: async () => recipes,
      }
      return components
    },
  })

  function render() {
    hook = 0
    const root = api.default()
    const nodes = []
    function walk(node) {
      if (Array.isArray(node)) {
        node.forEach(walk)
      } else if (node && typeof node === "object" && node.props) {
        nodes.push(node)
        walk(node.props.children)
      }
    }
    walk(root)
    return {
      cards: nodes.filter((node) => node.type === "Card" && String(node.key).startsWith("recipe-")).map((node) => node.key),
      button: (label) => nodes.find((node) => node.type === "Button" && (node.props["aria-label"] === label || node.props.children === label)),
      header: nodes.find((node) => node.type === "Header"),
      pagination: nodes.find((node) => node.type === "Pagination"),
      noResults: nodes.some((node) => node.type === "p" && node.props.children === "home.noResults"),
    }
  }
  return { render, getScrolls: () => scrolls }
}

test("page controls show distinct pages and disable navigation at the boundaries", () => {
  const home = createHome(29)
  let view = home.render()
  assert.equal(view.cards.length, 12)
  assert.equal(view.cards[0], "recipe-1")
  assert.equal(view.button("home.previousPage").props.disabled, true)
  assert.equal(view.button("home.page 1").props["aria-current"], "page")

  view.button("home.page 2").props.onClick()
  view = home.render()
  assert.equal(view.cards.length, 12)
  assert.equal(view.cards[0], "recipe-13")
  assert.equal(view.button("home.page 2").props["aria-current"], "page")

  view.button("home.nextPage").props.onClick()
  view = home.render()
  assert.equal(view.cards.length, 5)
  assert.equal(view.cards[0], "recipe-25")
  assert.equal(view.button("home.nextPage").props.disabled, true)
  assert.equal(home.getScrolls(), 2)

  view.button("home.previousPage").props.onClick()
  assert.equal(home.render().cards[0], "recipe-13")
})

test("search and category changes reset the page and pagination reflects filtered results", () => {
  const home = createHome(29)
  let view = home.render()
  view.button("home.page 3").props.onClick()
  view = home.render()
  view.header.props.onSearchChange({ target: { value: "Recipe 01" } })
  view = home.render()
  assert.deepEqual(view.cards, ["recipe-1"])
  assert.equal(view.pagination, undefined)
  assert.equal(view.noResults, false)

  view.header.props.onSearchChange({ target: { value: "" } })
  view = home.render()
  view.button("Pasta").props.onClick()
  view = home.render()
  assert.equal(view.cards.length, 12)
  assert.equal(view.button("home.page 1").props["aria-current"], "page")
  view.button("home.nextPage").props.onClick()
  assert.deepEqual(home.render().cards, ["recipe-13", "recipe-14"])
})

test("empty or single-page results do not show pagination", () => {
  const empty = createHome(0).render()
  assert.equal(empty.noResults, true)
  assert.equal(empty.pagination, undefined)
  const singlePage = createHome(12).render()
  assert.equal(singlePage.cards.length, 12)
  assert.equal(singlePage.pagination, undefined)
})

test("page numbers remain usable for more than five pages", () => {
  const home = createHome(121)
  let view = home.render()
  assert.ok(view.button("home.page 5"))
  assert.equal(view.button("home.page 6"), undefined)
  view.button("home.page 5").props.onClick()
  view = home.render()
  assert.ok(view.button("home.page 7"))
  assert.equal(view.button("home.page 1"), undefined)
  assert.equal(view.cards[0], "recipe-49")
})
