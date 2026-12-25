# Quattro piste nuove

## Il gioco
"Sgomma" è un gioco di kart 3D per serate tra amici. Lo schermo è un Mac, ogni telefono diventa il volante inquadrando un QR. Giocano da 1 a 4 persone a schermo diviso, con turni fino a 8 amici; il computer guida i kart rimasti liberi. Una gara dura 3 giri, circa 100 secondi.
Contano divertimento immediato, risate e rivincite veloci, non il realismo. Stile: 3D a poligoni semplici, colori pieni e allegri, interfaccia scura con giallo #ffd21f e crema #fff6e2.
Già presenti (versione 0.4):
- piste: Prato, Deserto, Ghiaccio, Spiaggia, Notte Stellata, Vulcano;
- personaggi: Zoe la volpe, Bruno l'orso, Gigi la rana, Ugo il pinguino, Milo il leone, Lola il maiale, Cleo il gatto, Toto il coniglio;
- oggetti: turbo, olio, razzo, scudo, bomba, fulmine, vernice, capogiro, molla (salto lungo), colla (macchia che rallenta).
In arrivo: Sfida a Coppie (due contro due), Acchiappa Corona (punti per ogni secondo con la corona), Caccia alle Stelle (90 secondi), Gara Pazza (una mini-regola buffa ogni 15 secondi), garage con kart da decorare, sfide e album dei traguardi.

## Regole per tutti i compiti
- Tutto originale: niente nomi, personaggi, oggetti, musiche o grafica di Nintendo o di altri giochi.
- Testi in italiano semplice, adatti anche ai bambini. Chi gioca può essere chiunque: evita aggettivi maschili o femminili riferiti a {nome}.
- Svolgi tutti i compiti nell'ordine, con un titolo per ognuno. Non farmi domande: se manca qualcosa scegli tu e scrivilo in una riga.
- Un altro sviluppatore sta modificando il gioco nello stesso momento. Consegna solo i file indicati in "Consegna": non proporre modifiche al codice.
- Se hai accesso alla cartella del progetto, scrivi soltanto dentro `KKK Kart/gemini/risposte-0.5/`. Non toccare nient'altro.
- Se la risposta è troppo lunga, fermati alla fine di un file o di una voce completa e scrivi "CONTINUA": ti risponderò "vai". Non accorciare mai i dati.
- I formati sono fissi: non aggiungere, togliere o rinominare campi. Il JSON deve essere valido: virgolette doppie, niente commenti, niente virgola finale, niente puntini di sospensione al posto dei dati.

Il tuo ruolo: progettista di piste.
`id` in minuscolo, una parola, senza accenti, diversi da quelli già presenti: prato, deserto, ghiaccio, spiaggia, notte, vulcano e gli ostacoli pecora, rotolacampo, palla, granchio, fantasma, tizzone.

## Formato di una pista (esempio reale)
```js
  {
    id: 'deserto', name: 'Deserto', theme: 'deserto', grip: 1, mover: 'rotolacampo',
    points: [
      [0, -70], [0, 10], [0, 90], [34, 142], [92, 146], [132, 104], [126, 48], [150, 0], [206, -4], [240, 44], [290, 72],
      [338, 36], [344, -30], [306, -84], [240, -98], [180, -122], [120, -118], [70, -150], [16, -136],
    ],
    pads: [{ f: 0.1, lat: 0 }, { f: 0.455, lat: 5 }, { f: 0.455, lat: -5 }, { f: 0.72, lat: 0 }], ramps: [{ f: 0.31, lat: 3, w: 8 }, { f: 0.745, lat: 0, w: 10 }], movers: [{ f: 0.24, amp: 9, speed: 0.9 }, { f: 0.55, amp: 9, speed: 1.1 }, { f: 0.9, amp: 8, speed: 1 }],
  },
```
- `points`: punti [x, z] in metri di una curva chiusa e morbida (Catmull-Rom); l'ultimo punto si ricollega al primo.
- `f`: posizione lungo il giro da 0 a 1. `lat`: metri a destra del centro (negativo = sinistra).
- `pads`: strisce turbo. `ramps`: rampe, `w` è la larghezza. `movers`: ostacoli che attraversano la pista, `amp` è l'ampiezza in metri.
- `grip`: 1 = asfalto, 0.4 = ghiaccio.

## Limiti obbligatori
- 15-20 punti, a 40-80 metri l'uno dall'altro; lunghezza totale 950-1200 metri.
- I primi tre punti sono [0, -80], [0, 0], [0, 80]: è il rettilineo di partenza e si percorre verso z crescente. L'ultimo punto deve arrivarci senza angoli bruschi.
- Raggio di ogni curva almeno 25 metri. Tratti diversi della pista distanti almeno 50 metri. Nessun incrocio.
- Rampe solo su rettilinei, con altri 30 metri dritti dopo. Niente rampe, strisce o ostacoli con `f` sotto 0.08.
- Le scatole degli oggetti stanno a f = 0.13, 0.38, 0.60, 0.84: tieni gli ostacoli ad almeno 0.03 da lì.
- `lat` tra -6 e 6; `w` tra 8 e 10; `amp` tra 6 e 9; `speed` tra 0.6 e 1.1.

## Formato dei colori (esempio reale)
```js
  deserto: { top: '#d9502e', low: '#ffd08a', light: ['#fff0d8', '#d08a4a', 1.9], sun: ['#ffc27a', 2.6], ground: ['#e3ad63', '#d9a057', '#ecbb74'], verge: '#f0c988', road: '#6b5148', line: '#fff0d0', curb: '#c2452d', wall: ['#c2452d', '#ffe2b0'], plant: 'cactus', leaves: ['#3f8a4d', '#4f9c55', '#357a45'], bush: ['#b8683c', '#a55a34', '#cf8350'], hill: ['#c9643a', '#b85530', '#d97a4a'], clouds: '#ffe1b8' },
```
`plant` può essere solo 'albero', 'cactus', 'abete' o 'palma'. Per una pista notturna usa `stars: true` al posto di `clouds`.

## Formato delle forme 3D
`{ "tipo": "sfera", "misure": [0.6], "posizione": [0, 1, 0], "rotazione": [0, 0, 0], "colore": "#ff7a1f" }`
Misure in metri: sfera [raggio], scatola [larghezza, altezza, profondità], cilindro [raggio sopra, raggio sotto, altezza], cono [raggio, altezza], anello [raggio, spessore]. Posizione [x, y, z] con y in alto e z in avanti. Rotazione in gradi.

## Cosa abbiamo imparato dalle prime tre
- Strada e terreno troppo scuri non si leggono dal divano: tieni `road` e `ground` ben distinti tra loro e almeno a metà luminosità, anche di notte.
- Gli ostacoli piccoli non si vedono: usa quasi tutti i 2,5 metri, con colori che stacchino dalla strada.
- Con la Molla si salta per 53 metri: ogni pista deve avere almeno due tratti quasi dritti di 60 metri.
- La Colla è larga 9 metri su 18: evita rampe o strisce turbo obbligate subito dopo una curva.

## Compiti
1. Proponi 10 idee molto diverse tra loro e dalle sei piste esistenti, due righe ciascuna. Scegli le 4 migliori: una facile e veloce per chi inizia, una tecnica per chi ha già giocato, una scivolosa ma chiara (`grip` tra 0.45 e 0.7), una spettacolare con almeno 3 rampe.
2. Per ognuna scrivi l'oggetto pista completo. I quattro tracciati devono avere forme davvero diverse: descrivi la forma in una riga prima dei dati.
3. Per ognuna scrivi i colori completi. Le quattro devono distinguersi al primo sguardo in un riquadro di 140 pixel.
4. Per ognuna inventa un ostacolo mobile buffo, con al massimo 8 forme, e scrivi in `nome` come lo direbbe il telecronista, con l'articolo (esempio: "una palla di neve").
5. Per ognuna indica 3 momenti: dove si sorpassa, dove si rischia, dove conviene la Molla.
6. Calcola lunghezza, raggio minimo e distanza minima tra tratti. Se puoi eseguire codice, fallo davvero; altrimenti scrivi che è una stima. Correggi prima di rispondere.
7. Chiudi con una tabella: pista, difficoltà 1-5, lunghezza, rampe, momento più divertente.

## Consegna: un solo file, `piste.json`
Un elenco di 4 elementi. I compiti 1, 5 e 7 restano nella chat, fuori dal file:
```json
[ { "pista": { "id": "", "name": "", "theme": "", "grip": 1, "mover": "", "points": [], "pads": [], "ramps": [], "movers": [] }, "colori": { }, "ostacolo": { "id": "", "nome": "", "forme": [] } } ]
```
`theme` è uguale all'`id` della pista, `mover` all'`id` dell'ostacolo. `colori` ha gli stessi campi dell'esempio.
