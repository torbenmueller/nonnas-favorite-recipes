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

const categories = {}
vm.runInNewContext(compile("lib", "recipe-categories.ts"), { exports: categories })

function createForm(recipe, language = "en") {
  const state = []
  let hook = 0
  let saved
  let savedCardImage
  const api = {}
  vm.runInNewContext(compile("components", "recipe-form.tsx"), {
    exports: api,
    console,
    require: (id) => {
      if (id === "react/jsx-runtime") return {
        jsx: (type, props, key) => ({ type, props, key }),
        jsxs: (type, props, key) => ({ type, props, key }),
      }
      if (id === "react") return {
        useState: (initial) => {
          const index = hook++
          if (!(index in state)) state[index] = typeof initial === "function" ? initial() : initial
          return [state[index], (value) => {
            state[index] = typeof value === "function" ? value(state[index]) : value
          }]
        },
      }
      if (id === "@/lib/recipe-categories") return categories
      if (id === "@/lib/i18n") return {
        useLanguage: () => ({ language, t: (key) => key }),
        translateIngredientUnit: (unit) => unit,
      }
      return new Proxy({}, { get: (_target, name) => String(name) })
    },
  })

  function render() {
    hook = 0
    const form = api.RecipeForm({
      recipe,
      submitLabel: "save",
      savingLabel: "saving",
      errorMessage: "error",
      onSave: async (data, _image, cardImage) => {
        saved = data
        savedCardImage = cardImage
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
    walk(form)
    return { form, nodes, selector: nodes.find((node) => node.props.id === "recipe-category") }
  }
  return { render, saved: () => saved, savedCardImage: () => savedCardImage }
}

function recipeWithCategory(category) {
  const localized = (name) => ({
    title: "Title",
    category: name,
    description: "Description",
    tip: "Tip",
    ingredients: [{ name: "Flour", unit: "g" }],
    instructions: ["Mix"],
  })
  return {
    id: "recipe-1",
    title: "Title",
    category,
    image: "/image.jpg",
    cardImage: "/card-image.webp",
    cookTime: 10,
    servings: 2,
    difficulty: "Easy",
    description: "Description",
    tip: "Tip",
    ingredients: [{ name: "Flour", unit: "g", amount: 100 }],
    instructions: ["Mix"],
    translations: {
      en: localized(category),
      de: localized("Bisherige Kategorie"),
      it: localized("Categoria precedente"),
    },
  }
}

test("category selection uses shared choices and updates all translations", async () => {
  const form = createForm(recipeWithCategory("Pasta"), "de")
  let view = form.render()
  assert.equal(view.selector.props.value, "Pasta")
  assert.ok(view.nodes.some((node) => node.type === "option" &&
    node.props.value === "Desserts" && node.props.children === "Desserts"))
  assert.ok(view.nodes.some((node) => node.type === "option" &&
    node.props.value === "Soups" && node.props.children === "Suppen"))
  view.selector.props.onChange({ target: { value: "Soups" } })
  view = form.render()
  assert.equal(view.selector.props.value, "Soups")
  await view.form.props.onSubmit({ preventDefault() {} })
  assert.equal(form.saved().category, "Soups")
  assert.equal(form.saved().translations.en.category, "Soups")
  assert.equal(form.saved().translations.de.category, "Suppen")
  assert.equal(form.saved().translations.it.category, "Zuppe")
})

test("editing preserves an existing category and translations until changed", async () => {
  for (const category of ["Pasta", "Legacy category"]) {
    const recipe = recipeWithCategory(category)
    recipe.translations.en.category = "Previous English category"
    const form = createForm(recipe)
    const view = form.render()
    assert.equal(view.selector.props.value, category)
    await view.form.props.onSubmit({ preventDefault() {} })
    assert.equal(form.saved().category, category)
    assert.equal(form.saved().translations.en.category, "Previous English category")
    assert.equal(form.saved().translations.de.category, "Bisherige Kategorie")
    assert.equal(form.saved().translations.it.category, "Categoria precedente")
    view.selector.props.onChange({ target: { value: "Desserts" } })
    const changed = form.render()
    await changed.form.props.onSubmit({ preventDefault() {} })
    assert.equal(form.saved().category, "Desserts")
    assert.equal(form.saved().translations.it.category, "Dolci")
  }
})

test("new recipes must select an existing category", async () => {
  const form = createForm(undefined)
  let view = form.render()
  assert.equal(view.selector.props.value, "")
  assert.equal(view.selector.props.required, true)
  view.selector.props.onChange({ target: { value: "Not a category" } })
  view = form.render()
  assert.equal(view.selector.props.value, "")
  assert.ok(view.nodes.some((node) => node.props.role === "alert" &&
    node.props.children === "form.validationError"))
  await view.form.props.onSubmit({ preventDefault() {} })
  assert.equal(form.saved(), undefined)
})

test("a missing canonical category cannot be saved even with translated categories", async () => {
  const recipe = recipeWithCategory("")
  recipe.translations.en.category = "Previous English category"
  const form = createForm(recipe)
  await form.render().form.props.onSubmit({ preventDefault() {} })
  assert.equal(form.saved(), undefined)
})

test("saves a separate card image smaller than one MiB", async () => {
  const form = createForm(recipeWithCategory("Pasta"))
  let view = form.render()
  const image = { type: "image/webp", size: 1024 * 1024 - 1 }
  view.nodes.find((node) => node.props.id === "recipe-card-image").props.onChange({
    target: { files: [image] },
  })
  view = form.render()
  await view.form.props.onSubmit({ preventDefault() {} })
  assert.equal(form.savedCardImage(), image)
})

test("rejects card images at or above one MiB", async () => {
  for (const size of [1024 * 1024, 1024 * 1024 + 1]) {
    const form = createForm(recipeWithCategory("Pasta"))
    let view = form.render()
    view.nodes.find((node) => node.props.id === "recipe-card-image").props.onChange({
      target: { files: [{ type: "image/webp", size }] },
    })
    view = form.render()
    await view.form.props.onSubmit({ preventDefault() {} })
    view = form.render()
    assert.equal(form.saved(), undefined)
    assert.ok(view.nodes.some((node) => node.props.role === "alert" &&
      node.props.children === "form.cardImageError"))
  }
})

test("requires a card image for a legacy recipe but not an existing card image", async () => {
  const recipe = recipeWithCategory("Pasta")
  delete recipe.cardImage
  const form = createForm(recipe)
  let view = form.render()
  assert.equal(view.nodes.find((node) => node.props.id === "recipe-card-image").props.required, true)
  await view.form.props.onSubmit({ preventDefault() {} })
  view = form.render()
  assert.equal(form.saved(), undefined)
  assert.ok(view.nodes.some((node) => node.props.role === "alert" &&
    node.props.children === "form.chooseCardImage"))
  const image = { type: "image/webp", size: 1000 }
  view.nodes.find((node) => node.props.id === "recipe-card-image").props.onChange({
    target: { files: [image] },
  })
  await form.render().form.props.onSubmit({ preventDefault() {} })
  assert.equal(form.savedCardImage(), image)
  assert.equal(createForm(recipeWithCategory("Pasta")).render().nodes.find(
    (node) => node.props.id === "recipe-card-image").props.required, false)
  assert.equal(createForm(undefined).render().nodes.find(
    (node) => node.props.id === "recipe-card-image").props.required, true)
})
