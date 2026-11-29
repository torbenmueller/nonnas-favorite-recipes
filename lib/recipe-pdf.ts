import type { TDocumentDefinitions } from "pdfmake/interfaces"

interface RecipePdfData {
  title: string
  description: string
  category: string
  difficulty: string
  cookTime: string
  servings: string
  ingredientsHeading: string
  ingredients: string[]
  instructionsHeading: string
  instructions: string[]
  tipHeading: string
  tip: string
}

export function createRecipePdfDocument(recipe: RecipePdfData, logo: string): TDocumentDefinitions {
  return {
    info: { title: recipe.title },
    pageMargins: [40, 40, 40, 70],
    footer: {
      stack: [
        { text: `© ${new Date().getFullYear()} Nonna's Favorite Recipes. All rights reserved.` },
        { text: "https://nonnas-favorite-recipes.com/", link: "https://nonnas-favorite-recipes.com/" },
      ],
      alignment: "center",
      fontSize: 9,
      margin: [40, 10, 40, 0],
    },
    content: [
      { image: logo, fit: [310, 52], margin: [0, 0, 0, 20] },
      { text: recipe.title, fontSize: 22, bold: true, margin: [0, 0, 0, 8] },
      { text: `${recipe.category} · ${recipe.difficulty} · ${recipe.cookTime} · ${recipe.servings}`, margin: [0, 0, 0, 12] },
      { text: recipe.description, margin: [0, 0, 0, 16] },
      {
        columns: [
          {
            width: "*",
            stack: [
              { text: recipe.ingredientsHeading, style: "heading" },
              { ul: recipe.ingredients.map((text) => ({ text, margin: [0, 0, 0, 6] })) },
            ],
          },
          {
            width: "*",
            stack: [
              { text: recipe.instructionsHeading, style: "heading" },
              { ol: recipe.instructions.map((text) => ({ text, margin: [0, 0, 0, 6] })) },
            ],
          },
        ],
        columnGap: 18,
        margin: [0, 0, 0, 16],
      },
      { text: recipe.tipHeading, style: "heading" },
      recipe.tip,
    ],
    styles: { heading: { fontSize: 16, bold: true, margin: [0, 0, 0, 8] } },
    defaultStyle: { fontSize: 11 },
  }
}

export async function downloadRecipePdf(recipe: RecipePdfData): Promise<void> {
  const [pdfMake, fonts, response] = await Promise.all([
    import("pdfmake/build/pdfmake"),
    import("pdfmake/build/vfs_fonts"),
    fetch("/images/Nonna%27s%20Favorite%20Recipes%20Logo.png"),
  ])
  if (!response.ok) throw new Error(`Could not load recipe PDF logo: ${response.status}`)
  const bytes = new Uint8Array(await response.arrayBuffer())
  const logo = `data:image/png;base64,${btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""))}`
  const title = recipe.title.replace(/[<>:"/\\|?*\x00-\x1f]/g, "-").trim().replace(/\.+$/, "").trim()
  const filename = title ? `${title} - Nonna's Favorite Recipes.pdf` : "Nonna's Favorite Recipes.pdf"
  pdfMake.addVirtualFileSystem(fonts.default)
  await pdfMake.createPdf(createRecipePdfDocument(recipe, logo)).download(filename)
}
