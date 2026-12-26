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

function createCardImage() {
  const api = {}
  const errors = []
  let state = null
  vm.runInNewContext(compile(["components", "ui", "card-image.tsx"]), {
    exports: api,
    console: { error: (message) => errors.push(message) },
    require: (id) => {
      if (id === "react/jsx-runtime") return {
        jsx: (type, props, key) => ({ type, props, key }),
        jsxs: (type, props, key) => ({ type, props, key }),
      }
      if (id === "react") return {
        useState: () => [state, (value) => { state = value }],
        useCallback: (callback) => callback,
      }
      if (id === "next/image") return "Image"
      if (id === "@/components/ui/skeleton") return { Skeleton: "Skeleton" }
      if (id === "@/lib/utils") return { cn: (...classes) => classes.filter(Boolean).join(" ") }
      throw new Error(`Unexpected import: ${id}`)
    },
  })
  return { render: (props) => api.CardImage(props), errors }
}

test("recipe image uses the card image on mobile and falls back to the full image", () => {
  const { render } = createCardImage()
  const withMobile = render({ src: "/full.jpg", mobileSrc: "/small.jpg", alt: "Recipe" })
  const [picture, skeleton] = withMobile.props.children
  assert.equal(skeleton, false)
  assert.equal(picture.type, "picture")
  const [source, image] = picture.props.children
  assert.equal(source.props.media, "screen and (max-width: 767px)")
  assert.equal(source.props.srcSet, "/small.jpg")
  assert.equal(image.props.src, "/full.jpg")
  assert.equal(image.props.alt, "Recipe")

  const withoutMobile = render({ src: "/full.jpg", alt: "Recipe" }).props.children[0]
  assert.equal(withoutMobile.type, "Image")
  assert.equal(withoutMobile.props.src, "/full.jpg")
})

test("recipe image skeleton clears on load or error and returns for a changed image", () => {
  const { render, errors } = createCardImage()
  const props = { src: "/full.jpg", mobileSrc: "/small.jpg", alt: "Recipe", showLoadingSkeleton: true }
  let [picture, skeleton] = render(props).props.children
  assert.equal(skeleton.type, "Skeleton")
  assert.equal(skeleton.props["aria-hidden"], "true")
  assert.match(skeleton.props.className, /motion-reduce:animate-none/)
  picture.props.children[1].props.onLoad()
  assert.equal(render(props).props.children[1], false)

  const changedProps = { ...props, mobileSrc: "/new-small.jpg" }
  ;[picture, skeleton] = render(changedProps).props.children
  assert.equal(skeleton.type, "Skeleton")
  picture.props.children[1].props.onError()
  assert.equal(render(changedProps).props.children[1], false)
  assert.deepEqual(errors, ["Could not load recipe image."])
  assert.equal(render({ ...changedProps, src: "/new-full.jpg" }).props.children[1].type, "Skeleton")
})

test("recipe metadata displays category, difficulty and cooking time together", () => {
  const api = {}
  vm.runInNewContext(compile(["components", "recipe-badges.tsx"]), {
    exports: api,
    require: (id) => {
      if (id === "react/jsx-runtime") return {
        jsx: (type, props) => ({ type, props }),
        jsxs: (type, props) => ({ type, props }),
      }
      if (id === "@/lib/i18n") return {
        useLanguage: () => ({ t: (key) => key }),
        translateDifficulty: (difficulty) => `translated ${difficulty}`,
      }
      return new Proxy({}, { get: (_target, name) => String(name) })
    },
  })

  const metadata = api.RecipeBadges({ category: "Pasta", difficulty: "Easy", cookTime: 30, className: "" })
  const [category, difficulty, time] = metadata.props.children
  assert.equal(category.props.children, "Pasta")
  assert.equal(difficulty.props.children, "translated Easy")
  assert.equal(time.props.children[1], 30)
  assert.equal(time.props.children[3], "recipe.minutes")
})

test("recipe layout keeps the footer through loading, success and failure", () => {
  const recipe = { id: "1", image: "/full.jpg", cardImage: "/small.jpg", servings: 2, ingredients: [], instructions: [] }
  const state = [null, null, false, 1, true, false, false, false]
  let hook = 0
  const api = {}
  const layout = {}
  const loading = {}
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
      if (id === "@/components/page-loading") return loading
      return components
  }
  vm.runInNewContext(compile(["components", "recipe-layout.tsx"]), { exports: layout, require: requireModule })
  vm.runInNewContext(compile(["components", "page-loading.tsx"]), { exports: loading, require: requireModule })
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
    assert.equal(nodes.filter((node) => node.type === "Footer").length, 1)
    assert.equal(nodes.filter((node) => node.type === "main").length, 1)
    if (scenario.recipe) {
      const image = nodes.find((node) => node.type === "CardImage")
      assert.equal(image.props.src, "/full.jpg")
      assert.equal(image.props.mobileSrc, "/small.jpg")
      assert.equal(image.props.showLoadingSkeleton, true)
    }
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

test("recipe and PDF use displayed rounded quantities and singular servings", async () => {
  const recipe = {
    id: "1",
    servings: 1,
    cookTime: 30,
    ingredients: [
      { name: "Flour", amount: 1.01, unit: "cup" },
      { name: "Salt", amount: 1.96, unit: "pinch" },
      { name: "Oil", amount: 0.5, unit: "cup" },
    ],
    instructions: [],
  }
  const state = [recipe, null, false, 1, false, false, false, false]
  let hook = 0
  let pdf
  const api = {}
  const i18n = {}
  const components = new Proxy({}, { get: (_target, name) => String(name) })
  vm.runInNewContext(compile(["lib", "i18n.tsx"]), {
    exports: i18n,
    require: (id) => {
      if (id === "react/jsx-runtime") return {}
      if (id === "react") return { createContext: () => ({}) }
      throw new Error(`Unexpected import: ${id}`)
    },
  })
  vm.runInNewContext(compile(["app", "recipe", "page.tsx"]), {
    exports: api,
    console,
    require: (id) => {
      if (id === "react/jsx-runtime") return {
        jsx: (type, props, key) => ({ type, props, key }),
        jsxs: (type, props, key) => ({ type, props, key }),
      }
      if (id === "react") return {
        useState: () => [state[hook++], () => {}],
        useEffect: () => {},
      }
      if (id === "next/navigation") return { useRouter: () => ({ push: () => {} }) }
      if (id === "@/lib/i18n") return {
        ...i18n,
        useLanguage: () => ({ language: "de", t: (key) => key }),
      }
      if (id === "@/lib/recipes") return { getRecipeTranslation: (item) => item }
      if (id === "@/lib/recipe-pdf") return { downloadRecipePdf: async (data) => { pdf = data } }
      return components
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
  walk(api.default())
  const metadataIndex = nodes.findIndex((node) => node.type === "RecipeBadges")
  const titleIndex = nodes.findIndex((node) => node.type === "h1")
  assert.ok(metadataIndex >= 0 && metadataIndex < titleIndex)
  assert.equal(nodes[metadataIndex].props.cookTime, 30)
  assert.ok(!nodes.some((node) => node.type === "Users"))
  for (const text of ["1 Tasse", "2 Prisen", "0.50 Tasse"]) {
    assert.ok(nodes.some((node) => node.props.children === text), text)
  }
  assert.ok(nodes.some((node) => node.type === "span" && Array.isArray(node.props.children) &&
    node.props.children[0] === 1 && node.props.children[2] === "recipe.serving"))
  const download = nodes.find((node) => node.type === "Button" && node.props["aria-label"] === "recipe.downloadPdf")
  await download.props.onClick()
  assert.deepEqual(Array.from(pdf.ingredients), ["Flour: 1 Tasse", "Salt: 2 Prisen", "Oil: 0.50 Tasse"])
})
