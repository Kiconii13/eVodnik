# eVodnik — Šumski terenski dnevnik izviđačkih aktivnosti i sastanaka

Digitalna biblioteka za izviđačke vođe. Pronađi, prilagodi i sprovedi izviđačke aktivnosti. Kreiraj kompletne sastanke koristeći gotove aktivnosti iz biblioteke ili dodaj svoje — **100% besplatno na Firebase Spark planu**.

⚜️ **PRONAĐI → IZABERI → PRILAGODI → SAČUVAJ → SPROVEDI → PODELI**

---

## ✨ Karakteristike

- 🌲 **Naturalistic dizajn (Šumski terenski dnevnik + Noćni kamp)** — topli pergament, borova zelena, tekstura drveta i akcenti logorske vatre, sa prekidačem za tamni mod i čistim CSS/SVG animacijama
- 📚 **Biblioteka aktivnosti** — pretraga i filteri po uzrasnim kategorijama (Poletarci, Mlađi izviđači, Stariji izviđači, Brđani), trajanju, lokaciji, pripremi i ceni (0 Firestore reads tokom filtriranja!)
- 🗺️ **Sastavljač sastanaka (Unified Meeting Builder)** — vizuelno sastavi ili izmeni kompletan sastanak sa atomskim `writeBatch` čuvanjem, automatskom agregacijom materijala i preview-om
- ⏱️ **Režim „Sprovedi sastanak”** — full-screen terenski tajmer po stavkama, zvučno zvono (Web Audio API), progress bar i uputstva uživo
- 📦 **Offline ček-lista materijala** — automatski objedinjeni materijali po grupama sa čuvanjem stanja u `localStorage`
- 🔖 **Sačuvani sadržaj i kloniranje** — bookmarkuj favorite i prilagodi (dupliraj) bilo koju aktivnost ili sastanak u svoje nacrte
- 🖨️ **Štampa / PDF & Podeli** — optimizovan `@media print` izgled za teren i Web Share / kopiranje linka
- 🖼️ **Prilozi sa automatskom kompresijom slika** — slike se na klijentu kompresuju (WebP/JPEG) pre čuvanja u Firestore-u kao Base64 (bez plaćenog Firebase Storage-a)
- 🔐 **Google prijava & stroga Firestore pravila** — `firestore.rules` u root-u sa zero-read Custom Claim admin proverom, validacijom polja i zaštitom privatnih podataka
- 👑 **Admin panel** — odobravanje/vraćanje na doradu sa napomenom autoru (`reviewNote`), realna imena autora i brojanje referenci bez read-burn petlji
- 📱 **Responsive dizajn** — radi na desktopu, tabletu i telefonu

## 🛠️ Tehnologije

| Sloj | Tehnologija |
|------|-------------|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4 |
| Routing | React Router v7 (sa `React.lazy` code splitting-om) |
| Auth | Firebase Authentication (Google + Custom Claims) |
| Baza | Firebase Firestore (persistent IndexedDB cache + in-memory TTL cache) |
| Fajlovi | Firestore (Base64 data URL + Canvas kompresija) — bez Firebase Storage-a |
| Hosting | Firebase Hosting (agresivni cache header-i za statičke fajlove) |

## 🚀 Brzi start

```bash
npm install
cp .env.example .env
# Dodaj Firebase konfiguraciju u .env (pogledaj docs/FIREBASE_SETUP.md)
npm run dev
```

## 🔐 Firebase Security & Deploy (100% Spark Free Tier)

Kanonikalna pravila i indeksi nalaze se u **root** folderu projekta (kako definiše `firebase.json`):

- `firestore.rules` — stroga pravila za `users`, `activities`, `meetings`, `meetings/{id}/items` i `attachments`
- `firestore.indexes.json` — kompozitni indeksi za javnu biblioteku, korisničke liste i priloge

Nakon izmena pravila ili indeksa, deploy-uj ih komandom:

```bash
firebase deploy --only firestore:rules,firestore:indexes
```

> ℹ️ Firebase Storage se **ne koristi** (zahteva plaćeni Blaze plan).

## 📖 Dokumentacija

- [Firebase podešavanje](./docs/FIREBASE_SETUP.md)
- [Admin podešavanje](./docs/ADMIN_SETUP.md)
- [Deployment](./docs/DEPLOYMENT.md)
- [Arhitektura](./docs/ARCHITECTURE.md)

## 🆓 Free Tier optimizacije

| Optimizacija | Efekat |
|---|---|
| `persistentLocalCache` (IndexedDB) + 5-min in-memory TTL keš | Minimalan broj Firestore čitanja |
| Klijentsko filtriranje i sortiranje | 0 dodatnih reads tokom kucanja/filtriranja |
| `referencedActivityIds` umesto $O(A \times M)$ skeniranja | Do 99% manje reads u Admin panelu |
| Automatska Canvas kompresija slika | Fotografije od 5 MB → ~150 KB |
| `React.lazy` code splitting + immutable Hosting cache | Manja potrošnja 10 GB/mesečno bandwidth limita |
| Čist CSS + inline SVG teksture | 0 MB eksternih slika i biblioteka za animacije |

## 📝 License

MIT
