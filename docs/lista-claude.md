# Lista di lavoro di Claude

Aggiornata il 24 dicembre 2026. Claude e Gemini lavorano nello stesso momento.
Gemini consegna solo dati in `gemini/risposte/`; il codice lo tocca solo Claude. Regole in `gemini/LEGGIMI.md`.

## Fase 0. Prima di partire
- [ ] **Cronologia con Git:** un punto di ritorno prima di ogni unione.

## Fase 1. Mentre Gemini lavora (non dipende dalle sue consegne)
**Gli attacchi per i contenuti**, provati con dati finti:
- [ ] Piste, colori e ostacoli letti da file.
- [ ] Personaggi con viso e testa 3D letti da file; scelta sul telefono per 8 personaggi.
- [ ] Lettore musicale e suoni da file, con volume e muto.
- [ ] Telecronaca e battute sullo schermo.

**La serata:**
- [ ] **Pulsanti sopra la posizione:** "Schermo intero" ed "Esci dalla gara" coprono il numero in basso a destra a schermo diviso.
- [ ] **Più di 4 amici:** a fine gara l'ultimo lascia il posto a chi attende. *Fatto quando:* 6 telefoni ruotano da soli.
- [ ] **Classifica che non si perde** chiudendo la finestra.
- [ ] **Torneo** di 4 gare con podio finale.

**Solidità:**
- [ ] **Fluidità automatica:** se il Mac rallenta, cala la qualità e non la velocità.
- [ ] **Ritardo via internet** (misurati 50-190 ms): attenuarlo quando manca il canale diretto.
- [ ] **Sterzo inclinando il telefono**, facoltativo.

## Fase 2. Unione, una consegna alla volta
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

Per ogni unione: controllo automatico, punto di ritorno, inserimento, tutti i test, una gara intera. Se qualcosa si rompe si torna indietro solo di quella consegna.

## Fase 3. Chiusura
- [ ] Prova con telefoni veri insieme a Matteo: iPhone in Wi-Fi e con dati mobili, un Android.
- [ ] Prova su un Mac Apple Silicon, se ne troviamo uno.
- [ ] Nuova app Mac e pubblicazione online insieme, solo con l'ok di Matteo.
