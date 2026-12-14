# Turning on cloud save (Firebase)

The GitHub version of Wave's Quest can keep your save in the cloud, so it follows you between your phone and computer.
It uses Firebase, Google's free app backend. The free "Spark" plan is far more than one player needs, and it never asks for a card.

Until you finish these steps, the game simply saves on each device like before. Nothing breaks.

## Before you start
Open the game you play now, go to **Status → Save & backup**, and tap **Download backup file**. Keep that file somewhere safe.

## 1. Make the Firebase project (about 3 minutes)
1. Go to https://console.firebase.google.com and sign in with your Google account.
2. **Create a project**. Name it anything, for example `waves-quest`. You can turn Google Analytics off.

## 2. Turn on Google sign-in
1. In the left menu: **Build → Authentication → Get started**.
2. **Sign-in method → Google → Enable**, pick your email as support email, **Save**.
3. **Settings → Authorized domains → Add domain**: `wave-lab192.github.io` (where GitHub Pages serves the game). `localhost` is already there for testing on your computer.

## 3. Make the database
1. **Build → Firestore Database → Create database**.
2. Location: pick one near you (for Thailand, `asia-southeast1` Singapore). This cannot be changed later.
3. Start in **production mode**.
4. Open the **Rules** tab, delete what's there, paste everything from `firebase/firestore.rules` in this repo, and press **Publish**.
   These rules mean only the signed-in owner of a save can read or write it.

## 4. Connect the game
1. Click the gear ⚙ → **Project settings**. Under **Your apps**, click the web icon `</>`, name it `Wave's Quest`, and **Register app** (skip Hosting).
2. Firebase shows a `firebaseConfig` block. Copy four values into `WQ_FIREBASE` at the top of `js/cloud.js`: `apiKey`, `authDomain`, `projectId`, `appId`.
3. Commit and push. These values are safe in a public repo: they only say *which* project to talk to. The rules from step 3 are what keep the save private.

## 5. Sign in
Open the game, go to **Status → ☁ Cloud save → Sign in with Google**. Do it on each device.

## How it keeps your save safe
- The first time a device meets the cloud, it keeps a private copy of its save on that device (`wave-quest-board-v1-precloud`).
- It always reads the cloud before writing, in one Firebase transaction. Since update 54 it **merges** the two copies instead of picking one: whatever you did on the PC and whatever you did on the iPad are both kept (Gold spent here and earned there adds up, every upgrade counts). A fresh phone with no progress simply takes the cloud save.
- A "best save" copy is kept in the cloud too, and the **Backup found** panel lets you restore it.
- Signing out leaves a full copy on the device.
