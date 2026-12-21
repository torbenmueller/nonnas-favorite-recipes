import { z } from "zod"
import { collection, doc, getDoc, getDocs, updateDoc, writeBatch } from "firebase/firestore"
import { getDownloadURL, ref, uploadBytes } from "firebase/storage"
import { getRecipeDatabase, getRecipeStorage } from "@/lib/firebase"
import type { Language } from "@/lib/i18n"

const localizedRecipeContentSchema = z.object({
  title: z.string().min(1),
  category: z.string().min(1),
  description: z.string(),
  tip: z.string().max(1000),
  ingredients: z.array(z.object({
    name: z.string().min(1),
    unit: z.string(),
  })),
  instructions: z.array(z.string()),
})

const recipeSchema = z.object({
  id: z.union([z.number().int().positive(), z.string().regex(/^[A-Za-z0-9_-]+$/)]),
  title: z.string().min(1),
  category: z.string().min(1),
  image: z.string().min(1),
  cardImage: z.string().min(1).optional(),
  cookTime: z.number().nonnegative(),
  servings: z.number().positive(),
  difficulty: z.string().min(1),
  description: z.string(),
  tip: z.string().max(1000).default(""),
  ingredients: z.array(z.object({
    name: z.string().min(1),
    amount: z.number().nonnegative(),
    unit: z.string(),
  })),
  instructions: z.array(z.string()),
  translations: z.object({
    en: localizedRecipeContentSchema,
    de: localizedRecipeContentSchema,
    it: localizedRecipeContentSchema,
  }).optional(),
})

export type Recipe = z.infer<typeof recipeSchema>
export type RecipeTranslation = z.infer<typeof localizedRecipeContentSchema>

export class InvalidRecipeError extends Error {}

export function getRecipeTranslation(recipe: Recipe, language: Language): RecipeTranslation {
  const translation = recipe.translations?.[language]

  return {
    title: translation?.title ?? recipe.title,
    category: translation?.category ?? recipe.category,
    description: translation?.description ?? recipe.description,
    tip: translation?.tip ?? recipe.tip,
    ingredients: recipe.ingredients.map((ingredient, index) => ({
      name: translation?.ingredients[index]?.name ?? ingredient.name,
      unit: translation?.ingredients[index]?.unit ?? ingredient.unit,
    })),
    instructions: translation?.instructions ?? recipe.instructions,
  }
}

function parseRecipe(documentId: string, data: unknown): Recipe {
  const result = recipeSchema.safeParse(data)
  if (!result.success) {
    throw new InvalidRecipeError(`Recipe document ${documentId} is invalid`, { cause: result.error })
  }
  const recipe = result.data
  if (String(recipe.id) !== documentId) {
    throw new InvalidRecipeError(`Recipe document ${documentId} has a mismatched id`)
  }
  return recipe
}

export function sortRecipes(recipes: Recipe[]): Recipe[] {
  return recipes.sort((a, b) => {
    if (typeof a.id === "number" && typeof b.id === "number") return a.id - b.id
    if (typeof a.id === "number") return -1
    if (typeof b.id === "number") return 1
    return a.title.localeCompare(b.title)
  })
}

export async function getRecipeIds(): Promise<string[]> {
  const snapshot = await getDocs(collection(getRecipeDatabase(), "recipeIndex"))
  return snapshot.docs.map((item) => item.id)
}

export async function getRecipe(id: string): Promise<Recipe | null> {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) return null
  const snapshot = await getDoc(doc(getRecipeDatabase(), "recipes", id))
  return snapshot.exists() ? parseRecipe(snapshot.id, snapshot.data()) : null
}

export async function createRecipe(data: Omit<Recipe, "id" | "image">, image: File, cardImage: File, userId: string): Promise<string> {
  if (!cardImage) throw new Error("A recipe card image is required")
  const document = doc(collection(getRecipeDatabase(), "recipes"))
  const imageRef = ref(getRecipeStorage(), `recipe-images/${userId}/${document.id}`)
  const recipe = recipeSchema.parse({ ...data, id: document.id, image: "pending" })
  await uploadBytes(imageRef, image, { contentType: image.type })
  let cardImageRef: ReturnType<typeof ref> | undefined
  try {
    recipe.image = await getDownloadURL(imageRef)
    const cardImageDocument = doc(collection(getRecipeDatabase(), "recipe-card-images"))
    cardImageRef = ref(getRecipeStorage(), `recipe-card-images/${userId}/${cardImageDocument.id}`)
    await uploadBytes(cardImageRef, cardImage, { contentType: cardImage.type })
    recipe.cardImage = await getDownloadURL(cardImageRef)
    const batch = writeBatch(getRecipeDatabase())
    batch.set(document, recipe)
    batch.set(doc(getRecipeDatabase(), "recipeIndex", document.id), {})
    await batch.commit()
  } catch (error) {
    console.error("Recipe save failed after image upload; the uploaded image(s) may need removal in Firebase Storage:", imageRef.fullPath, cardImageRef?.fullPath, error)
    throw new Error("The recipe could not be saved after the image was uploaded. Check Firebase permissions and remove any unused image(s) in Storage before retrying.", { cause: error })
  }
  return document.id
}

export async function updateRecipe(
  id: string,
  data: Omit<Recipe, "id" | "image">,
  currentImage: string,
  image: File | null,
  cardImage: File | null,
  userId: string,
): Promise<Recipe> {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) {
    throw new Error("Invalid recipe id")
  }

  const document = doc(getRecipeDatabase(), "recipes", id)
  const recipe = recipeSchema.parse({ ...data, id, image: currentImage })
  if (!recipe.cardImage && !cardImage) throw new Error("A recipe card image is required")
  let uploadedImageRef: ReturnType<typeof ref> | undefined
  let uploadedCardImageRef: ReturnType<typeof ref> | undefined

  try {
    if (image) {
      const imageDocument = doc(collection(getRecipeDatabase(), "recipe-images"))
      const imageRef = ref(getRecipeStorage(), `recipe-images/${userId}/${imageDocument.id}`)
      await uploadBytes(imageRef, image, { contentType: image.type })
      uploadedImageRef = imageRef
      recipe.image = await getDownloadURL(imageRef)
    }
    if (cardImage) {
      const cardImageDocument = doc(collection(getRecipeDatabase(), "recipe-card-images"))
      const cardImageRef = ref(getRecipeStorage(), `recipe-card-images/${userId}/${cardImageDocument.id}`)
      await uploadBytes(cardImageRef, cardImage, { contentType: cardImage.type })
      uploadedCardImageRef = cardImageRef
      recipe.cardImage = await getDownloadURL(cardImageRef)
    }
    await updateDoc(document, recipe)
  } catch (error) {
    if (uploadedImageRef || uploadedCardImageRef) {
      console.error("Recipe update failed after image upload; the uploaded image(s) may need removal in Firebase Storage:", uploadedImageRef?.fullPath, uploadedCardImageRef?.fullPath, error)
      throw new Error("The recipe could not be updated after the image was uploaded. Check Firebase permissions and remove any unused image(s) in Storage before retrying.", { cause: error })
    }
    throw error
  }

  return recipe
}
