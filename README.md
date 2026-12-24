# Sgomma

Gioco di kart multiplayer: lo schermo è il Mac, il volante è il telefono.

- **Web app:** https://sgomma.matteo-parkfinder.workers.dev
- **App Mac:** `release/Sgomma-0.2.0-mac-universale.dmg` (Intel e Apple Silicon)

## Comandi
| Comando | Cosa fa |
|---|---|
| `npm start` | Apre l'app Mac dal codice |
| `npm run dev` | Web app in locale, con ponte simulato |
| `npm test` | Prove di ponte, fisica e gara |
| `npm run deploy` | Pubblica la web app su Cloudflare |
| `npm run dist:mac` | Crea il DMG |

Se cambia l'indirizzo pubblico: `PUBLIC_URL=https://… npm run dist:mac`.
Scelte di progetto: [docs/progetto.md](docs/progetto.md).
