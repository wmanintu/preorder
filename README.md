# Preorder

Food pre-order app for friends. Vue 3 + Vite + Tailwind CSS 4 + shadcn-vue + Firebase (free Spark plan).

## Run locally

Use two terminals in this folder. On Windows, type `npm.cmd` / `firebase.cmd` if
PowerShell says "running scripts is disabled on this system".

```powershell
npm.cmd run emulators   # Firebase Auth + Firestore emulators, UI at http://127.0.0.1:4000
```

```powershell
npm.cmd run dev         # the app at http://localhost:5173
```

`npm run dev` talks to the local emulators (see `.env.development`), never to the real
project. Emulator data is saved to `emulator-data/` when you stop the emulators with Ctrl+C.

Mock friends, menus and orders (safe to run again, ids start with `mock-`):

```powershell
npm.cmd run seed               # add to the local emulators
npm.cmd run seed:remove        # take out again
npm.cmd run seed:live          # add the public ones to the REAL database (uses your firebase login)
npm.cmd run seed:live:remove   # take out again
```

The same two live commands can run on GitHub, under Actions > Mock data > Run workflow. That needs the
`FIREBASE_SERVICE_ACCOUNT` key's account to also have the Cloud Datastore User role.

Test accounts in the emulator (local only, password `emu-test-7391`):
`tester@example.test` ("Test Friend", owns most mock menus) and `friend2@example.test` ("Bee").

## Notes

- Prices are in THB (`VITE_CURRENCY` in `.env`).
- Private menus: the invite code lives in `menuSecrets/{menuId}` (owner-only). Opening
  `/join/{menuId}?code=...` creates `menus/{menuId}/members/{uid}`, and the rules check the code.
  "New link" changes the code; people who already joined stay members.
- Listing joined menus uses a collection group query on `members.uid`; the index for it is in
  `firestore.indexes.json` and is deployed with `npm run deploy`.
- Profile pictures are cropped and shrunk in the browser and stored in `users/{uid}.photoData`
  (no Firebase Storage, which would need the paid plan).
- Alerts (`src/services/notifier.js`) are in-app toasts, plus optional desktop notifications
  (Profile page) while the app is open in a tab. Alerts when the app is closed would need
  Cloud Messaging + Functions (paid plan).
- The look is [shadcn-vue](https://www.shadcn-vue.com) in plain JavaScript, set up in `components.json`.
  Add another component with `npx.cmd shadcn-vue@latest add <name>`. Buttons, inputs and menu rows here are
  changed to be finger-sized (44px) on phones, so don't let the CLI overwrite the existing ones.

Tip: to be signed in as two people at once, open the app at `http://localhost:5173`
and at `http://friend.localhost:5173`. Each address keeps its own sign-in.

## Deploy

```powershell
npm.cmd run deploy      # builds, then deploys Hosting + Firestore rules
```

Before the first deploy, in the Firebase console: enable Authentication (Google and
Email/Password providers) and create the Firestore database.

## Layout

- `src/firebase.js` - Firebase setup and emulator connection
- `src/stores/auth.js` - sign-in state (Pinia)
- `src/router/index.js` - pages and the signed-in guard
- `src/views/` - pages
- `src/components/` - shared pieces of the app; `src/components/ui/` - shadcn-vue components
- `src/style.css` - the look (yellow and ink, square boxes, hard shadows) and theme colors for light and dark (CSS variables)
- `firestore.rules` - who can read and write what, including the order deadline
