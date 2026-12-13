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

const jsx = {
  jsx: (type, props) => ({ type, props }),
  jsxs: (type, props) => ({ type, props }),
}

function createPage(savedLanguage, storageFails = false) {
  let saved = savedLanguage
  const attributes = new Set()
  const errors = []
  const writes = []
  let timeout
  const document = {
    documentElement: {
      lang: "en",
      setAttribute: (name) => attributes.add(name),
      hasAttribute: (name) => attributes.has(name),
      removeAttribute: (name) => attributes.delete(name),
    },
  }
  const window = {
    localStorage: {
      getItem: () => {
        if (storageFails) throw new Error("storage unavailable")
        return saved
      },
      setItem: (_key, value) => {
        if (storageFails) throw new Error("storage unavailable")
        writes.push(value)
        saved = value
      },
    },
    setTimeout: (callback) => { timeout = callback },
  }
  const console = { error: (...args) => errors.push(args) }
  const layout = {}
  vm.runInNewContext(compile("app", "layout.tsx"), {
    exports: layout,
    require: (id) => id === "react/jsx-runtime" ? jsx : {},
  })
  const html = layout.default({ children: "page" })
  const script = html.props.children[0].props.children.props.dangerouslySetInnerHTML.__html
  vm.runInNewContext(script, { document, window, console })

  const state = []
  const dependencies = []
  let hook = 0
  let effects = []
  const language = {}
  vm.runInNewContext(compile("lib", "i18n.tsx"), {
    exports: language,
    document,
    window,
    console,
    require: (id) => {
      if (id === "react/jsx-runtime") return jsx
      if (id === "react") return {
        createContext: () => ({ Provider: "Provider" }),
        useState: (initial) => {
          const index = hook++
          if (!(index in state)) state[index] = initial
          return [state[index], (value) => { state[index] = value }]
        },
        useEffect: (effect, deps) => {
          const index = hook++
          if (!dependencies[index] || deps.some((value, i) => value !== dependencies[index][i])) {
            effects.push(effect)
            dependencies[index] = deps
          }
        },
      }
      throw new Error(`Unexpected import: ${id}`)
    },
  })
  function render() {
    hook = 0
    effects = []
    return language.LanguageProvider({ children: "page" })
  }
  return {
    render,
    translateIngredientUnit: language.translateIngredientUnit,
    flushEffects: () => effects.forEach((effect) => effect()),
    pending: () => attributes.has("data-language-pending"),
    saved: () => saved,
    document,
    errors,
    writes,
    timeout: () => timeout(),
  }
}

test("Italian whole units use gender-independent singular and plural forms", () => {
  const { translateIngredientUnit } = createPage(null)
  assert.equal(translateIngredientUnit("whole", "it", 1), "pezzo")
  assert.equal(translateIngredientUnit("whole", "it", 2), "pezzi")
  assert.equal(translateIngredientUnit("whole", "de", 2), "Stück")
  assert.equal(translateIngredientUnit("custom unit", "it", 2), "custom unit")
})

test("serving labels, image descriptions and legal loading are translated in all languages", () => {
  for (const [language, serving, servings, flag, family, loading] of [
    ["en", "serving", "servings", "Italian flag", "Italian family", "Loading page..."],
    ["de", "Portion", "Portionen", "Italienische Flagge", "Italienische Familie", "Seite wird geladen..."],
    ["it", "porzione", "porzioni", "Bandiera italiana", "Famiglia italiana", "Caricamento della pagina..."],
  ]) {
    const page = createPage(language)
    page.render()
    page.flushEffects()
    const { t } = page.render().props.value
    assert.equal(t("home.serving"), serving)
    assert.equal(t("home.servings"), servings)
    assert.equal(t("home.italianFlag"), flag)
    assert.equal(t("home.italianFamily"), family)
    assert.equal(t("legal.loading"), loading)
  }
})

test("saved German and Italian are restored before the page is revealed", () => {
  for (const savedLanguage of ["de", "it"]) {
    const page = createPage(savedLanguage)
    assert.equal(page.pending(), true)
    let view = page.render()
    assert.equal(view.props.value.language, "en")
    page.flushEffects()
    assert.equal(page.pending(), true)
    assert.equal(page.saved(), savedLanguage)
    view = page.render()
    assert.equal(view.props.value.language, savedLanguage)
    page.flushEffects()
    assert.equal(page.pending(), false)
    assert.equal(page.document.documentElement.lang, savedLanguage)
    assert.equal(page.writes.length, 0)

    view.props.value.setLanguage("en")
    page.render()
    page.flushEffects()
    assert.equal(page.saved(), "en")
    assert.equal(createPage(page.saved()).pending(), false)
  }
})

test("the default language is not saved until a visitor changes the language", () => {
  const page = createPage(null)
  let view = page.render()
  page.flushEffects()
  view = page.render()
  page.flushEffects()
  assert.equal(page.saved(), null)
  assert.equal(page.writes.length, 0)

  view.props.value.setLanguage("de")
  view = page.render()
  page.flushEffects()
  assert.equal(view.props.value.language, "de")
  assert.equal(page.saved(), "de")
  assert.deepEqual(page.writes, ["de"])
  assert.equal(createPage(page.saved()).pending(), true)
})

test("missing, invalid, or inaccessible storage does not hide the page", () => {
  for (const savedLanguage of [null, "en", "invalid"]) {
    const page = createPage(savedLanguage)
    assert.equal(page.pending(), false)
    page.render()
    page.flushEffects()
    assert.equal(page.render().props.value.language, "en")
    page.flushEffects()
    assert.equal(page.saved(), savedLanguage)
    assert.equal(page.writes.length, 0)
  }
  const page = createPage(null, true)
  assert.equal(page.pending(), false)
  page.render()
  page.flushEffects()
  assert.equal(page.render().props.value.language, "en")
  page.flushEffects()
  assert.ok(page.errors.length > 0)
  page.render().props.value.setLanguage("it")
  assert.equal(page.render().props.value.language, "it")
  assert.ok(page.errors.some(([message]) => message === "Could not save the selected language:"))
})

test("a failed initialization eventually reveals the page", () => {
  const page = createPage("de")
  assert.equal(page.pending(), true)
  page.timeout()
  assert.equal(page.pending(), false)
  assert.ok(page.errors.length > 0)
})
