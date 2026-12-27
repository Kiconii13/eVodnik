# Deployment

Kako deploy-ovati eVodnik na Firebase Hosting.

## Preduslovi

- Završen [Firebase Setup](./FIREBASE_SETUP.md)
- Firebase CLI instaliran (`npm install -g firebase-tools`)
- Prijavljen na Firebase (`firebase login`)

## Jednokratno podešavanje

```bash
# Inicijalizuj Firebase (ako već nisi)
firebase init

# Izaberi opcije:
# ❯ Hosting: Configure files for Firebase Hosting
#   Public directory: dist
#   Configure as a single-page app: Yes
#   Set up automatic builds and deploys with GitHub: No
#   Overwrite index.html: No
```

Ovo kreira:
- `firebase.json` — Firebase konfiguracija
- `.firebaserc` — aliasi projekta

## Build

```bash
# Proveri da li build radi
npm run build
```

Ako build uspe, u `dist/` folderu će biti produkcijski fajlovi.

## Deploy

### Deploy svega (prvi put):

```bash
# 1. Deploy Firestore pravila i indekse
firebase deploy --only firestore:rules,firestore:indexes

# 2. Deploy aplikaciju
firebase deploy --only hosting
```

> ℹ️ **Napomena**: eVodnik ne koristi Firebase Storage (zahteva plaćeni plan).
> Fajlovi se čuvaju u Firestore-u kao Base64 data URL. Zbog toga **nema**
> `storage.rules` deployment koraka.

### Deploy samo aplikacije (ažuriranje):

```bash
npm run build
firebase deploy --only hosting
```

### Deploy samo pravila:

```bash
firebase deploy --only firestore:rules,firestore:indexes
```

## Quick Deploy (sve odjednom)

```bash
npm run build && firebase deploy
```

## Verifikacija

Nakon deploy-a:
1. Otvori URL koji Firebase Hosting prikaže (npr. `https://evodnik-xxx.web.app`)
2. Proveri da li se aplikacija učitava
3. Testiraj Google login
4. Proveri da li javni sadržaj radi bez prijave

## Firebase Hosting URL

Firebase automatski dodeljuje dva URL-a:
- `https://PROJECT_ID.web.app`
- `https://PROJECT_ID.firebaseapp.com`

## Custom Domain (opciono)

1. Firebase Console → Hosting → Add custom domain
2. Prati uputstva za DNS verifikaciju
3. Firebase automatski obezbeđuje SSL certifikat

## Environment promenljive za produkciju

Firebase web konfiguracija je javna po dizajnu — Firebase security zavisi od pravila, ne od skrivanja ključeva.

Za produkciju, `.env` fajl sa Firebase konfiguracijom je sve što je potrebno. Vite će ih uključiti u build.

> ⚠️ **Nemoj dodavati `service-account.json` ili druge server-side tajne u frontend!**

## CI/CD (opciono)

Za automatski deploy možeš koristiti GitHub Actions:

```yaml
# .github/workflows/deploy.yml
name: Deploy
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: npm run build
      - uses: FirebaseExtended/action-hosting-deploy@v0
        with:
          firebaseServiceAccount: ${{ secrets.FIREBASE_SERVICE_ACCOUNT }}
          channelId: live
```

## Rollback

Firebase Hosting ne podržava automatski rollback, ali:
1. `npm run build` ponovo kreira dist folder
2. `firebase deploy --only hosting` deploy-uje trenutni build

## Troubleshooting

**Build ne prolazi:**
```bash
# Proveri TypeScript greške
npx tsc --noEmit

# Očisti i pokušaj ponovo
rm -rf node_modules dist
npm install
npm run build
```

**Firebase deploy ne radi:**
```bash
# Proveri da li si prijavljen
firebase login

# Proveri listu projekata
firebase projects:list

# Proveri .firebaserc
cat .firebaserc
```
