# Lista di lavoro di Claude, versione 0.5

Aggiornata il 25 dicembre 2026. La 0.4.0 è pubblicata (punto di ritorno `v0.4.0`). La lista precedente è in `docs/lista-0.3-0.4.md`.
Claude e Gemini lavorano insieme: Gemini consegna solo dati in `KKK Kart/gemini/risposte-0.5/`, il codice lo tocca solo Claude. Regole in `gemini/0.5/LEGGIMI.md`.

## Fase 1. Mentre Gemini lavora
**Leggibilità dal divano**
- [ ] Posizione e giro in riquadri scuri, più grandi, lontani dai bordi.
- [ ] Telecamera più alta quando si gioca in tre o quattro.
- [ ] Mappa: puntini più grandi per le persone, contorno netto.
- [ ] Casella dell'oggetto nascosta quando è vuota, con un lampo quando arriva qualcosa.
- [ ] Bordo viola sul riquadro di chi ha il capogiro, rosa per chi è sulla colla.
- [ ] Frecce gialle all'esterno delle curve strette.
- [ ] Scritta "CPU" sui kart del computer, in attesa e all'arrivo.
- [ ] A fine gara: sfondo sfocato, senza la riga dello schermo diviso.

**Telefono**
- [ ] Muso e nome al posto dei millisecondi; resta un pallino di stato.
- [ ] Tasto oggetto che pulsa quando è pronto, più lontano dal Gas.
- [ ] "Gas automatico" facoltativo, per i bambini.

**Sfida a Coppie**
- [ ] Scelta della modalità e delle squadre dal telefono; il computer completa le coppie.
- [ ] Regole: oggetti che non colpiscono il compagno, spinta amica tamponandolo, punti sommati.
- [ ] Punteggio di squadra sullo schermo, segno sopra il compagno, bordo della squadra sul telefono.
- [ ] Prove automatiche delle regole e gare simulate, con nomi e suoni provvisori.

**Attacchi per Gemini**
- [ ] Musica propria per ogni pista, con quella attuale di riserva.
- [ ] Conteggi per i premi di fine serata (ostacoli, testacoda, derapate, sorpassi) e schermata dei premi, con testi provvisori.
- [ ] Voto con 8 piste, sul Mac e sul telefono.

## Fase 2. Unione, una consegna alla volta
| Ordine | Consegna | Cosa verifico |
|---|---|---|
| 1 | `testi-serata.json` | Lunghezze, parole neutre, premi giusti |
| 2 | `musica-*.json`, `suoni-serata.json` | Ripetizione, volume, nessun accavallamento |
| 3 | Immagini | Peso, scritte, angolo della versione libero |
| 4 | `piste.json` | 20 gare simulate per pista, leggibilità, spazio per Molla e Colla |
| 5 | `critica-0.4.md` | Ogni problema verificato nel gioco prima di correggerlo |

Ogni consegna è indipendente: se una tarda, si pubblica senza. Dopo ogni unione: prove automatiche, una gara, punto di ritorno.

## Fase 3. Chiusura
- [ ] Equilibrio di personaggi e oggetti misurato di nuovo, anche a coppie.
- [ ] Prove complete con telefoni simulati e aggiornamento da 0.4 a 0.5 in locale.
- [ ] Pubblicazione, solo con l'ok di Matteo. Se cambiano `electron/`, `server/` o `shared/` serve anche un DMG nuovo.

## Da provare con Matteo
- [ ] iPhone vero in Wi-Fi e con dati mobili, sterzo inclinato, un Android.
- [ ] Volume e suoni, compresi Molla e Colla.
- [ ] Un Mac Apple Silicon, se ne troviamo uno.
