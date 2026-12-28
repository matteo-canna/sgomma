# I luoghi del pianeta Formula

Ogni pista ha un file, `<id>.js`, con due funzioni. **Si modifica solo il file della propria pista.**

**Tutte le 23 piste usano gli stessi attrezzi** (`codex-comuni.js`): così cielo, alberi, box, cartelloni, tribune e bandiere hanno lo stesso stile dappertutto. In cima a ogni file c'è `ambiente`, la scheda della pista; il resto del file aggiunge solo ciò che c'è lì e basta.

- `ambiente`: `nome`, `luogo` (vanno sui cartelloni), `livrea` [scuro, chiaro, vivo], `bandiera` (strisce orizzontali; i disegni particolari sono in `bandiere`), `seme`, `alberi` (quanti al massimo), `altezza`, `cielo` [basso, medio, alto], `suolo` (3 colori), `luce`, `sole`, `nuvolosita`, `asfalto`, `righe`. Vegetazione: `palme`, `pini` (a ombrello), `abeti` (con `misto`: quale dei tre tipi resta di latifoglie), `cespugli`, `filari` `[[x, z, x2, z2, tipo]]`, `giri` (quanti tentativi), `vicino` e `fitto` (quanto si addensa vicino alla strada), `bosco` (quanto si toccano le chiome).
  Bordo pista: `curve` `[[punto del giro 0-1, 'NOME'], ...]` accende cartelli, commissari, telecamere, maxischermi, tifosi, dirigibile ed elicottero (`bordopista.js`); `ponti` `[punto, ...]` sono le passerelle. `ciliegi`: gli alberi di tipo 0 sono in fiore.
  In `ambiente.ricetta` si cambia la ricetta di partenza (`PLACES` e `BASE` in `../formula.js`): `curb` (2 colori dei cordoli), `runoff` (vie di fuga), `tyres`, `crowd`, `seats`, `flags`, `stands` (quante tribune, di serie 13), `tint` (`{ f, s, g, d, r, p, o, t, m: ['#colore', 0..1] }`, colori del suolo per tipo), `casa` (`{ muri:[], tetti:[], stile:[], tegole:0..1, alto:'vetro', vetroDa:48 }`), `look(b, r)` (aspetto di ogni edificio, sostituisce `casa`), `wild`, `steep`.
  Stili di facciata: `riviera terrazze vetro casa pietra capannone`. Tetti: `piatto tegole lamiera`.
- `ricetta: (w) => gara(w, ambiente)`, uguale per tutte.
- `const { sito, fila, fine, bandiera, insegna, lato } = circuito(k, ambiente)` all'inizio di `arredo`, `yield* fine()` alla fine. `lato` è il lato dei box (1 o -1): i box stanno a `x = 43 * lato`, le tribune di fronte a `-43 * lato`; per andare verso la strada si usa `-lato` dalla parte dei box e `+lato` dall'altra. Pezzi pronti: `loggia`, `anello`, `reticolo`, `boxVetrati`, `proiettori`.
- `arredo(k)` costruisce i luoghi famosi. Può essere un generatore (`*arredo(k) { ...; yield; ... }`): un `yield` ogni pochi millisecondi di lavoro.

`k` contiene: `THREE track W place group ground(x,z) D(x,z) P(x,z) taken want scatter loft rnd pick std put bake face seeded beats wall half L spot(x,z) toRoad curve skip`.
- `track.at(d, lat)` → `{x, z, y, h}` a `d` metri dalla partenza e `lat` metri dal centro (positivo = destra). `L` = lunghezza.
- `ground(x, z)` quota del terreno; `D(x, z)` distanza dal centro della strada; `P(x, z)` > 0 = acqua.
- `spot(x, z)` converte le coordinate dei dati (`modelli/luoghi/mappe/<id>-nomi.json`: `[nome, x, z, altezza, area]`) e fa funzionare anche la pista «allo specchio». **Usarla sempre** per le posizioni fisse.
- `k.skip.push([x, z, raggio])` toglie gli edifici automatici dove ne costruisci uno tu. `k.taken.push({ x, z, r })` tiene lontani alberi e arredi.
- `std(colore, {roughness, metalness...})` materiale; `put(geometria, materiale, x, y, z, [rx, ry, rz])` mesh; `bake(gruppo)` fonde tutto in pochi disegni: **sempre**, poi `group.add(bake(g))`.
- `scatter(geometria, materiale, [{x, z, y, r, s, c}])` tante copie; la `y` si somma da sola al terreno.
- `beats.push((t) => ...)` per ciò che si muove.

Dati: `src/contenuti/luoghi/<id>.json` (non si toccano a mano). Mappe: `modelli/luoghi/mappe/<id>.png`; la x cresce verso SINISTRA, la z verso il basso. Tipi di suolo: `w` acqua, `f` bosco, `s` cespugli, `g` prato, `d` sabbia, `r` ghiaia/roccia, `p` asfaltato, `o` campi, `t` campo sportivo, `m` molo.
