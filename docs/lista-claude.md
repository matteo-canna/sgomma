# Lista di lavoro di Claude

Aggiornata il 24 dicembre 2026. Claude e Gemini lavorano nello stesso momento.
Gemini consegna solo dati in `gemini/risposte/`; il codice lo tocca solo Claude. Regole in `gemini/LEGGIMI.md`.

## Fase 0. Prima di partire
- [x] **Cronologia con Git:** la 0.2 è il punto di ritorno `v0.2.0`; il lavoro nuovo sta sul ramo `serata-0.3`.

## Fase 1. Mentre Gemini lavora (fatta il 24 dicembre 2026)
**Gli attacchi per i contenuti**, in `src/contenuti/`, provati con dati finti:
- [x] Piste, colori e ostacoli.
- [x] Personaggi con viso e testa 3D; scelta sul telefono per 8 personaggi.
- [x] Lettore musicale e suoni; volume pieno, basso o spento dal Mac e dal telefono del primo giocatore.
- [x] Telecronaca sullo schermo, battute sul telefono e sul podio.

**La serata:**
- [x] Pulsanti che non coprono più la posizione.
- [x] Turni automatici da 5 a 8 amici: chi arriva ultimo lascia il posto. Nel torneo si cambia alla fine.
- [x] Classifica che resta per 12 ore anche chiudendo il gioco.
- [x] Torneo di 4 gare con podio.

**Solidità:**
- [x] Fluidità automatica: cala il dettaglio, e se non serve torna nitido. Provata con numeri simulati, non su un Mac lento.
- [x] Anticipo dello sterzo quando manca il canale diretto: errore medio da 0,20 a 0,08 con 80 ms simulati.
- [x] Sterzo inclinando il telefono, facoltativo. Da provare su un telefono vero.

## Fase 2. Unione, una consegna alla volta
**Fatta il 25 dicembre 2026**, tranne gli oggetti.
- [x] Testi, musica e suoni; tolto il maschile per chi gioca, conto alla rovescia diviso in singole note.
- [x] Piste: 20 gare simulate ciascuna nelle prove automatiche; Notte e Vulcano schiariti.
- [x] Personaggi: velocità riequilibrate, ognuno vince tra il 22% e il 28% delle gare simulate.
- [x] Immagini: icona, copertina, coppa, vedute per il voto. Spiaggia, Notte e Vulcano sono riprese dal gioco.
- [x] Critica, prime correzioni: riquadri colorati, vernice ai lati, nome di chi fa partire la gara, conferma prima di azzerare.
- [ ] Critica, il resto: posizione e giro più leggibili, telecamera più alta in quattro, puntini della mappa.
- [ ] Oggetti: Gemini consiglia Molla e Colla. Modalità: Sfida a Coppie.
- [ ] Immagini mancanti: prompt in `gemini/7-immagini-mancanti.md`.

Ordine dal meno rischioso al più delicato. Ogni riga è indipendente: se una consegna tarda, si passa alla successiva.

| Ordine | Consegna | Cosa verifico |
|---|---|---|
| 1 | `testi.json` | Lunghezza sullo schermo |
| 2 | `musica-*.json`, `suoni.json` | Ripetizione senza stacchi, volume |
| 3 | `piste.json` | 20 gare simulate per pista |
| 4 | `personaggi.json` | Equilibrio in gare simulate, visi leggibili |
| 5 | Immagini | Peso e aspetto |
| 6 | `oggetti.json` | Da programmare uno per uno: scelta con Matteo |
| 7 | `critica.md` | Ogni problema verificato nel gioco prima di correggerlo |

Per ogni unione: copia in `src/contenuti/` (i cinque brani diventano un solo `musica.json`), controllo automatico, punto di ritorno, inserimento, tutti i test, una gara intera. Se qualcosa si rompe si torna indietro solo di quella consegna.

## Fase 3. Chiusura
- [ ] Prova con telefoni veri insieme a Matteo: iPhone in Wi-Fi e con dati mobili, un Android.
- [ ] Prova su un Mac Apple Silicon, se ne troviamo uno.
- [ ] Nuova app Mac e pubblicazione online insieme, solo con l'ok di Matteo.
