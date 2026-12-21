const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const test = require("node:test")
const vm = require("node:vm")
const typescript = require("typescript")

function loadRecipes(options = {}) {
  const calls = []
  const database = {}
  const storage = {}
  const firestore = {
    collection: () => ({ collection: "recipes" }),
    doc: (...args) => args.length === 1
      ? { id: "generatedRecipeId" }
      : { id: args[2], collection: args[1] },
    getDoc: async (document) => {
      calls.push(["getDoc", document.id])
      if (options.getDoc) return options.getDoc()
      return options.document ?? { exists: () => false }
    },
    getDocs: async () => options.getDocs ? options.getDocs() : { docs: options.documents ?? [] },
    writeBatch: () => ({
      set: (document, data) => calls.push(["setDoc", document.id, data, document.collection]),
      commit: async () => {
        if (options.saveError) throw options.saveError
      },
    }),
    updateDoc: async (document, recipe) => {
      calls.push(["updateDoc", document.id, recipe])
      if (options.updateError) throw options.updateError
    },
  }
  const storageSdk = {
    ref: (_storage, name) => ({ fullPath: name }),
    uploadBytes: async (ref, file, metadata) => {
      calls.push(["uploadBytes", ref.fullPath, file, metadata])
      if (options.uploadError) throw options.uploadError
    },
    getDownloadURL: async (ref) => ref.fullPath.startsWith("recipe-card-images/")
      ? "https://example.test/card-image"
      : "https://example.test/image",
  }
  const source = fs.readFileSync(path.join(__dirname, "..", "lib", "recipes.ts"), "utf8")
  const code = typescript.transpileModule(source, {
    compilerOptions: { module: typescript.ModuleKind.CommonJS, target: typescript.ScriptTarget.ES2022 },
  }).outputText
  const exports = {}
  vm.runInNewContext(code, {
    exports,
    require: (id) => {
      if (id === "firebase/firestore") return firestore
      if (id === "firebase/storage") return storageSdk
      if (id === "@/lib/firebase") return { getRecipeDatabase: () => database, getRecipeStorage: () => storage }
      return require(id)
    },
    console: { error: (...args) => calls.push(["error", ...args]) },
  })
  return { ...exports, calls }
}

const recipe = {
  title: "Test recipe",
  category: "Pasta",
  cookTime: 20,
  servings: 4,
  difficulty: "Easy",
  description: "Test",
  ingredients: [{ name: "Pasta", amount: 100, unit: "g" }],
  instructions: ["Cook"],
}

test("creates a generated recipe and uploads both images before saving", async () => {
  const api = loadRecipes()
  const image = { type: "image/png" }
  const cardImage = { type: "image/webp" }
  assert.equal(await api.createRecipe(recipe, image, cardImage, "user1"), "generatedRecipeId")
  assert.equal(api.calls[0][0], "uploadBytes")
  assert.equal(api.calls[0][1], "recipe-images/user1/generatedRecipeId")
  assert.equal(api.calls[1][0], "uploadBytes")
  assert.equal(api.calls[1][1], "recipe-card-images/user1/generatedRecipeId")
  const saved = api.calls[2][2]
  assert.equal(saved.id, "generatedRecipeId")
  assert.equal(saved.image, "https://example.test/image")
  assert.equal(saved.cardImage, "https://example.test/card-image")
  assert.equal(api.calls[3][3], "recipeIndex")
  assert.equal(api.calls[3][1], "generatedRecipeId")
})

test("requires a card image before creating or updating a legacy recipe", async () => {
  const api = loadRecipes()
  await assert.rejects(api.createRecipe(recipe, {}, null, "user1"), /card image is required/)
  await assert.rejects(api.updateRecipe("recipe_1", recipe, "/image.jpg", {}, null, "user1"), /card image is required/)
  assert.equal(api.calls.length, 0)
})

test("does not save a document when image upload fails", async () => {
  const api = loadRecipes({ uploadError: new Error("upload denied") })
  await assert.rejects(api.createRecipe(recipe, {}, {}, "user1"), /upload denied/)
  assert.equal(api.calls.some((call) => call[0] === "setDoc"), false)
})

test("reports a potentially orphaned image if saving fails", async () => {
  const api = loadRecipes({ saveError: new Error("permission denied") })
  await assert.rejects(api.createRecipe(recipe, {}, {}, "user1"), /image was uploaded/)
  assert.equal(api.calls.some((call) => call[0] === "error"), true)
})

test("updates recipe details while retaining the current image", async () => {
  const api = loadRecipes()
  const updated = await api.updateRecipe(
    "recipe_1",
    { ...recipe, title: "Updated recipe", cardImage: "/current-card-image.webp" },
    "/current-image.jpg",
    null,
    null,
    "user1",
  )
  assert.equal(updated.title, "Updated recipe")
  assert.equal(updated.image, "/current-image.jpg")
  assert.equal(updated.cardImage, "/current-card-image.webp")
  assert.equal(api.calls[0][0], "updateDoc")
  assert.equal(api.calls[0][1], "recipe_1")
})

test("saves recipe-specific tips when creating and updating recipes", async () => {
  const api = loadRecipes()
  await api.createRecipe({ ...recipe, tip: "Use fresh basil." }, {}, {}, "user1")
  assert.equal(api.calls.find((call) => call[0] === "setDoc")[2].tip, "Use fresh basil.")
  const updated = await api.updateRecipe("recipe_1", { ...recipe, tip: "Salt the pasta water.", cardImage: "/card.webp" }, "/image.jpg", null, null, "user1")
  assert.equal(updated.tip, "Salt the pasta water.")
  assert.equal(api.calls.find((call) => call[0] === "updateDoc")[2].tip, "Salt the pasta water.")
})

test("saves all manual recipe translations and returns the selected language", async () => {
  const api = loadRecipes()
  const translation = (title, ingredientName, instruction) => ({
    title,
    category: "Pasta",
    description: `${title} description`,
    tip: `${title} tip`,
    ingredients: [{ name: ingredientName, unit: "g" }],
    instructions: [instruction],
  })
  const translations = {
    en: translation("Pasta", "Noodles", "Boil the noodles."),
    de: translation("Nudeln", "Nudeln", "Die Nudeln kochen."),
    it: translation("Pasta", "Pasta", "Cuocere la pasta."),
  }
  await api.createRecipe({ ...recipe, translations }, {}, {}, "user1")
  const saved = api.calls.find((call) => call[0] === "setDoc")[2]
  assert.equal(saved.translations.de.title, "Nudeln")
  assert.equal(saved.translations.it.ingredients[0].name, "Pasta")
  assert.equal(api.getRecipeTranslation({ ...saved, image: "/image.jpg" }, "de").instructions[0], "Die Nudeln kochen.")
})

test("falls back to the original recipe text when a legacy recipe has no translations", () => {
  const api = loadRecipes()
  const localized = api.getRecipeTranslation({
    ...recipe,
    id: 1,
    image: "/image.jpg",
    tip: "Use fresh basil.",
  }, "it")
  assert.equal(localized.title, recipe.title)
  assert.equal(localized.ingredients[0].name, recipe.ingredients[0].name)
  assert.equal(localized.tip, "Use fresh basil.")
})

test("loads older recipes without a tip", async () => {
  const api = loadRecipes({ document: { exists: () => true, id: "1", data: () => ({ ...recipe, id: 1, image: "/image.jpg" }) } })
  const loaded = await api.getRecipe("1")
  assert.equal(loaded.tip, "")
  assert.equal(loaded.cardImage, undefined)
})

test("uploads a replacement image before updating the recipe", async () => {
  const api = loadRecipes()
  const image = { type: "image/png" }
  const updated = await api.updateRecipe("recipe_1", { ...recipe, cardImage: "/card.webp" }, "/current-image.jpg", image, null, "user1")
  assert.equal(api.calls[0][0], "uploadBytes")
  assert.equal(api.calls[0][1], "recipe-images/user1/generatedRecipeId")
  assert.equal(api.calls[1][0], "updateDoc")
  assert.equal(updated.image, "https://example.test/image")
})

test("replaces a recipe card image without changing the recipe image", async () => {
  const api = loadRecipes()
  const cardImage = { type: "image/webp" }
  const updated = await api.updateRecipe(
    "recipe_1",
    { ...recipe, cardImage: "/current-card-image.webp" },
    "/current-image.jpg",
    null,
    cardImage,
    "user1",
  )
  assert.equal(api.calls[0][0], "uploadBytes")
  assert.equal(api.calls[0][1], "recipe-card-images/user1/generatedRecipeId")
  assert.equal(api.calls[1][0], "updateDoc")
  assert.equal(updated.image, "/current-image.jpg")
  assert.equal(updated.cardImage, "https://example.test/card-image")
})

test("validates an update before uploading or writing", async () => {
  const api = loadRecipes()
  await assert.rejects(api.updateRecipe("recipe_1", { ...recipe, servings: 0 }, "/image.jpg", {}, null, "user1"))
  assert.equal(api.calls.length, 0)
})

test("validates a recipe before uploading", async () => {
  const api = loadRecipes()
  await assert.rejects(api.createRecipe({ ...recipe, servings: 0 }, {}, {}, "user1"))
  assert.equal(api.calls.length, 0)
})

test("loads indexed IDs and rejects mismatched recipe IDs", async () => {
  const api = loadRecipes({ documents: [{ id: "generatedRecipeId" }, { id: "1" }] })
  assert.deepEqual(Array.from(await api.getRecipeIds()), ["generatedRecipeId", "1"])
  const invalid = loadRecipes({ document: { exists: () => true, id: "1", data: () => ({ ...recipe, id: 2, image: "/image.jpg" }) } })
  await assert.rejects(invalid.getRecipe("1"), /mismatched id/)
})

test("classifies malformed documents separately from Firestore errors", async () => {
  const invalid = loadRecipes({ document: { exists: () => true, id: "bad", data: () => ({ ...recipe, id: "bad", servings: 0, image: "/image.jpg" }) } })
  await assert.rejects(invalid.getRecipe("bad"), (error) => error instanceof invalid.InvalidRecipeError)
  const failed = loadRecipes({ getDoc: () => Promise.reject(new Error("permission denied")) })
  await assert.rejects(failed.getRecipe("1"), /permission denied/)
})

test("waits for delayed reads and returns their result", async () => {
  let resolve
  const request = new Promise((done) => { resolve = done })
  const api = loadRecipes({ getDoc: () => request })
  const result = api.getRecipe("1")
  resolve({ exists: () => true, id: "1", data: () => ({ ...recipe, id: 1, image: "/image.jpg" }) })
  assert.equal((await result).id, 1)
})

test("rejects malformed document paths without calling Firestore", async () => {
  const api = loadRecipes()
  assert.equal(await api.getRecipe("not/a/document"), null)
  assert.equal(api.calls.length, 0)
})
