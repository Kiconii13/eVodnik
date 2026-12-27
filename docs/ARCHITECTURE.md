# Arhitektura eVodnik aplikacije

## Pregled

eVodnik je serverless single-page aplikacija (SPA) izgrađena na React-u i Firebase-u.

```
┌─────────────────────────────────────────────────────┐
│                    KLIJENT (Browser)                 │
│  ┌──────────┐  ┌──────────┐  ┌──────────────────┐   │
│  │  React   │  │  React   │  │  Service Layer   │   │
│  │  Router  │  │ Context  │  │  (activity,      │   │
│  │          │  │ (Auth)   │  │   meeting,        │   │
│  │          │  │          │  │   attachment,     │   │
│  │          │  │          │  │   user)           │   │
│  └──────────┘  └──────────┘  └────────┬─────────┘   │
│                                        │              │
│                              Firebase Web SDK        │
└───────────────────────────────────────┬─────────────┘
                                        │
                         ┌──────────────┴──────────────┐
                         │        FIREBASE              │
                         │  ┌─────────┐ ┌───────────┐  │
                         │  │  Auth   │ │ Firestore │  │
                         │  │ (Google)│ │  (NoSQL)  │  │
                         │  └─────────┘ └───────────┘  │
                         │  ┌──────────────────────┐   │
                         │  │       Hosting        │   │
                         │  └──────────────────────┘   │
                         └─────────────────────────────┘
```

> ⚠️ **Napomena**: eVodnik **ne koristi Firebase Storage** (zahteva plaćeni Blaze plan).
> Fajlovi (slike, PDF, DOC, TXT) se čuvaju kao **Base64 data URL direktno u Firestore-u**,
> u `attachments` kolekciji. Ovo je potpuno besplatno na Spark planu, uz ograničenje
> veličine fajla na ~700KB (zbog 1MiB limita Firestore dokumenta).

## Data Model

### Firestore kolekcije

```
users/{uid}
  └─ Osnovni profil korisnika, uloga

activities/{id}
  └─ Reusable aktivnost u biblioteci

meetings/{id}
  └─ items/{itemId}  (subcollection)
       └─ Stavka sastanka (može referencirati Activity)

attachments/{id}
  └─ Prilog (fajl/slika) čuvan kao Base64 dataUrl + metadata
```

### Ključni koncepti

1. **Activity ≠ MeetingItem**: Aktivnost je reusable entitet u biblioteci. MeetingItem je stavka unutar konkretnog sastanka.

2. **MeetingItem Tipovi**:
   - `OPENING` — početak sastanka
   - `ACTIVITY` — aktivnost (može biti referenca na Activity ili lokalna)
   - `BREAK` — pauza
   - `CLOSING` — kraj sastanka
   - `CUSTOM` — prilagođena stavka

3. **Reference umesto kopija**: MeetingItem NE kopira Activity podatke. Umesto toga koristi `activityId` referencu.

4. **Lokalne aktivnosti**: Ako korisnik ne želi da doda aktivnost u biblioteku, podaci se čuvaju u `localActivityData` polju MeetingItem-a.

## Security Model

### Slojevi zaštite

1. **Firestore Rules** — primarni sloj. Validira sve upite na serveru.
2. **Firebase Custom Claims** — `role: "admin"` claim za admin privilegije.
3. **Frontend kontrole** — UX sloj (skriva dugmad, rute). NIJE sigurnosni sloj.

### Princip najmanjih privilegija

- **Javni korisnik**: Read samo `PUBLISHED` + `PUBLIC` dokumente
- **Authenticated korisnik**: CRUD samo svoj sadržaj + read published
- **Admin**: Puni pristup

## Routing

```
/                          Home page
/activities                Biblioteka aktivnosti (javna)
/activities/:id            Detalji aktivnosti
/meetings                  Biblioteka sastanaka (javna)
/meetings/:id              Detalji sastanka
/login                     Google prijava

--- Protected ---
/dashboard                 Korisnički dashboard
/activities/new            Kreiraj aktivnost
/activities/:id/edit       Izmeni aktivnost
/meetings/new              Kreiraj sastanak (builder)
/meetings/:id/edit         Izmeni sastanak
/saved                     Sačuvani sadržaj

--- Admin ---
/admin                     Admin dashboard
/admin/activities          Upravljanje aktivnostima
/admin/meetings            Upravljanje sastancima
/admin/users               Pregled korisnika
```

## Status Workflow

```
DRAFT ──→ PENDING_REVIEW ──→ PUBLISHED
  ↑              │                │
  └──── REJECTED─┘                │
                                  ↓
                              ARCHIVED
```

## Service Layer

```
UI Components
     │
     ▼
Service Layer (activityService, meetingService, etc.)
     │
     ▼
Firebase Web SDK (firestore, auth)
```

Servisni sloj apstrahuje Firebase pozive. UI komponente ne pozivaju Firebase direktno.
