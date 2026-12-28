# I luoghi del pianeta Formula

Ogni pista ha un file, `<id>.js`, con due funzioni. **Si modifica solo il file della propria pista.**

- `ricetta(w, K)` → oggetto che cambia la ricetta di partenza `w` (vedi `PLACES` e `BASE` in `../formula.js`). `K` contiene `NOON GREY GOLD DUSK NIGHT LAWN PARCHED SAND PAVED TUFT TOWN GREENS PINES DRY WALLS WHITES METAL` e le funzioni `oak(n) pines(n) palms(n) hills() peaks() skyline(n)`.
  Campi utili: `wood`, `curb` (2 colori dei cordoli), `runoff` (colore vie di fuga), `tyres`, `crowd`, `seats`, `flags`, `stands` (quante tribune in tutto, di serie 13), `ground`, `tint` (`{ f, s, g, d, r, p, o, t, m: ['#colore', 0..1] }`, colori del suolo per tipo), `casa` (`{ muri:[], tetti:[], stile:[], tegole:0..1, alto:'vetro', vetroDa:48 }`), `look(b, r)` (aspetto di ogni edificio, sostituisce `casa`), `wild` (quanto è fitto il bosco), `steep`.
  Stili di facciata: `riviera terrazze vetro casa pietra capannone`. Tetti: `piatto tegole lamiera`.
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
