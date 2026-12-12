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

function createHome(recipeCount, loading = false, servings = 2, category = null) {
  const recipes = Array.from({ length: recipeCount }, (_, index) => ({
    id: `recipe-${index + 1}`,
    title: `Recipe ${String(index + 1).padStart(2, "0")}`,
    category: category ?? (index < 14 ? "Pasta" : "Soup"),
    difficulty: "Easy",
    image: "/recipe.jpg",
    cookTime: 10,
    servings,
    description: "Description",
  }))
  const state = ["All", "", loading ? [] : recipes, loading, false, 1]
  let navigating = false
  let destination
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
        useTransition: () => [navigating, (callback) => { navigating = true; callback() }],
      }
      if (id === "next/link" || id === "next/image") return { default: id }
      if (id === "next/navigation") return { useRouter: () => ({ push: (href) => { destination = href } }) }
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
      nodes,
      cards: nodes.filter((node) => node.type === "Card" && String(node.key).startsWith("recipe-")).map((node) => node.key),
      skeletons: nodes.filter((node) => node.type === "Card" && String(node.key).startsWith("skeleton-")),
      loadingStatus: nodes.find((node) => node.props.role === "status" && node.props.children === "home.loading"),
      recipeLoading: nodes.find((node) => node.type === "RecipeLoading"),
      recipeLink: nodes.find((node) => node.type === "next/link" && String(node.props.href).startsWith("/recipe/?id=")),
      loadError: nodes.some((node) => node.props.role === "alert" && node.props.children === "home.loadError"),
      button: (label) => nodes.find((node) => node.type === "Button" && (node.props["aria-label"] === label || node.props.children === label)),
      header: nodes.find((node) => node.type === "Header"),
      footer: nodes.find((node) => node.type === "Footer"),
      randomButton: nodes.find((node) => node.type === "Button" && Array.isArray(node.props.children) && node.props.children.includes("home.random")),
      searchInput: nodes.find((node) => node.type === "Input"),
      newsletterEmail: nodes.find((node) => node.type === "input" && node.props.name === "EMAIL"),
      newsletterConsent: nodes.find((node) => node.type === "input" && node.props.type === "checkbox"),
      categorySelect: nodes.find((node) => node.type === "Select"),
      pagination: nodes.find((node) => node.type === "Pagination"),
      noResults: nodes.some((node) => node.type === "p" && node.props.children === "home.noResults"),
    }
  }
  return {
    render,
    getScrolls: () => scrolls,
    getDestination: () => destination,
    finishLoading: (failed = false) => {
      state[2] = failed ? [] : recipes
      state[3] = false
      state[4] = failed
    },
  }
}

test("the dessert category selected from the footer shows dessert recipes", () => {
  const home = createHome(1, false, 2, "Desserts")
  home.render().footer.props.onCategorySelect("Desserts")
  const view = home.render()
  assert.deepEqual(view.cards, ["recipe-1"])
  assert.equal(view.noResults, false)
})

test("recipe cards use the correct serving label and translated image descriptions", () => {
  for (const [servings, label] of [[1, "home.serving"], [2, "home.servings"]]) {
    const { nodes } = createHome(1, false, servings).render()
    assert.ok(nodes.some((node) => node.type === "span" &&
      Array.isArray(node.props.children) && node.props.children[0] === servings && node.props.children[2] === label))
    assert.ok(nodes.some((node) => node.props.src === "/images/it.svg" && node.props.alt === "home.italianFlag"))
    assert.ok(nodes.some((node) => node.props.src === "/images/italian_family.jpg" && node.props.alt === "home.italianFamily"))
  }
})

test("newsletter validation sets and clears translated messages", () => {
  const { newsletterEmail, newsletterConsent } = createHome(0).render()
  let message
  const input = {
    validity: { valueMissing: true },
    setCustomValidity: (value) => { message = value },
  }
  newsletterEmail.props.onInvalid({ currentTarget: input })
  assert.equal(message, "footer.emailRequired")
  input.validity.valueMissing = false
  newsletterEmail.props.onInvalid({ currentTarget: input })
  assert.equal(message, "footer.emailInvalid")
  newsletterEmail.props.onInput({ currentTarget: input })
  assert.equal(message, "")
  newsletterConsent.props.onInvalid({ currentTarget: input })
  assert.equal(message, "footer.consentRequired")
  newsletterConsent.props.onChange({ currentTarget: input })
  assert.equal(message, "")
})

test("navigating to a recipe immediately shows the recipe loading screen", () => {
  const home = createHome(1)
  const view = home.render()
  assert.equal(view.recipeLoading, undefined)
  assert.equal(view.recipeLink.props.href, "/recipe/?id=recipe-1")
  let prevented = false
  view.recipeLink.props.onClick({ button: 0, preventDefault: () => { prevented = true } })
  assert.equal(prevented, true)
  assert.equal(home.getDestination(), "/recipe/?id=recipe-1")
  assert.ok(home.render().recipeLoading)
})

test("the random recipe button immediately opens a recipe with the same loading screen", () => {
  const home = createHome(1)
  const view = home.render()
  view.randomButton.props.onClick()
  assert.equal(home.getDestination(), "/recipe/?id=recipe-1")
  assert.ok(home.render().recipeLoading)
  assert.equal(createHome(0).render().randomButton, undefined)
})

test("modified recipe link clicks do not replace the current page", () => {
  for (const event of [{ button: 1 }, { button: 0, ctrlKey: true }, { button: 0, metaKey: true }, { button: 0, shiftKey: true }, { button: 0, altKey: true }, { button: 0, defaultPrevented: true }]) {
    const home = createHome(1)
    home.render().recipeLink.props.onClick(event)
    assert.equal(home.render().recipeLoading, undefined)
  }
})

test("recipe card placeholders are replaced by results or an error after loading", () => {
  for (const failed of [false, true]) {
    const home = createHome(3, true)
    let view = home.render()
    assert.equal(view.skeletons.length, 12)
    assert.ok(view.skeletons.every((card) => card.props["aria-hidden"] === "true"))
    assert.ok(view.loadingStatus)
    assert.equal(view.noResults, false)

    home.finishLoading(failed)
    view = home.render()
    assert.equal(view.skeletons.length, 0)
    assert.equal(view.loadingStatus, undefined)
    assert.equal(view.cards.length, failed ? 0 : 3)
    assert.equal(view.loadError, failed)
    assert.equal(view.noResults, false)
  }
})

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
  view.searchInput.props.onChange({ target: { value: "Recipe 01" } })
  view = home.render()
  assert.deepEqual(view.cards, ["recipe-1"])
  assert.equal(view.pagination, undefined)
  assert.equal(view.noResults, false)

  view.searchInput.props.onChange({ target: { value: "" } })
  view = home.render()
  view.categorySelect.props.onValueChange("Pasta")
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
