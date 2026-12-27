# Admin Setup

Kako postaviti sebe (ili drugog korisnika) kao administratora eVodnik aplikacije.

## ⚠️ Važno

Admin privilegija je zaštićena na tri nivoa:
1. **Firebase Custom Claims** — `role: "admin"` u JWT tokenu
2. **Firestore Rules** — proverava `role` polje u user dokumentu
3. **Frontend** — prikazuje admin UI samo ako je `role === 'admin'`

Admin status NE MOŽE biti postavljen iz frontend koda. Potreban je Firebase Admin SDK.

## Koraci

### 1. Prijavi se u aplikaciju

1. Pokreni aplikaciju (`npm run dev`)
2. Klikni **"Prijavi se"** i prijavi se Google nalogom
3. Nakon prijave, pronađi svoj UID:
   - Otvori Developer Console (F12)
   - Idi na **Application** → **IndexedDB** → **firebase-heartbeat-database**
   - ILI u Firebase Console → **Authentication** → **Users** — kopiraj UID

### 2. Preuzmi Service Account JSON

1. Idi na [Firebase Console](https://console.firebase.google.com/)
2. Izaberi svoj projekat
3. **Project Settings** (⚙️) → **Service Accounts**
4. Klikni **"Generate new private key"**
5. Sačuvaj JSON fajl kao `scripts/service-account.json`

> ⚠️ **NIKADA ne commit-uj `service-account.json`!** Već je u `.gitignore`.

### 3. Instaliraj Firebase Admin SDK

```bash
npm install firebase-admin
```

### 4. Postavi admin privilegije

```bash
node scripts/setAdmin.js set <TVOJ_UID>
```

Primer:
```bash
node scripts/setAdmin.js set AbCdEf1234567890
```

Očekivani output:
```
✅ Admin custom claim postavljen za korisnika: AbCdEf1234567890
✅ Firestore user dokument ažuriran (role: admin)

⚠️  Korisnik mora da se odjavi i ponovo prijavi da bi admin privilegije stupile na snagu.
```

### 5. Odjavi se i ponovo prijavi

1. U aplikaciji klikni **"Odjavi se"**
2. Ponovo se prijavi Google nalogom
3. Trebalo bi da vidiš **"Admin panel"** u meniju

### 6. Verifikacija

1. Klikni na **"Admin panel"** u navigaciji
2. Trebalo bi da vidiš admin dashboard sa statistikama
3. Idi na `/admin/activities` — treba da vidiš sve aktivnosti
4. Idi na `/admin/users` — treba da vidiš listu korisnika

## Uklanjanje admin privilegija

```bash
node scripts/setAdmin.js remove <USER_UID>
```

## Kako radi (tehnički)

1. `setAdmin.js` koristi Firebase Admin SDK da:
   - Postavi `{ role: "admin" }` custom claim na Firebase Auth korisnika
   - Ažurira Firestore `users/{uid}` dokument sa `role: "admin"`

2. Custom claims se ugrađuju u JWT token koji se izdaje pri loginu

3. `AuthContext` čita `role` iz Firestore user dokumenta

4. `ProtectedRoute` komponenta proverava `isAdmin` pre nego što dozvoli pristup admin rutama

5. Firestore Rules koriste `get()` da provere `role` u user dokumentu

## Troubleshooting

**Ne vidim Admin panel nakon ponovnog logina:**
- Proveri da li si se stvarno odjavio i ponovo prijavio
- Obriši keš browsera i probaj ponovo
- Proveri u Firebase Console → Authentication → Users da li korisnik ima custom claims
- Pokreni `node scripts/setAdmin.js set <UID>` ponovo

**Greška "Permission denied" u admin panelu:**
- Proveri Firestore Rules — da li su deploy-ovane?
- Proveri da li je `role: "admin"` u Firestore user dokumentu
- Proveri da li Firestore Rules referenciraju ispravnu putanju do user dokumenta
