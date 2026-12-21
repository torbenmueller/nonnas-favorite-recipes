# Nonna's Favorite Recipes

The site uses Next.js static export and Cloud Firestore. STRATO serves the
exported files; browsers fetch recipes directly from Firestore. Administrators
can sign in and add recipes and images from the website.

## Set up Firebase

1. Create a Firebase project, register a web app, and create a Cloud Firestore
   database. Choose the database location carefully; it is separate from the
   STRATO hosting location.
2. Enable the Email/Password sign-in provider under Firebase Authentication
   and manually create an administrator user in the Firebase console.
   Authentication's enabled email/password provider can also permit public
   account creation through Firebase APIs; the app does not expose sign-up.
   The allowlist below, not the absence of a sign-up page, protects writes.
3. Set up Firebase Storage and create the default bucket. Check current Firebase
   Storage billing requirements and quotas before enabling it.
4. Set the exact administrator email addresses in the allowlists in
   `firestore.rules`, `storage.rules`, and `ADMIN_EMAILS` in
   `app/recipe/page.tsx`. Keep all three lists consistent, for example
   `['admin@example.com']`. An empty rules allowlist denies Firebase writes.
5. Publish `firestore.rules` in the Firestore **Rules** tab and
   `storage.rules` in the Storage **Rules** tab. Recipe data and images are
   publicly readable. Only signed-in users with a verified email on the
   allowlist can create recipes and upload JPEG, PNG, or WebP recipe images up
   to 5 MiB and card images smaller than 1 MiB. Verified administrators can create and edit recipe documents;
   deletes are denied in the browser, so use the Firebase console to delete
   recipes. Republish both rule sets whenever they change; uploading the website
   alone does not update them. Do not use test-mode
   rules in production.
6. Copy `.env.example` to `.env.local` and fill in the web app configuration
   values from Firebase project settings. These `NEXT_PUBLIC_` values are
   embedded in the site when it is built and are not secrets. Never put a
   service-account key in these variables or in the repository.
   Set `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` to the bucket name shown in
   Firebase Storage (without `gs://`).
7. In Firebase Authentication settings, add the production domain and any
   local development domain to **Authorized domains**. Start the app, open
   **New Recipe**, and sign in with the administrator account. If the email
   is not verified, use the verification button, open the email link, then
   sign out and back in. Firebase must be able to send verification emails.

Administrators should use strong passwords and secure their Firebase/Google
accounts. Security Rules are the access-control boundary; client-side checks
do not grant permission. Removing an email from both rules revokes its write
access after the updated rules are published.

## Adding recipes

After Firebase setup, use **New Recipe** to sign in and create recipes.
There is no need to import any initial recipes. Recipe data is stored in the
Firestore `recipes` collection; browser-created recipes use generated string
document IDs that match their `id` field.

New recipes require a separate card image smaller than 1 MiB; approximately
400 × 224 pixels is recommended. Existing recipes without a card image remain
visible without an image on their cards and require one when next edited.
Replacing an existing card image is optional.

The home page discovers recipe IDs from the `recipeIndex` collection and then
loads each recipe independently. Creating a recipe in the app writes its
index entry and recipe atomically. Before deploying a version that uses the
index, publish the updated Firestore rules and run the one-time migration
below from the project directory with a verified allowlisted administrator.
Pause recipe creation in any older version of the app until the new version is
deployed, or rerun the migration afterward:

```powershell
$credential = Get-Credential
$env:FIREBASE_ADMIN_EMAIL = $credential.UserName
$env:FIREBASE_ADMIN_PASSWORD = $credential.GetNetworkCredential().Password
try { node scripts\migrate-recipe-index.cjs } finally {
  Remove-Item Env:\FIREBASE_ADMIN_EMAIL, Env:\FIREBASE_ADMIN_PASSWORD -ErrorAction SilentlyContinue
}
```

The script uses the Firebase configuration in `.env.local` and can be rerun
after an interrupted migration. Do not save the administrator password in a
file. Recipes added directly in the Firebase console must be indexed by
rerunning the migration. When deleting a recipe in the console, also delete
its matching document in `recipeIndex`; the migration does not remove stale
entries. An incomplete index means some recipes will not appear on the home
page.

Recipe fields `title`, `category`, `image`, `cardImage`, `difficulty`, and
`description` are strings; older recipes may omit `cardImage`. `tip` is a
string of up to 1000 characters; older recipes may omit it.
`cookTime` and `servings` are numbers; `ingredients` is an array of
maps with `name` (string), `amount` (number), and `unit` (string);
`instructions` is an array of strings. New recipes also store a `translations`
map with `en`, `de`, and `it` entries for the title, category, description,
tip, ingredient names and units, and instructions. Older documents without
that map continue to display their existing fields. Images can use paths in
`public` or suitable public image URLs. Images uploaded through the form are
stored in Firebase Storage. Their download URLs are public; do not upload
private images.

Recipe reads wait for Firestore without an application timeout. Once the index
is available, a slow recipe does not prevent other recipes from appearing.
An index request that stalls still prevents discovery of recipes. Invalid or
missing recipe documents are skipped and logged to the browser console with
their document IDs; correct those documents or their index entries in Firestore.

If an image uploads but saving the recipe fails, the page reports this and
the unused image may need to be removed in the Storage console. Replacing an
image uploads a new file, leaving the previous file unused; remove it from
Storage when appropriate. Deleting a recipe in the console does not
automatically delete its image.

The recipe form offers Pasta, Risotto, Antipasti, Soups and Desserts, as defined
in `lib/recipe-categories.ts` and used by the footer links. Selecting a category
fills its translations automatically. Existing recipes retain their saved
category and translations until the category is changed, including older custom
categories.

## Develop and deploy

```powershell
npm install --legacy-peer-deps
npm run dev
npm run lint
npm run build
npm test
```

The peer-dependency flag preserves the lockfile's legacy peer-dependency
resolution; some optional dependencies have conflicting peer requirements.
The production build runs ESLint and TypeScript checks and fails on errors.
After a successful build, upload the **contents** of `out` to the document root
of the STRATO domain, including the `_next` and `images` directories. Enable
HTTPS on the domain. The build must have the Firebase environment variables
set; changing them requires rebuilding and uploading again.

Recipe links use `/recipe/?id=<id>`, so recipes added later can be opened
without rebuilding the site. A browser reload fetches the latest recipe data.
Firebase usage is subject to its quotas and pricing.

Visitors can choose English, German, or Italian from the language selector in
the header. The choice is saved in browser local storage and restored on the
next visit. New recipes require their text
to be entered in all three languages; existing recipes without translations
continue to display their original text. Legal documents remain in English.
