# Firebase Setup (100% besplatni Spark plan)

Kompletno uputstvo za podešavanje Firebase projekta za eVodnik.

## 1. Kreiranje Firebase projekta

1. Idi na [Firebase Console](https://console.firebase.google.com/)
2. Klikni **"Add project"** i unesi naziv (npr. `evodnik`)
3. Opciono isključi Google Analytics
4. Registruj Web App (`</>`) i kopiraj `firebaseConfig` vrednosti u `.env`

## 2. Environment promenljive (`.env`)

```env
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=evodnik-xxx.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=evodnik-xxx
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abcdef
```

> ℹ️ `VITE_FIREBASE_STORAGE_BUCKET` više nije potreban jer aplikacija ne koristi plaćeni Firebase Storage.

## 3. Authentication & Firestore

1. **Authentication → Sign-in method** → omogući **Google** provider
2. **Firestore Database → Create database** → lokacija `europe-central2` (ili `eur3`) → **Production mode** (odmah zatim deploy-ujemo stroga pravila)

## 4. Deploy kanonikalnih pravila i indeksa

Pravila i indeksi se nalaze u **root** folderu projekta (`firestore.rules` i `firestore.indexes.json`) i direktno ih referencira `firebase.json`:

```bash
firebase login
firebase deploy --only firestore:rules,firestore:indexes
```

## 5. Optimizacije za 100% besplatan rad (Spark plan)

- **Bez Storage-a**: slike se automatski kompresuju na klijentu (Canvas → WebP/JPEG, max 1200 px) i čuvaju kao Base64 u `attachments` kolekciji. Dokumenti (PDF/DOC/DOCX/TXT) su ograničeni na 700 KB.
- **Persistent cache**: `initializeFirestore` koristi `persistentLocalCache` + `persistentMultipleTabManager` tako da ponovljena čitanja i rad na terenu minimalno troše dnevnu kvotu (50.000 reads/dan).
- **In-memory TTL keš**: javne aktivnosti i sastanci keširaju se 5 minuta; pretraga i filtriranje se rade lokalno (0 reads).
- **Zero-read admin provera**: `firestore.rules` proverava Custom Claim `role: 'admin'` pre bilo kog `get()` poziva.
- **Hosting bandwidth**: `firebase.json` postavlja `Cache-Control: immutable` za `/assets/**` i `App.tsx` koristi `React.lazy` code splitting.

## 6. Postavljanje administratora

Pogledaj [ADMIN_SETUP.md](./ADMIN_SETUP.md) za detalje oko `node scripts/setAdmin.js set <UID>`.
