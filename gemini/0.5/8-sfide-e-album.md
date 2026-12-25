# Sfide, album e allenamento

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

Il tuo ruolo: progettista di obiettivi per un gioco da divano. Gli obiettivi devono far ridere e dare una scusa per un'altra partita, mai far sentire esclusi i più lenti.

## Cosa può misurare il gioco
Sfide, traguardi e patenti possono usare SOLO queste misure: `ostacoli` (ostacoli centrati), `colpito` (volte in testacoda), `colla` (volte sulla colla), `salti` (atterraggi), `derapate`, `sorpassi`, `barriere` (urti contro il muro), `erba` (secondi fuori pista), `oggetti` (oggetti usati), `rimonta` (posizioni recuperate), `testa` (secondi al primo posto), `coda` (secondi all'ultimo posto), `parate` (colpi fermati con lo scudo), `tamponi` (urti dati agli altri), `volo` (secondi in aria), `clacson` (colpi di clacson), `vittorie`, `gare` (gare finite), `podi` (tra i primi tre), `piste` (piste diverse giocate), `personaggi` (personaggi diversi usati).
`dove` vale "gara" se si conta in una sola gara, "serata" se si somma. Una gara dura circa 100 secondi; in media una persona usa 5-8 oggetti, prende 1-3 testacoda, fa 4-10 derapate.

## Compiti
1. **40 sfide lampo**, proposte a caso prima di una gara: nome (massimo 22 caratteri), testo (massimo 60), misura, quantità, dove, difficoltà 1-3. Almeno 15 devono poter riuscire a chi arriva ultimo.
2. **30 figurine dell'album**, che restano per sempre: nome, testo, misura, quantità, rarità (comune, rara, epica) e un'icona nel formato sotto. 15 comuni, 10 rare, 5 epiche.
3. **8 patenti** da principiante a leggenda, in base a `gare` in totale, con nome buffo e neutro (massimo 22 caratteri).
4. **Allenamento** in 8 passi per chi non ha mai giocato, in quest'ordine: `gas`, `sterzo`, `derapata`, `oggetto`, `striscia`, `rampa`, `scudo`, `traguardo`. Per ognuno: istruzione sul Mac (massimo 70 caratteri), promemoria sul telefono (massimo 35), frase quando riesce (massimo 35).
5. **6 sfide di coppia** da fare insieme al compagno, stesso formato delle sfide lampo, con `dove` sempre "gara": la quantità è la somma dei due.
6. Controlla che ogni quantità sia raggiungibile con i numeri qui sopra, e che nomi e id siano tutti diversi.

## Formato delle icone
Solo le forme interne di un disegno 64 per 64: path, circle, ellipse, rect, g; contorno #16181d spesso 3.5, colori pieni, massimo 8 elementi, leggibile a 40 pixel, apici singoli.

## Consegna: un solo file, `sfide.json`
```json
{ "lampo": [ { "id": "", "nome": "", "testo": "", "misura": "derapate", "quanto": 5, "dove": "gara", "difficolta": 1 } ],
  "coppia": [ { "id": "", "nome": "", "testo": "", "misura": "derapate", "quanto": 10, "dove": "gara", "difficolta": 1 } ],
  "album": [ { "id": "", "nome": "", "testo": "", "misura": "vittorie", "quanto": 1, "rarita": "comune", "icona": "<circle ... />" } ],
  "patenti": [ { "nome": "", "gare": 0 } ],
  "allenamento": { "gas": { "mac": "", "telefono": "", "riuscito": "" } } }
```
