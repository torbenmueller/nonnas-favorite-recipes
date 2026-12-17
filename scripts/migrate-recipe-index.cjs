const { loadEnvConfig } = require("@next/env")
const { initializeApp } = require("firebase/app")
const { getAuth, signInWithEmailAndPassword, signOut } = require("firebase/auth")
const { collection, doc, getDocs, getFirestore, terminate, writeBatch } = require("firebase/firestore")

loadEnvConfig(process.cwd())

async function main() {
  const email = process.env.FIREBASE_ADMIN_EMAIL
  const password = process.env.FIREBASE_ADMIN_PASSWORD
  if (!email || !password) throw new Error("Set FIREBASE_ADMIN_EMAIL and FIREBASE_ADMIN_PASSWORD for this command.")

  const app = initializeApp({
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  })
  const auth = getAuth(app)
  const db = getFirestore(app)
  try {
    await signInWithEmailAndPassword(auth, email, password)
    const snapshot = await getDocs(collection(db, "recipes"))
    const ids = snapshot.docs.map((item) => item.id).filter((id) => {
      if (/^[A-Za-z0-9_-]{1,128}$/.test(id)) return true
      console.error(`Skipping inaccessible recipe document ID: ${id}`)
      return false
    })
    for (let offset = 0; offset < ids.length; offset += 15) {
      const batch = writeBatch(db)
      for (const id of ids.slice(offset, offset + 15)) {
        batch.set(doc(db, "recipeIndex", id), {})
      }
      await batch.commit()
      console.log(`Indexed ${Math.min(offset + 15, ids.length)} of ${ids.length} recipes.`)
    }
    console.log(`Recipe index migration finished: ${ids.length} recipes indexed.`)
  } finally {
    try {
      await signOut(auth)
    } finally {
      await terminate(db)
    }
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error("Recipe index migration failed:", error)
    process.exitCode = 1
  })
}

module.exports = { main }
