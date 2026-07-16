# BeautyLine Gestionale

Gestionale prenotazioni per il centro estetico BeautyLine: anagrafiche (clienti, dipendenti, cabine), prenotazioni con calendario a colonne per operatrice, vendita prodotti, statistiche, storico e promemoria WhatsApp automatici.

Condivide il database MongoDB con `beautyline-webapp` (collection `products` e `services` in sola consultazione/estensione) e ne replica stack e design system: Next.js App Router, TypeScript, Tailwind CSS v4, Mongoose, JWT.

## Avvio locale

```bash
cp .env.example .env   # compila MONGODB_URI (stesso DB della webapp) e i segreti
npm install
npm run seed           # crea salone, utente owner e tipi dipendente di default
npm run dev            # http://localhost:3001
```

Login con `SEED_OWNER_EMAIL` / `SEED_OWNER_PASSWORD`.

## Architettura

- `src/models/` — schemi Mongoose. Tutte le collection nuove hanno `salonId`: il modello dati è multi-tenant-ready per la futura vendita in subscription ad altri centri.
- `src/server/services/` — logica di dominio (prenotazioni con validazione conflitti, statistiche, promemoria). Le route API restano sottili così la stessa logica servirà anche le future app mobile.
- `src/app/api/` — API interne (cookie JWT) + `api/v1/` server-to-server (header `x-api-key`) + `api/cron/` (Vercel Cron).
- Le prenotazioni salvano data (`YYYY-MM-DD`) e minuti dalla mezzanotte nel fuso del salone (`Europe/Rome`): query per giorno e controlli di sovrapposizione deterministici, indipendenti dal fuso del server.

## Prenotazioni

- Un appuntamento che richiede più operatrici genera più prenotazioni collegate da `groupId` (una per operatrice), come richiesto dalle statistiche.
- Conflitti bloccati: stessa operatrice o stessa cabina con orari sovrapposti.
- La durata, il tipo di operatrice richiesto e il prezzo promo dei servizi si impostano nella pagina Servizi (campi aggiunti alla collection condivisa, ignorati dalla webapp).

## Promemoria WhatsApp (Meta Cloud API)

Ogni giorno alle 17:00 UTC (`vercel.json`) il cron `/api/cron/reminders`:

1. invia alle **clienti** il promemoria degli appuntamenti di domani;
2. invia alle **dipendenti** l'agenda di oggi e domani.

Prerequisiti (una tantum, su Meta Business Manager):

- account WhatsApp Business + numero dedicato (`WHATSAPP_PHONE_NUMBER_ID`);
- token permanente (`WHATSAPP_ACCESS_TOKEN`);
- due template approvati con 3 parametri body ciascuno:
  - `promemoria_appuntamento`: "Ciao {{1}}, ti ricordiamo i tuoi appuntamenti di domani {{2}}: {{3}}"
  - `agenda_dipendente`: "Ciao {{1}}, oggi: {{2}}. Domani: {{3}}"

L'invio è idempotente (collection `messagelogs`): rieseguire il cron non genera doppi messaggi. I numeri devono essere in formato E.164 (`+39...`).

## API per beautyline-webapp

`GET /api/v1/bookings?date=YYYY-MM-DD` con header `x-api-key: <GESTIONALE_API_KEY>` restituisce le prenotazioni del giorno. La webapp le mostra in `/admin/prenotazioni` (env `GESTIONALE_API_URL` + `GESTIONALE_API_KEY` sulla webapp).

## Deploy

Progetto Vercel separato (es. `gestionale.beautylineprofessional.com`) con le env di `.env.example`. Il cron è configurato in `vercel.json` e protetto da `CRON_SECRET`.
