# Grande albero, seconda versione: piano

**Obiettivo:** il percorso approvato, giocabile e modellato. **Progetto:** `docs/superpowers/specs/2026-12-29-grande-albero-design.md`.

**Regole valide per tutto:** le altre piste restano identiche (stessa gara con lo stesso seme); italiano semplice; barriere solo di rimbalzo; niente contenuti protetti; si carica online solo con il sì di chi l'ha chiesto.

**Dove si rischia di più:** (1) bucce, casse e bombe che colpiscono chi passa sul piano di sopra o di sotto; (2) oggetti disegnati sul piano sbagliato; (3) telecamera che esce dalle pareti al chiuso; (4) sedici kart nel tratto da 25 m; (5) mondo girato allo specchio.

- [ ] **1. Strada a larghezza variabile** — `track.js`: `def.widths = [[frazione, mezza, barriera]]` riempie `track.halves`/`track.walls` (una voce per campione; costanti se manca), `track.roomAt(d) → { half, wall }`; `def.lands = [[frazione, nome]]` → `track.landAt(d)`; `def.glide` = metri di raccordo delle quote a salita costante. Prova: larghezze giuste ai capi e in mezzo, piste vecchie invariate.
- [ ] **2. Piani** — `track.split(a, b)`: vero se le due distanze stanno a più di 5 m di quota. `sim.js` e `modes.js` lo chiedono prima di ogni contatto. Prova: una pista a otto, kart sopra e buccia, cassa, bomba, colla, pacco, stella, corona sotto: non si toccano.
- [ ] **3. Percorso** — `tracks.js` + `test/albero.test.js`: larghezze da 12,5 a 24, sei terreni, quattro incroci con almeno 14 m di luce, pendenza sotto 0,13, venti gare finite, sedici kart, specchio, notte.
- [ ] **4. Scena** — quota giusta per oggetti ed effetti (`foot` con la distanza), telecamera dentro le pareti, polvere e suono per terreno, spruzzi alla cascata.
- [ ] **5. Mondo** — `modelli/albero/`: percorso → strada, terreno, tronco cavo, grotta, cascata, galleria, rami, chioma, funghi, radici, arredi, ombre cotte nei vertici → `scripts/mondo.mjs`.
- [ ] **6. Contorno** — schede e forma della pista, mappa sul pianeta, documenti, tutte le prove, fluidità misurata, foto, proposta in bozza.
