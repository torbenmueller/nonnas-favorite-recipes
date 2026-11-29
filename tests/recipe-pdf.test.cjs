const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const test = require("node:test")
const vm = require("node:vm")
const typescript = require("typescript")
const pdfMake = require("pdfmake/build/pdfmake")
const fonts = require("pdfmake/build/vfs_fonts")

const source = fs.readFileSync(path.join(__dirname, "..", "lib", "recipe-pdf.ts"), "utf8")
const code = typescript.transpileModule(source, {
  compilerOptions: { module: typescript.ModuleKind.CommonJS, target: typescript.ScriptTarget.ES2022 },
}).outputText
const api = {}
vm.runInNewContext(code, { exports: api, require })
pdfMake.addVirtualFileSystem(fonts)
const logoBytes = fs.readFileSync(path.join(__dirname, "..", "public", "images", "Nonna's Favorite Recipes Logo.png"))
const logo = `data:image/png;base64,${logoBytes.toString("base64")}`

const recipe = {
  title: "Gnocchi all'italiana",
  description: "Frische Kräuter und Käse",
  category: "Pasta",
  difficulty: "Einfach",
  cookTime: "30 Minuten",
  servings: "2 Portionen",
  ingredientsHeading: "Zutaten",
  ingredients: ["Mehl: 100 g", "Käse: 50 g"],
  instructionsHeading: "Zubereitung",
  instructions: ["Alles verrühren", "Im Ofen backen"],
  tipHeading: "Nonnas Tipp",
  tip: "Buon appetito!",
}

test("PDF includes localized recipe text and selected portions", () => {
  const document = api.createRecipePdfDocument(recipe, logo)
  const text = JSON.stringify(document)
  for (const value of Object.values(recipe).flat()) {
    assert.ok(text.includes(value), `Missing ${value}`)
  }
})

test("downloads a branded PDF using the local logo", async () => {
  const calls = []
  const mockPdf = {
    addVirtualFileSystem: () => {},
    createPdf: (definition) => {
      calls.push(definition)
      return { download: async (filename) => calls.push(filename) }
    },
  }
  const downloadApi = {}
  const logoUrls = []
  vm.runInNewContext(code, {
    exports: downloadApi,
    fetch: async (url) => {
      logoUrls.push(url)
      return { ok: true, arrayBuffer: async () => logoBytes }
    },
    btoa: (value) => Buffer.from(value, "binary").toString("base64"),
    require: (id) => {
      if (id === "pdfmake/build/pdfmake") return mockPdf
      if (id === "pdfmake/build/vfs_fonts") return { default: fonts }
      return require(id)
    },
  })

  await downloadApi.downloadRecipePdf(recipe)
  assert.equal(logoUrls[0], "/images/Nonna%27s%20Favorite%20Recipes%20Logo.png")
  assert.equal(calls[1], "Gnocchi all'italiana - Nonna's Favorite Recipes.pdf")
  await downloadApi.downloadRecipePdf({ ...recipe, title: "Minestrone / Gemüse?" })
  assert.equal(calls[3], "Minestrone - Gemüse- - Nonna's Favorite Recipes.pdf")
  await downloadApi.downloadRecipePdf({ ...recipe, title: "..." })
  assert.equal(calls[5], "Nonna's Favorite Recipes.pdf")
  const buffer = Buffer.from(await pdfMake.createPdf(calls[0]).getBuffer())
  assert.equal(buffer.subarray(0, 5).toString(), "%PDF-")
  assert.ok(buffer.toString("latin1").includes("/Subtype /Image"))
  assert.ok(buffer.toString("latin1").includes("https://nonnas-favorite-recipes.com/"))
})

test("PDF places ingredients and instructions side by side", async () => {
  const document = api.createRecipePdfDocument(recipe, logo)
  assert.equal(document.content[0].image, logo)
  assert.equal(document.footer.alignment, "center")
  assert.equal(document.footer.stack[0].text, `© ${new Date().getFullYear()} Nonna's Favorite Recipes. All rights reserved.`)
  assert.equal(document.footer.stack[1].link, "https://nonnas-favorite-recipes.com/")
  const [left, right] = document.content.find((item) => item.columns).columns
  const ingredients = left.stack[1].ul
  const instructions = right.stack[1].ol
  for (const item of [...ingredients, ...instructions]) {
    assert.ok(item.margin[3] > 0)
  }
  await pdfMake.createPdf(document).getBuffer()
  assert.ok(document.content[0]._width > 260)
  assert.equal(left.stack[0].positions[0].top, right.stack[0].positions[0].top)
  assert.ok(left.stack[0].positions[0].left < right.stack[0].positions[0].left)
})

test("logo loading failures are reported", async () => {
  const downloadApi = {}
  vm.runInNewContext(code, {
    exports: downloadApi,
    fetch: async () => ({ ok: false, status: 404 }),
    require: (id) => {
      if (id === "pdfmake/build/pdfmake") return {}
      if (id === "pdfmake/build/vfs_fonts") return { default: fonts }
      return require(id)
    },
  })
  await assert.rejects(downloadApi.downloadRecipePdf(recipe), /Could not load recipe PDF logo: 404/)
})

test("generating a PDF does not mutate recipe ingredients or instructions", async () => {
  const input = {
    ...recipe,
    ingredients: [...recipe.ingredients],
    instructions: [...recipe.instructions],
  }
  const original = structuredClone(input)

  await pdfMake.createPdf(api.createRecipePdfDocument(input, logo)).getBuffer()
  for (const key of ["ingredients", "instructions"]) {
    assert.ok(input[key].every((item) => typeof item === "string"), `${key} must remain strings`)
    assert.deepEqual(input[key], original[key])
  }
})

test("long columns flow across pages before the tip", async () => {
  for (const field of ["ingredients", "instructions"]) {
    const document = api.createRecipePdfDocument({
      ...recipe,
      [field]: Array.from({ length: 100 }, (_, i) => `Schritt ${i + 1}: ${recipe.description}`),
    }, logo)
    const buffer = Buffer.from(await pdfMake.createPdf(document).getBuffer())
    assert.equal(buffer.subarray(0, 5).toString(), "%PDF-")
    assert.ok((buffer.toString("latin1").match(/\/Type\s*\/Page\b/g) ?? []).length > 1)
    const columns = document.content.find((item) => item.columns).columns
    const items = field === "ingredients" ? columns[0].stack[1].ul : columns[1].stack[1].ol
    const lastPosition = items.at(-1).positions[0]
    const tipPosition = document.content.find((item) => item.text === recipe.tipHeading).positions[0]
    assert.ok(lastPosition.pageNumber > 1)
    assert.ok(tipPosition.pageNumber > lastPosition.pageNumber ||
      (tipPosition.pageNumber === lastPosition.pageNumber && tipPosition.top > lastPosition.top))
  }
})
