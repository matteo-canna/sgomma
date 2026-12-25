# Testi, sfide e figurine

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

Il tuo ruolo: autore comico per un telecronista che si legge in due secondi da tre metri di distanza.

## Cosa può misurare il gioco
`ostacoli` (ostacoli centrati), `colpito` (testacoda), `colla` (volte sulla colla), `salti`, `derapate` (solo quelle lunghe: la derapata parte da sola in curva a tutta velocità), `sorpassi`, `barriere` (urti contro il muro), `erba` (secondi fuori pista), `oggetti` (oggetti usati), `rimonta` (posizioni recuperate), `testa` (secondi al primo posto), `coda` (secondi all'ultimo posto), `parate` (colpi fermati con lo scudo), `tamponi` (urti dati agli altri), `volo` (secondi in aria), `clacson`, `vittorie`, `gare` (gare finite), `podi`, `piste` (piste diverse), `personaggi` (personaggi diversi).
Nuove con questo giro: `passaggi` (patate passate), `scoppi` (patate scoppiate in mano), `scorciatoie` (prese bene), `voti` (voti dati dalla tribuna).
`dove` vale "gara" se si conta in una sola gara, "serata" se si somma. In media, in una gara, una persona usa 5-8 oggetti, prende 1-3 testacoda, fa 4-9 derapate lunghe.

## Compiti
1. **Telecronaca**: 12 frasi per ognuna di queste 9 situazioni, massimo 45 caratteri, tutte diverse, con {nome} esattamente una volta: `patata` (la passa), `scoppio` (gli scoppia in mano), `regalo` (la tribuna lo aiuta), `dispetto` (la tribuna gli fa uno scherzo), `scorciatoia` (la prende bene), `sbaglia` (sbaglia la scorciatoia), `record` (tempo migliore), `rivale` (supera chi lo ha battuto prima; contiene anche {altro} una volta), `replay` (commento all'arrivo rallentato).
2. **Regole**: Patata Bollente e Tribuna spiegate in massimo 30 parole ciascuna.
3. **20 consigli** nuovi per chi aspetta, massimo 60 caratteri: solo cose vere, ricavate dalle descrizioni qui sopra.
4. **12 titoli per la cartolina della serata**, massimo 28 caratteri (esempio: "Il divano ha un nuovo re": evita però il genere).
5. **20 sfide lampo**, di cui almeno 8 con le misure nuove e almeno 8 che possono riuscire a chi arriva ultimo: nome (massimo 22 caratteri), testo (massimo 60), misura, quantità, dove, difficoltà 1-3.
6. **15 figurine** nuove dell'album: 8 comuni, 5 rare, 2 epiche. Almeno 6 con le misure nuove.
7. **4 premi buffi** per le misure nuove: titolo (massimo 24 caratteri) e 2 motivi (massimo 60) con {nome} e {n}. Il motivo si legge da solo, accanto al muso.
8. Rileggi tutto ad alta voce e sostituisci le frasi che non fanno sorridere. Controlla che nomi e id siano tutti diversi.

## Formato delle icone delle figurine
Solo le forme interne di un disegno 64 per 64: path, circle, ellipse, rect, g; contorno #16181d spesso 3.5, colori pieni, massimo 8 elementi, leggibile a 40 pixel, apici singoli.

## Consegna: un solo file, `testi-1.0.json`
```json
{ "telecronaca": { "patata": [], "scoppio": [], "regalo": [], "dispetto": [], "scorciatoia": [], "sbaglia": [], "record": [], "rivale": [], "replay": [] },
  "regole": { "patata": "", "tribuna": "" }, "consigli": [], "cartolina": [],
  "lampo": [ { "id": "", "nome": "", "testo": "", "misura": "derapate", "quanto": 5, "dove": "gara", "difficolta": 1 } ],
  "album": [ { "id": "", "nome": "", "testo": "", "misura": "vittorie", "quanto": 1, "rarita": "comune", "icona": "<circle ... />" } ],
  "premi": { "passaggi": { "titolo": "", "motivi": ["", ""] }, "scoppi": {}, "scorciatoie": {}, "voti": {} } }
```
`scoppi`, `scorciatoie` e `voti` hanno gli stessi campi di `passaggi`.
