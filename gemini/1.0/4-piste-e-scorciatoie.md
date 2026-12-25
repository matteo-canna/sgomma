# Due piste nuove e le scorciatoie

## Il gioco
"Sgomma" è un gioco di kart 3D per serate tra amici. Lo schermo è un Mac, ogni telefono diventa il volante inquadrando un QR. Giocano da 1 a 4 persone a schermo diviso, con turni fino a 8 amici; il computer guida i kart rimasti liberi. Una gara dura 3 giri, circa 100 secondi.
Contano divertimento immediato, risate e rivincite veloci, non il realismo. Stile: mondi e animali in 3D come giocattoli, colori pieni e allegri, luce calda, interfaccia scura con giallo #ffd21f e crema #fff6e2.
Già presenti (versione 0.9.3):
- piste: prato, deserto, ghiaccio, spiaggia, notte (Notte Stellata), vulcano, ciliegi (Parco Ciliegi), giungla (Giungla d'Oro), sapone (Valle Sapone), autunno (Bosco d'Autunno);
- personaggi: Zoe la volpe, Bruno l'orso, Gigi la rana, Ugo il pinguino, Milo il leone, Lola il maialino, Cleo il gatto, Toto il coniglio, Otto l'elefante, Momo il panda, Niki il gufo, Bibi il camaleonte;
- oggetti: turbo, banana (buccia che fa fare una capriola), razzo, scudo, bomba, fulmine, vernice, capogiro, molla (salto lungo), colla (macchia che rallenta), calamita (traina e ruba), soffio (spinge via);
- modalità: gara, coppie (due contro due), corona (un punto al secondo a chi la tiene), stelle (90 secondi per raccoglierle), pazza (una mini-regola ogni 15 secondi);
- garage, sfide lampo, album di figurine, tornei, premi buffi di fine serata.
In arrivo con questo giro:
- **Tribuna** (`tribuna`): chi aspetta il turno vota dal telefono un regalo o un dispetto per chi sta correndo.
- **Patata Bollente** (`patata`): 2 minuti; un kart porta una patata fumante e la passa toccando un altro. Quando scoppia, chi ce l'ha fa un testacoda e perde punti; poi ne parte un'altra. Nessuno viene eliminato.
- **Replay** dell'arrivo al rallentatore, **scorciatoie** rischiose, corsa contro il proprio **record**.

## Regole per tutti i compiti
- Tutto originale: niente nomi, personaggi, oggetti, musiche o grafica di Nintendo o di altri giochi.
- Testi in italiano semplice, adatti anche ai bambini. Chi gioca può essere chiunque: evita aggettivi e participi maschili o femminili riferiti a {nome}. Si ride insieme, mai di chi è ultimo.
- Svolgi tutti i compiti nell'ordine, con un titolo per ognuno. Non farmi domande: se manca qualcosa scegli tu e scrivilo in una riga.
- Un altro sviluppatore sta modificando il gioco nello stesso momento. Consegna solo i file indicati in "Consegna": non proporre modifiche al codice.
- Se hai accesso alla cartella del progetto, scrivi soltanto dentro `KKK Kart/gemini/risposte-1.0/`. Non toccare nient'altro.
- Se la risposta è troppo lunga, fermati alla fine di un file o di una voce completa e scrivi "CONTINUA": ti risponderò "vai". Non accorciare mai i dati.
- I formati sono fissi: non aggiungere, togliere o rinominare campi. Il JSON deve essere valido: virgolette doppie, niente commenti, niente virgola finale, niente puntini di sospensione al posto dei dati.

Il tuo ruolo: progettista di piste. I mondi li modella in 3D un altro sviluppatore partendo dalle tue descrizioni.
`id` in minuscolo, una parola, senza accenti, diversi da piste e ostacoli già presenti: pecora, rotolacampo, palla, granchio, fantasma, tizzone, oca, totem, papera, zucca.

## Formato di un tracciato (esempio reale)
```json
{ "id": "deserto", "name": "Deserto", "theme": "deserto", "grip": 1, "mover": "rotolacampo",
  "points": [[0,-70],[0,10],[0,90],[34,142],[92,146],[132,104],[126,48],[150,0],[206,-4],[240,44],[290,72],[338,36],[344,-30],[306,-84],[240,-98],[180,-122],[120,-118],[70,-150],[16,-136]],
  "pads": [{"f":0.1,"lat":0},{"f":0.455,"lat":5}], "ramps": [{"f":0.31,"lat":3,"w":8}], "movers": [{"f":0.24,"amp":9,"speed":0.9}] }
```
- `points`: punti [x, z] in metri di una curva chiusa e morbida (Catmull-Rom); l'ultimo si ricollega al primo.
- `f`: posizione lungo il giro da 0 a 1. `lat`: metri a destra del centro (negativo = sinistra). La strada è larga 18 metri.
- `pads`: strisce turbo. `ramps`: rampe, `w` larghezza. `movers`: ostacoli che attraversano, `amp` ampiezza in metri.
- `grip`: 1 = asfalto, 0.4 = ghiaccio.

## Limiti obbligatori
- 15-20 punti, a 40-80 metri l'uno dall'altro; lunghezza totale 950-1200 metri.
- I primi tre punti sono [0, -80], [0, 0], [0, 80]: rettilineo di partenza, percorso verso z crescente. L'ultimo punto ci arriva senza angoli bruschi.
- Raggio di ogni curva almeno 25 metri. Tratti diversi distanti almeno 50 metri. Nessun incrocio.
- Rampe solo su rettilinei, con altri 30 metri dritti dopo. Niente rampe, strisce o ostacoli con `f` sotto 0.08.
- Le scatole degli oggetti stanno a f = 0.13, 0.38, 0.60, 0.84: ostacoli ad almeno 0.03 da lì.
- `lat` tra -6 e 6; `w` tra 8 e 10; `amp` tra 6 e 9; `speed` tra 0.6 e 1.1.

## Compiti
1. Proponi 8 idee molto lontane dalle dieci piste esistenti, due righe ciascuna. Scegli le 2 che si riconoscono in mezzo secondo e fanno ridere già dal nome: una facile e larga, una movimentata con almeno 3 rampe.
2. Per ognuna scrivi il tracciato completo. Le due forme devono essere davvero diverse: descrivile in una riga.
3. Per ognuna scrivi `aspetto`: tre colori di cielo (basso, mezzo, alto), tre di suolo, strada, linea, due di cordoli, luce del sole, 4 cartelloni pubblicitari inventati (sfondo, colore del testo, testo di massimo 12 caratteri). Strada e suolo ben distinti anche dal divano, mai scuri.
4. Per ognuna descrivi 6 `arredi` da modellare: nome di una parola, descrizione di forma e colori (massimo 200 caratteri), altezza in metri, dove sta: "bosco" (si ripete ovunque), "bordo" (lungo la strada), "orizzonte" (enorme e lontano), "simbolo" (uno solo, si vede da tutta la pista). Esattamente 1 simbolo e almeno 1 orizzonte. Forme semplici e tonde.
5. Per ognuna un `ostacolo` buffo che attraversa la strada, alto circa 2,5 metri: come lo direbbe il telecronista, con l'articolo ("una pecora"), e descrizione da modellare.
6. **Scorciatoie** per tre piste esistenti: 2 proposte ciascuna. Una scorciatoia taglia l'interno di una curva: esce dalla strada a `da`, rientra ad `a`, è larga 6-8 metri e conviene solo a chi la centra. Scrivi cosa si vede all'ingresso, che cosa si rischia e perché chi è ultimo ha un motivo per provarci. Il passaggio dritto deve essere più corto della strada di almeno 12 metri: calcolalo con i punti qui sotto.
```json
{ "prato": [[0,-80],[0,0],[0,75],[28,128],[84,142],[130,108],[128,52],[100,6],[118,-44],[172,-58],[226,-46],[262,-88],[244,-146],[186,-168],[130,-140],[82,-152],[44,-180],[10,-146]],
  "deserto": [[0,-70],[0,10],[0,90],[34,142],[92,146],[132,104],[126,48],[150,0],[206,-4],[240,44],[290,72],[338,36],[344,-30],[306,-84],[240,-98],[180,-122],[120,-118],[70,-150],[16,-136]],
  "vulcano": [[0,-80],[0,0],[0,80],[18,142],[74,172],[134,148],[156,86],[194,34],[256,26],[318,30],[364,-18],[344,-80],[292,-116],[230,-132],[168,-148],[106,-164],[44,-166],[4,-134]] }
```
7. Calcola lunghezza, raggio minimo e distanza minima tra tratti. Se puoi eseguire codice, fallo davvero; altrimenti scrivi che è una stima. Correggi prima di rispondere.

## Consegna: due file
`piste-1.0.json`, un elenco di 2 elementi:
```json
[ { "pista": { "id": "", "name": "", "theme": "", "grip": 1, "mover": "", "points": [], "pads": [], "ramps": [], "movers": [] },
    "aspetto": { "cielo": ["#", "#", "#"], "suolo": ["#", "#", "#"], "strada": "#", "linea": "#", "cordoli": ["#", "#"], "sole": "#", "cartelloni": [["#", "#", "SGOMMA"]] },
    "arredi": [ { "nome": "", "descrizione": "", "altezza": 4, "posto": "bosco" } ],
    "ostacolo": { "id": "", "nome": "", "descrizione": "" } } ]
```
`theme` è uguale all'`id` della pista, `mover` all'`id` dell'ostacolo. Ogni "#" va sostituito con un colore come #ffd21f.
`scorciatoie.json`, un elenco di 6 elementi:
```json
[ { "pista": "prato", "da": 0.2, "a": 0.28, "larghezza": 7, "ingresso": "", "rischio": "", "perche": "" } ]
```
