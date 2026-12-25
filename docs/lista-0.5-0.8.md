# Lista di lavoro di Claude: dalla 0.5 alla 0.8

Archiviata il 25 dicembre 2026; quella in uso è `lista-claude.md`. La 0.8.0 è pubblicata (punto di ritorno `v0.8.0`; quello precedente è `v0.4.0`). La lista precedente è in `docs/lista-0.3-0.4.md`.
Uscite complete e giocabili da sole: con l'aggiornamento automatico conviene pubblicare spesso.
Gemini consegna solo dati in `KKK Kart/gemini/risposte-0.5/`, il codice lo tocca solo Claude. Regole in `gemini/0.5/LEGGIMI.md`.

## Uscita 0.5: si legge dal divano, si gioca a coppie
**Schermo del Mac**
- [x] Posizione e giro in riquadri scuri, più grandi, lontani dai bordi.
- [x] Telecamera più alta quando si gioca in tre o quattro.
- [x] Mappa: puntini più grandi per le persone, contorno netto.
- [x] Casella dell'oggetto nascosta quando è vuota, con un lampo quando arriva qualcosa.
- [x] Bordo viola per chi ha il capogiro, rosa per chi è sulla colla.
- [x] Segni oltre ai colori (forma o iniziale) per chi confonde rosso e verde.
- [x] Frecce gialle all'esterno delle curve strette.
- [x] Avviso "arriva un razzo" con la direzione, e distacco da chi precede.
- [x] Scritta "CPU" sui kart del computer, in attesa e all'arrivo.
- [x] A fine gara: sfondo sfocato, senza la riga dello schermo diviso.

**Telefono**
- [x] Muso e nome al posto dei millisecondi; resta un pallino di stato.
- [x] Tasto oggetto che pulsa quando è pronto, più lontano dal Gas.
- [x] Tasto clacson.
- [x] Aiuti facoltativi per ogni giocatore: gas automatico e sterzo assistito, per i bambini.

**Sfida a Coppie**
- [x] Scelta della modalità dal telefono del primo giocatore; squadre a caso o a scelta; il computer completa le coppie.
- [x] Oggetti che non colpiscono il compagno, spinta amica tamponandolo, punti sommati.
- [x] Punteggio di squadra, segno sopra il compagno, bordo della squadra sul telefono.
- [x] Torneo a coppie di 4 gare.

**Da Gemini, unito il 25 dicembre 2026:** musica di Spiaggia, Notte Stellata, Vulcano e Coppie; suoni; clacson; telecronaca; 21 coppie di nomi; miniature delle tre piste.
**Dalla critica:** giallo solo sulla pista in testa, tratteggio se c'è parità, quarto posto sul podio, vernice meno coprente in quattro, bottone Torneo, conferma prima di abbandonare un torneo.
**Archiviato in `gemini/0.5/consegne/` per la 0.6:** musica di corona, stelle, gara pazza e premi; suoni, premi, regole, consigli, penitenze e cori.

## Uscita 0.8.0: raccoglie 0.6, 0.7 e 0.8
Le tre uscite escono insieme, perché i contenuti di Gemini sono arrivati tutti nella stessa notte.

## Uscita 0.6: serate sempre diverse
- [x] **Base comune delle modalità:** durata, punteggio, condizione di vittoria e schermate separate dalla gara normale, così ogni modalità nuova non tocca le altre.
- [x] **Acchiappa Corona:** 2 minuti, un punto al secondo a chi la tiene, furto con contatto od oggetto, computer che insegue.
- [x] **Caccia alle Stelle:** 90 secondi, stelle da 1 e 3 punti, stelle che cadono a chi viene colpito, finale doppio.
- [x] **Gara Pazza:** una mini-regola ogni 15 secondi (gravità, dimensioni, velocità, oggetti per tutti), con avviso prima.
- [x] **Oggetti:** Calamita (traina e ruba) e Soffio (spinge e respinge i razzi), già progettati da Gemini.
- [x] **Regolatore del caos:** calmo, normale, scatenato; cambia quante scatole ci sono e quali oggetti escono.
- [x] **Tornei pronti** con piste e modalità miste, scelti dal telefono.
- [x] **Premi buffi di fine serata:** 16 conteggi durante le gare e cerimonia finale.
- [x] Consigli e penitenze sul telefono di chi aspetta il turno.

**Da Gemini:** mini-regole, schemi di stelle, tornei, premi, musica e immagini delle modalità.

## Uscita 0.7: garage, personaggi e piste
- [x] **Garage sul telefono:** carrozzeria, cappello e adesivo; solo aspetto, nessun vantaggio. Il telefono ricorda la scelta.
- [x] **12 personaggi:** scelta comoda anche su schermi piccoli, velocità riequilibrate.
- [x] **10 piste:** voto a pagine, e "scegli per noi" che evita quelle appena fatte.
- [x] **Piste allo specchio e di notte:** varianti ricavate da quelle esistenti, provate una per una.
- [x] Fluidità: misurare quattro kart decorati sulla pista più pesante e alleggerire dove serve.

**Da Gemini:** 4 piste, 4 personaggi, carrozzerie, cappelli, adesivi, immagine del garage.

## Uscita 0.8: un motivo per un'altra partita
- [x] **Sfide lampo** prima della gara, con un piccolo punto bonus per la serata.
- [x] **Album delle figurine** e patenti, conservati sul telefono di ognuno.
- [x] **Allenamento** di un minuto per chi non ha mai giocato, anche mentre gli altri si collegano.
- [x] **Cartolina della serata:** immagine con classifica e premi, da salvare e mandare in chat.

**Da Gemini:** sfide, figurine, patenti, passi dell'allenamento.

## Immagini in arrivo da Gemini (0.8.1)
- [ ] `cerimonia.png`, `album.png` e gli 8 `esulta-*.png`: non generate per quota esaurita. Il codice le usa da solo appena sono in `src/img/` come webp.

## Uscita 0.9: rimandate, non dipendono da Gemini
- [ ] **Scorciatoie rischiose** su due piste: passaggi stretti che convengono solo a chi li centra.
- [ ] **Mondo più vivo:** polvere, gocce, coriandoli, segni delle gomme, tifosi a bordo pista.
- [ ] **Replay degli ultimi 6 secondi** all'arrivo, al rallentatore.
- [ ] **Giro fantasma:** corsa contro il proprio tempo migliore, per chi gioca da solo.

## In ogni uscita
- [ ] Unione di una consegna alla volta: controllo automatico, correzioni, prove, punto di ritorno.
- [ ] Regole nuove con prove automatiche; 20 gare simulate per pista e modalità.
- [ ] Equilibrio misurato di nuovo: ogni personaggio vicino al 25% di vittorie, nessun oggetto dominante.
- [ ] Prove con quattro telefoni simulati, a schermo grande e nella finestra minima.
- [ ] Aggiornamento dalla versione precedente provato in locale.
- [ ] Documenti aggiornati. Pubblicazione solo con l'ok di Matteo.
- [ ] Se cambiano `electron/`, `server/` o `shared/` serve anche un DMG nuovo: cerco di evitarlo.

Se una consegna di Gemini tarda, l'uscita parte con contenuti provvisori scritti da Claude.

## Da provare con Matteo
- [ ] iPhone vero in Wi-Fi e con dati mobili, sterzo inclinato, un Android.
- [ ] Volume e suoni, compresi Molla e Colla.
- [ ] Una serata vera con almeno quattro persone, usando le prove scritte in `critica-0.4.md`.
- [ ] Un Mac Apple Silicon, se ne troviamo uno.
