# Sgomma

![Sgomma](public/copertina.jpg)

Gioco di kart multiplayer: lo schermo è il Mac, il volante è il telefono.

- **Web app:** https://sgomma.matteo-parkfinder.workers.dev
- **App Mac:** `release/Sgomma-0.3.0-mac-universale.dmg` (Intel e Apple Silicon). All'avvio si aggiorna da sola all'ultima versione pubblicata.

## Come si gioca (da leggere ad alta voce)
Benvenuti a Sgomma! Inquadra il QR sul Mac con la fotocamera del telefono, funziona sia in Wi-Fi sia con i dati. Scegli nome e animale, poi gira il telefono in orizzontale: a sinistra trascini il pollice per sterzare, a destra premi Gas per correre e Derapa per stringere le curve. Quando prendi una scatola gialla, tocca l'icona in alto a destra per usare l'oggetto. Tre giri, schiva pecore e trappole: buon divertimento!

## Modalità e aiuti
- **Tutti contro tutti** o **Sfida a Coppie**: si sceglie dallo schermo d'attesa o dal telefono del primo giocatore. A coppie gli oggetti non colpiscono il compagno, tamponarlo da dietro gli dà una spinta e i punti (10, 7, 5, 3) si sommano.
- **Aiuti per i bambini**, ognuno sul proprio telefono: gas automatico e sterzo assistito.
- **Clacson**: un verso diverso per ogni animale.

## Comandi
| Comando | Cosa fa |
|---|---|
| `npm start` | Apre l'app Mac dal codice |
| `npm run dev` | Web app in locale, con ponte simulato |
| `npm test` | Prove di ponte, fisica e gara |
| `npm run deploy` | Pubblica la web app su Cloudflare |
| `npm run dist:mac` | Crea il DMG |

## Pubblicare un aggiornamento
1. `npm version 0.5.0 --no-git-tag-version`: il numero mostrato nel gioco cambia da solo.
2. `npm test`, poi `npm run deploy`: pubblica insieme il sito e il pacchetto per le app Mac.
3. Alla prossima apertura ogni app scarica la versione nuova e riparte. Se è senza rete, o il file è rovinato, parte con quella che ha.

Serve un DMG nuovo solo se cambiano `electron/`, `server/` o `shared/`: in quel caso aumenta `SHELL` in `electron/aggiorna.js`, crea il DMG e distribuiscilo a mano.

Se cambia l'indirizzo pubblico: `PUBLIC_URL=https://… npm run dist:mac`.
Scelte di progetto: [docs/progetto.md](docs/progetto.md).
