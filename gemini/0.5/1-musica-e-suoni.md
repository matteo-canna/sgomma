# Musica e suoni, seconda parte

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

Il tuo ruolo: compositore per videogiochi.
Il gioco non usa file audio: suona le note con un sintetizzatore nel browser. Scrivi la musica come dati.

## Formato di un brano
```json
{ "nome": "prato", "bpm": 150, "battute": 16, "tracce": [
  { "ruolo": "melodia", "onda": "square", "volume": 0.10, "note": [[0, "E5", 0.5], [0.5, "G5", 0.5]] },
  { "ruolo": "basso", "onda": "triangle", "volume": 0.18, "note": [[0, "C2", 1]] },
  { "ruolo": "ritmo", "onda": "noise", "volume": 0.08, "note": [[0, "cassa", 0.25], [1, "rullante", 0.25], [0.5, "piatto", 0.1]] }
] }
```
Ogni nota è [inizio in quarti dall'inizio del brano, nota, durata in quarti]. Tempo 4/4, quindi 16 battute = 64 quarti. Onde ammesse: square, triangle, sawtooth, sine, noise.

## Formato di un effetto sonoro
```json
{ "votato": [ { "da": 660, "a": 220, "durata": 0.6, "onda": "square", "volume": 0.12, "ritardo": 0 } ] }
```
`da` e `a` sono le frequenze iniziale e finale in Hz, i tempi sono in secondi. Fino a 5 toni per effetto.

Note ammesse: da C1 a B7, con # o b. Nel ritmo solo cassa, rullante, piatto.

## Compiti
1. Scrivi 3 brani di pista, 16 battute, che si ripetano senza stacco: "spiaggia" (estivo, saltellante), "notte" (misterioso ma allegro, con luccichii acuti), "vulcano" (teso, incalzante, ritmo forte). Per ognuno: melodia, contromelodia, basso e ritmo, tutte le note per esteso, più l'ultimo giro (più veloce, con una traccia in più).
2. Scrivi 3 brani di modalità, 16 battute: "corona" (regale e buffo, da inseguimento), "stelle" (scintillante, da conto alla rovescia), "pazza" (cambia carattere ogni 4 battute).
3. Scrivi "coppie", 8 battute, da sfida tra due squadre, e "premi", 8 battute, da cerimonia comica di fine serata.
4. Scrivi 16 effetti sonori: `squadra` (squadre pronte), `spinta` (il compagno ti lancia), `pareggio`, `premio`, `conferma` (tocco di un pulsante), `quasi` (a un soffio da chi precede), `corona` (la prendi), `coronapersa`, `stella` (una stella), `stellona` (vale 3), `regola` (parte una mini-regola), `scade` (ultimi 10 secondi), `traguardo` (sfida riuscita), `calamita` (aggancio), `soffio` (onda d'aria), `tamponamento` (colpo buffo).
5. Scrivi 8 clacson, uno per personaggio, che facciano ridere e si riconoscano a occhi chiusi: volpe, orso, rana, pinguino, leone, maiale, gatto, coniglio. Durata totale massima 0,8 secondi.
6. Controlla ogni brano: nessuna nota oltre la fine, volumi delle tracce tra 0.05 e 0.20, melodie diverse tra loro e che non ricordino brani famosi. Se puoi eseguire codice, verifica davvero i JSON.
7. Chiudi con una tabella: brano, bpm, umore, momento più riconoscibile.

## Consegna: dieci file
- `musica-spiaggia.json`, `musica-notte.json`, `musica-vulcano.json`: formato sopra, con in più `"ultimoGiro": { "bpm": 165, "traccia": { "ruolo": "", "onda": "", "volume": 0.1, "note": [] } }`.
- `musica-corona.json`, `musica-stelle.json`, `musica-pazza.json`, `musica-coppie.json`, `musica-premi.json`: stesso formato, con `"ultimoGiro": null`.
- `suoni-serata.json`: i 16 effetti, con le chiavi scritte sopra, da 1 a 5 toni ciascuno.
- `clacson.json`: gli 8 clacson, con l'id del personaggio come chiave, da 1 a 5 toni ciascuno.
Un blocco di codice per file, con il nome del file sopra.
