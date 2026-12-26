# Lista di lavoro di Claude: dalla 1.0 alla 1.2

**Fatta** il 26 dicembre 2026, tutta insieme nella 1.2.0. Le consegne di Gemini sono state unite nella 1.2.1: musiche, suoni, testi, sfide, figurine, tribuna, mini-regole, tornei e tre immagini. Grande Circo, la tredicesima pista, è nella 1.3.0. Restano fuori: Monte Formaggio (doppione della Luna di Formaggio), le sue scorciatoie (ci sono già quelle misurate), i quattro animali che esultano (ne mancano otto) e il palco (i premi sono già in scena).

Scritta il 25 dicembre 2026, partendo dalla 0.9.3 pubblicata. La lista precedente è in `docs/lista-0.5-0.8.md`.
Obiettivo: serate con amici. Partite immediate, più caos, nessuno che si annoia mentre aspetta.
Gemini consegna solo dati in `KKK Kart/gemini/risposte-1.0/`, il codice lo tocca solo Claude. Regole in `gemini/1.0/LEGGIMI.md`.

## Prima di tutto: fare spazio
Il pacchetto pesa 26,07 MB e il limite di Cloudflare è 26,21: restano 147 KB. Senza questo passo non entrano né immagini né piste nuove.
- [x] Alleggerire modelli e texture senza differenze visibili, con foto prima e dopo. Obiettivo: almeno 3 MB liberi.
- [x] Il formato del pacchetto non cambia, così le app già installate continuano ad aggiornarsi da sole.

## Uscita 1.0: nessuno resta a guardare
- [x] **Tribuna:** chi aspetta vota dal telefono un regalo o un dispetto ogni 20 secondi; avviso sul Mac.
- [x] **Patata Bollente:** modalità nuova da 2 minuti, con computer che inseguono e scappano.
- [x] **Cerimonia dei premi in scena:** oggi è un elenco fermo. Un premio alla volta, col pilota vero che esulta. Il nome non si ripete più due volte nella stessa riga.
- [x] **Rivalità:** il gioco ricorda chi ha battuto chi nella serata e lo dice prima del via.
- [x] **Musica propria** per Ciliegi, Giungla, Sapone e Autunno, che oggi usano quella di altre piste.
- [x] **Caricamento della pista senza blocchi:** oggi il Mac può fermarsi fino a 2 secondi durante il conto alla rovescia. Costruire il mondo a pezzi.
- [x] **Regolatore della grafica più attento:** oggi guarda solo la scheda grafica; deve reagire anche ai fotogrammi persi per colpa del processore.
- [x] **Segnali sull'iPhone:** Safari non fa vibrare il telefono, quindi colpi e oggetti si segnalano con lampi e movimento del tasto.

**Da Gemini:** tribuna, patata, tornei e scalette (5), musica e suoni (1), critica (6), testi (2).

## Uscita 1.1: più vivo e più da raccontare
- [x] **Replay** degli ultimi 6 secondi, al rallentatore, saltabile con un tocco.
- [x] **Mondo più vivo:** tifosi che si alzano quando passa il gruppo, gocce, polvere, scie, coriandoli all'arrivo.
- [x] **Volti che cambiano:** occhi e testa del pilota reagiscono a colpi, sorpassi e vittoria.
- [x] **Cartolina della serata** con titoli nuovi e il momento più buffo.
- [x] 20 sfide lampo, 15 figurine e 4 premi buffi nuovi.
- [x] Le correzioni più gravi della critica di Gemini. Fatte nella 1.2.1: bordi di squadra, mini-regola spiegata coi secondi, scelta della modalità in vista, nome dell'oggetto, trombetta, mappa senza pallini coperti, decimi a pari merito, CPU sul podio, album più chiaro. Non fatte: distacchi nascosti in quattro, sfondo scuro del telecomando, anteprima ferma del kart per risparmiare batteria.

**Da Gemini:** testi e figurine (2), immagini (3).

## Uscita 1.2: strade nuove
- [x] **Scorciatoie rischiose** su Prato, Deserto e Vulcano: convengono solo a chi le centra; il computer ci prova ogni tanto.
- [x] **Due piste nuove**, modellate in Blender: Merenda Gigante (larga e facile) e Luna di Formaggio (quattro rampe, gravità 0,6). Idee di Claude: le descrizioni di Gemini non c'erano.
- [x] **Corsa contro il proprio record** per chi gioca da solo, con un kart trasparente.
- [x] Equilibrio misurato di nuovo su dodici piste. 2400 gare: ogni pilota vince fra il 23 e il 27%.

**Da Gemini:** piste e scorciatoie (4).

## In ogni uscita
- [x] Regole nuove con prove automatiche, viste fallire prima di fidarsene (sicuro solo per la gravità lunare; le altre passano).
- [ ] **60 fps in quattro** su tutte le piste, misurati alla partenza e in gara a Mac caldo. Da misurare sul Mac: qui è verificato solo che le piste nuove costano meno della media delle altre.
- [x] Prove con quattro telefoni simulati, più quattro in tribuna.
- [ ] Aggiornamento dalla versione precedente provato sull'app installata. Provato il codice di aggiornamento della 0.9.2 e della 0.9.5 col pacchetto vero; manca la prova sul Mac.
- [ ] Pubblicazione solo con l'ok di Matteo.
- [x] Se cambiano `electron/`, `server/` o `shared/` serve anche un DMG nuovo. La Tribuna non lo richiede: il ponte inoltra già qualunque messaggio dei telefoni. Non sono cambiati.

Se una consegna di Gemini tarda, l'uscita parte con contenuti provvisori scritti da Claude.

## Da provare con Matteo
- [ ] Un iPhone vero, in Wi-Fi e con dati mobili. È la prova più importante: finora i telefoni erano tutti simulati.
- [ ] Volume e musica in salotto.
- [ ] Una serata vera con almeno quattro persone, usando `scheda-serata.md` di Gemini.
