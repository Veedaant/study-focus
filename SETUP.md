# Study Focus — setup

```bash
npm install
npm run dev
```

Everything works without setup except the **Study room** (needs Firebase) and **Google Calendar sync** (needs a Google OAuth Client ID).
Copy `.env.example` to `.env.local`, fill in the values below, then restart `npm run dev`.

## 1. Firebase (Study room) — free

1. Go to https://console.firebase.google.com and **Add project** (Google Analytics not needed).
2. In the project, click the **</>** (Web) icon to register a web app. Copy the values from the `firebaseConfig` it shows:
   - `apiKey` → `VITE_FIREBASE_API_KEY`
   - `authDomain` → `VITE_FIREBASE_AUTH_DOMAIN`
   - `projectId` → `VITE_FIREBASE_PROJECT_ID`
   - `appId` → `VITE_FIREBASE_APP_ID`
3. Left menu → **Build → Firestore Database → Create database** (any region, start in production mode).
4. Open the **Rules** tab, paste this and **Publish**:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /rooms/{roomId} {
      allow read, write: if true;
      match /{sub=**} {
        allow read, write: if true;
      }
    }
  }
}
```

These rules let anyone with a room link read and write that room. That is fine for studying with friends, but don't put private information in room chat.

## 2. Google Calendar (Planner)

1. Go to https://console.cloud.google.com, create (or pick) a project.
2. **APIs & Services → Library** → search **Google Calendar API** → **Enable**.
3. **APIs & Services → OAuth consent screen**: choose **External**, fill in an app name and your email, and add yourself under **Test users**.
4. **APIs & Services → Credentials → Create credentials → OAuth client ID**:
   - Application type: **Web application**
   - Authorized JavaScript origins: `http://localhost:5173` (add your real domain later when you deploy)
5. Copy the **Client ID** into `VITE_GOOGLE_CLIENT_ID`.

While the app is in "Testing" mode on the consent screen, only the test users you added can connect.
