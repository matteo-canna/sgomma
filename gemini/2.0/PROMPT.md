# Sgomma: contenuti per la 1.9 e la 2.0

## Il gioco
"Sgomma" è un gioco di kart 3D per serate tra amici. Lo schermo è un Mac, ogni telefono diventa il volante inquadrando un QR o scrivendo un codice. Giocano da 1 a 4 persone a schermo diviso, con turni fino a 8 amici; il computer guida i kart rimasti liberi. Una gara dura 3 giri, circa 100 secondi.
Contano divertimento immediato, risate e rivincite veloci, non il realismo. Stile: mondi e animali in 3D come giocattoli, colori pieni, pulsanti da giocattolo con bordo nero, interfaccia indaco con giallo #ffd21f e crema #fff6e2.
Già presenti (versione 1.8):
- piste (id): prato, deserto, ghiaccio, spiaggia, notte (Notte Stellata), vulcano, ciliegi (Parco Ciliegi), giungla (Giungla d'Oro), sapone (Valle Sapone), autunno (Bosco d'Autunno), merenda (Merenda Gigante), formaggio (Luna di Formaggio, gravità leggera), circo (Grande Circo);
- personaggi (id): volpe Zoe, orso Bruno, rana Gigi, pinguino Ugo, leone Milo, maiale Lola, gatto Cleo, coniglio Toto, elefante Otto, panda Momo, gufo Niki, camaleonte Bibi;
- oggetti: turbo, banana, razzo, scudo, bomba, fulmine, vernice, capogiro, molla, colla, calamita, soffio;
- modalità (id): gara, coppie, corona, stelle, pazza, patata;
- tribuna, scorciatoie su Prato, Deserto e Vulcano, replay, record personale, garage, album, tornei, premi;
- **nuovo:** ognuno sceglie il colore del kart fra 14 e due persone non hanno mai lo stesso, tranne nella Sfida a Coppie; toccandosi i kart si danno **sportellate**: si allargano senza girarsi e senza rallentare.
In arrivo:
- **computer con carattere** e tre livelli: facile, normale, tosto;
- **Kart-Calcio** (`calcio`): due contro due, un pallone gigante da spingere col kart, due porte, 3 minuti;
- **Campionato:** punti e vittorie degli amici restano fra una serata e l'altra;
- **suoni dal telefono**, corti e semplici, perché l'iPhone non vibra.

## Regole per tutti i compiti
- Tutto originale: niente nomi, personaggi, oggetti, musiche o grafica di Nintendo o di altri giochi.
- Testi in italiano semplice, adatti anche ai bambini. Chi gioca può essere chiunque: evita aggettivi e participi maschili o femminili riferiti a {nome}. Si ride insieme, mai di chi è ultimo.
- Svolgi i compiti nell'ordine. Non farmi domande: se manca qualcosa scegli tu e scrivilo in una riga.
- Un altro sviluppatore sta modificando il gioco nello stesso momento: consegna solo i file indicati, non proporre codice.
- Se hai accesso alla cartella del progetto, scrivi soltanto dentro `KKK Kart/gemini/risposte-2.0/`.
- Se la risposta è troppo lunga, fermati alla fine di un file completo e scrivi "CONTINUA": ti risponderò "vai". Non accorciare mai i dati.
- I formati sono fissi: non aggiungere, togliere o rinominare campi. JSON valido: virgolette doppie, niente commenti, niente virgola finale, niente puntini al posto dei dati.
- Se puoi eseguire codice, controlla davvero lunghezze, quantità e JSON prima di consegnare.

## Compito 1. Musiche: 5 file
Il gioco suona le note con un sintetizzatore: scrivi la musica come dati.
```json
{ "nome": "circo", "bpm": 150, "battute": 16, "tracce": [
  { "ruolo": "melodia", "onda": "square", "volume": 0.10, "note": [[0, "E5", 0.5], [0.5, "G5", 0.5]] },
  { "ruolo": "basso", "onda": "triangle", "volume": 0.18, "note": [[0, "C2", 1]] },
  { "ruolo": "ritmo", "onda": "noise", "volume": 0.08, "note": [[0, "cassa", 0.25], [1, "rullante", 0.25], [0.5, "piatto", 0.1]] }
], "ultimoGiro": { "bpm": 168, "traccia": { "ruolo": "contromelodia", "onda": "triangle", "volume": 0.08, "note": [[0, "G5", 0.5]] } } }
```
Ogni nota è [inizio in quarti, nota, durata in quarti], tempo 4/4: 16 battute = 64 quarti. Onde: square, triangle, sawtooth, sine, noise. Note da C1 a B7, con # o b. Nel ritmo solo cassa, rullante, piatto. Volumi fra 0.05 e 0.20, nessuna nota oltre la fine, ripetizione senza stacco.
- `musica-merenda.json`: da salotto, golosa e saltellante. 16 battute, con `ultimoGiro`.
- `musica-formaggio.json`: spaziale e buffa, ariosa. 16 battute, con `ultimoGiro`.
- `musica-circo.json`: marcetta da circo che inciampa e si rialza. 16 battute, con `ultimoGiro`.
- `musica-calcio.json`: da stadio, con battimani. 16 battute, `"ultimoGiro": null`.
- `musica-campionato.json`: sigla solenne ma giocosa per la classifica. 8 battute, `"ultimoGiro": null`.
Per ognuna: melodia, contromelodia, basso e ritmo, tutte le note per esteso.

## Compito 2. Suoni: `suoni-2.0.json`
```json
{ "sportellata": [ { "da": 220, "a": 90, "durata": 0.12, "onda": "square", "volume": 0.12, "ritardo": 0 } ] }
```
Frequenze in Hz fra 20 e 8000, tempi in secondi, da 1 a 5 toni per suono. Undici suoni:
`sportellata` (tonfo allegro), `sportellatona` (botta forte), `colore` (scelto un colore), `codice` (si entra nella stanza), `pallone` (colpito), `gol`, `palo`, `fischio` (inizio e fine partita), e tre per il telefono, brevissimi e fra 500 e 3000 Hz perché l'altoparlante è piccolo: `telpronto` (oggetto pronto), `telcolpo` (ti hanno colpito), `telsorpasso`.

## Compito 3. Testi: `testi-2.0.json`
```json
{ "telecronaca": { "sportellata": [], "gol": [], "parata": [], "autogol": [], "campionato": [] },
  "carattere": { "volpe": { "tipo": "furbo", "sorpasso": [], "sportellata": [], "ultimo": [] } },
  "regole": { "calcio": "", "campionato": "" },
  "titoli": [ { "nome": "", "testo": "", "misura": "vittorie", "quanto": 10 } ],
  "consigli": [],
  "premi": { "gol": { "titolo": "", "motivi": ["", ""] }, "autogol": { "titolo": "", "motivi": ["", ""] } } }
```
- `telecronaca`: 12 frasi per voce, massimo 45 caratteri, con {nome} una volta. In `sportellata` c'è anche {altro} una volta. `parata`: chi salva la porta.
- `carattere`: tutti e 12 i personaggi, usando gli id. `tipo` è uno fra `furbo`, `grintoso`, `prudente`, `pasticcione`: tre personaggi per tipo. Per ognuno 4 battute in prima persona per voce, massimo 40 caratteri, che facciano ridere e si riconoscano senza leggere il nome.
- `regole`: massimo 25 parole ciascuna.
- `titoli`: 12 titoli da conquistare nel campionato. Nome massimo 24 caratteri, testo massimo 60. `misura` è una fra vittorie, gare, podi, piste, personaggi, sorpassi, tamponi, scorciatoie, derapate, oggetti, volo, rimonta.
- `consigli`: 15 frasi, massimo 60 caratteri, solo su cose vere descritte qui sopra. Almeno 5 su colori, codice della stanza, sportellate e scorciatoie.
- `premi`: titolo massimo 24 caratteri, motivi massimo 60 con {nome} e {n}.

## Compito 4. Tornei e serate: `serate-2.0.json`
```json
{ "tornei": [ { "nome": "", "descrizione": "", "gare": [ { "pista": "circo", "modo": "gara" } ] } ],
  "tredici": { "descrizione": "", "ordine": [ { "pista": "prato", "modo": "gara" } ] },
  "sfide": [] }
```
- `tornei`: 6 tornei da 4 gare. Nome massimo 22 caratteri, descrizione massimo 60. Merenda, Formaggio e Circo compaiono almeno 3 volte ciascuna. Niente `calcio`.
- `tredici`: il Torneo dei Tredici Mondi, tutte e 13 le piste una volta sola, in un ordine che alterni calma e caos, con almeno 5 modalità diverse.
- `sfide`: 12 regole di casa a voce, massimo 70 caratteri, senza rischi per persone o telefoni.

## Compito 5. Immagini: 4 PNG, una alla volta
3D giocoso come un giocattolo ben fatto, luce calda, colori pieni, niente testo, nessuna persona reale. I personaggi devono essere quelli delle schermate, con gli stessi occhialini e fazzoletti.
1. `modo-calcio.png` 16:9: due contro due, un pallone gigante davanti a una porta, l'orso e la volpe che lo spingono.
2. `campionato.png` 16:9: una bacheca di legno con coppe e medaglie, un kart arancione accanto.
3. `coppa-campione.png` 1:1 su fondo #ffffff senza ombra: una coppa dorata a forma di ruota.
4. `invito-serata.png` 16:9: quattro animali sul divano con i telefoni in mano e lo schermo che li illumina.
Dopo ogni immagine controlla zampe e occhi, e rifalla se qualcosa non va.

## Compito 6. Critica della 1.8: `critica-1.8.md`
Allego le schermate di `gemini/2.0/schermate/`. Le ombre strane o le fasce azzurre in alto sono difetti delle foto: ignorale.
1. Per ogni schermata al massimo 2 problemi: dove, perché dà fastidio, correzione precisa. Se va bene scrivi "va bene".
2. I 10 problemi più gravi in ordine, con impatto 1-5 e fatica 1-5.
3. **Troppo movimento?** Il gioco ora è molto animato: quali 5 animazioni calmeresti, e quali 3 mancano.
4. **Colori:** quali coppie fra i 14 si confondono da 3 metri, o per chi distingue male i colori? Arancione #ff7a1f, Rosso #d63a4a, Verde #37b34a, Blu #2f7de1, Giallo #f2b705, Rosa #ff5ea8, Viola #934dff, Turchese #14c7b8, Azzurro #38c2ff, Argento #c8d4e6, Bronzo #b86d2e, Lime #a4de18, Nero #3f4658, Bianco #f4f1e8. Per ognuna proponi un ritocco.
5. **Primi 60 secondi** di chi entra scrivendo il codice, senza QR: dove si blocca?
6. **Kart-Calcio:** disegna le regole. Campo, porte, come si segna, cosa succede dopo un gol, quali oggetti tenere, come evitare le mischie noiose. Massimo una pagina.

## Consegna
Tredici file: 5 musiche, `suoni-2.0.json`, `testi-2.0.json`, `serate-2.0.json`, `critica-1.8.md`, 4 immagini, più una riga finale con ciò che non sei riuscito a fare e una con le scelte prese da solo.
