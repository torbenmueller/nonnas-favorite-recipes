const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const test = require("node:test")
const vm = require("node:vm")

function loadMigration(ids, failCommit = false) {
  const calls = []
  const module = { exports: {} }
  const firestore = {
    getFirestore: () => ({}),
    collection: (_db, name) => name,
    doc: (_db, collection, id) => ({ collection, id }),
    getDocs: async () => ({ docs: ids.map((id) => ({ id })) }),
    writeBatch: () => {
      const entries = []
      return {
        set: (document) => entries.push(document),
        commit: async () => {
          calls.push(["commit", entries])
          if (failCommit) throw new Error("permission denied")
        },
      }
    },
    terminate: async () => calls.push(["terminate"]),
  }
  const auth = {
    getAuth: () => ({}),
    signInWithEmailAndPassword: async () => calls.push(["signIn"]),
    signOut: async () => calls.push(["signOut"]),
  }
  const source = fs.readFileSync(path.join(__dirname, "..", "scripts", "migrate-recipe-index.cjs"), "utf8")
  vm.runInNewContext(source, {
    module,
    require: (id) => {
      if (id === "@next/env") return { loadEnvConfig: () => {} }
      if (id === "firebase/app") return { initializeApp: () => ({}) }
      if (id === "firebase/auth") return auth
      if (id === "firebase/firestore") return firestore
      throw new Error(`Unexpected module: ${id}`)
    },
    process: { cwd: () => ".", env: { FIREBASE_ADMIN_EMAIL: "admin", FIREBASE_ADMIN_PASSWORD: "password" } },
    console: { log: () => {}, error: (...args) => calls.push(["error", ...args]) },
  })
  return { main: module.exports.main, calls }
}

test("indexes existing recipes in rule-safe batches and skips inaccessible IDs", async () => {
  const api = loadMigration([...Array.from({ length: 31 }, (_, i) => `recipe-${i}`), "invalid/id"])
  await api.main()
  const batches = api.calls.filter((call) => call[0] === "commit").map((call) => call[1])
  assert.deepEqual(batches.map((batch) => batch.length), [15, 15, 1])
  assert.ok(batches.flat().every((doc) => doc.collection === "recipeIndex"))
  assert.ok(api.calls.some((call) => call[0] === "error" && call[1].includes("invalid/id")))
  assert.deepEqual(api.calls.slice(-2).map((call) => call[0]), ["signOut", "terminate"])
})

test("reports a failed migration and cleans up", async () => {
  const api = loadMigration(["recipe-1"], true)
  await assert.rejects(api.main(), /permission denied/)
  assert.deepEqual(api.calls.slice(-2).map((call) => call[0]), ["signOut", "terminate"])
})
