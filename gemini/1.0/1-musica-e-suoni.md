# Musica e suoni, terza parte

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

Il tuo ruolo: compositore per videogiochi.
Il gioco non usa file audio: suona le note con un sintetizzatore nel browser. Scrivi la musica come dati.

## Formato di un brano
```json
{ "nome": "ciliegi", "bpm": 150, "battute": 16, "tracce": [
  { "ruolo": "melodia", "onda": "square", "volume": 0.10, "note": [[0, "E5", 0.5], [0.5, "G5", 0.5]] },
  { "ruolo": "basso", "onda": "triangle", "volume": 0.18, "note": [[0, "C2", 1]] },
  { "ruolo": "ritmo", "onda": "noise", "volume": 0.08, "note": [[0, "cassa", 0.25], [1, "rullante", 0.25], [0.5, "piatto", 0.1]] }
], "ultimoGiro": { "bpm": 168, "traccia": { "ruolo": "contromelodia", "onda": "triangle", "volume": 0.08, "note": [[0, "G5", 0.5]] } } }
```
Ogni nota è [inizio in quarti dall'inizio del brano, nota, durata in quarti]. Tempo 4/4: 16 battute = 64 quarti. Onde: square, triangle, sawtooth, sine, noise. Note da C1 a B7, con # o b. Nel ritmo solo cassa, rullante, piatto.

## Formato di un effetto sonoro
```json
{ "tifo": [ { "da": 660, "a": 220, "durata": 0.6, "onda": "square", "volume": 0.12, "ritardo": 0 } ] }
```
`da` e `a` sono le frequenze iniziale e finale in Hz, i tempi in secondi. Da 1 a 5 toni per effetto.

## Compiti
1. **4 brani di pista**, 16 battute, che si ripetono senza stacco. Oggi queste piste usano la musica di altre: devono avere una voce propria.
   - `ciliegi`: leggera, primaverile, melodia pentatonica;
   - `giungla`: percussiva, da avventura, basso che non sta mai fermo;
   - `sapone`: saltellante e scivolosa, bollicine acute;
   - `autunno`: da sagra di paese, calda e un po' goffa.
   Per ognuno: melodia, contromelodia, basso e ritmo, tutte le note per esteso, più `ultimoGiro`.
2. **`patata`**, 16 battute: ansia comica, ogni 4 battute un gradino più agitata. `"ultimoGiro": null`.
3. **`cerimonia`**, 8 battute: rullo e fanfara per annunciare un premio buffo. `"ultimoGiro": null`.
4. **14 effetti**: `patata` (la passi), `ticchetta` (sta per scoppiare), `scoppio`, `regalo` (dalla tribuna), `dispetto` (dalla tribuna), `tifo` (applauso breve), `scorciatoia` (presa bene), `replay` (parte il rallentatore), `record` (tempo migliore), `sfida` (scelta una rivalità), `tamburo` (prima di un premio), `voto` (un amico ha votato), `pronto` (tutti pronti), `urlo` (la folla si alza).
5. **Controllo**: nessuna nota oltre la fine, volumi delle tracce tra 0.05 e 0.20, melodie diverse tra loro e da brani famosi. La melodia non deve stancare dopo 100 secondi: lascia pause. Se puoi eseguire codice, verifica davvero i JSON.
6. Chiudi con una tabella: brano, bpm, umore, momento più riconoscibile.

## Consegna: sette file
`musica-ciliegi.json`, `musica-giungla.json`, `musica-sapone.json`, `musica-autunno.json`, `musica-patata.json`, `musica-cerimonia.json`, `suoni-1.0.json`. Un blocco di codice per file, con il nome sopra.
