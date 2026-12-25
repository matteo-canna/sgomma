# Tribuna, Patata Bollente e nuovi tornei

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

Il tuo ruolo: progettista di giochi di gruppo. L'obiettivo è che chi aspetta sul divano si diverta quanto chi guida.

## Come funziona la Tribuna
Ogni 20 secondi i telefoni di chi aspetta mostrano 3 eventi a caso e si vota per 6 secondi. Vince il più votato; con una sola persona decide lei. L'evento parte con un avviso sul Mac. In una gara ne partono circa 4.

## Cosa può cambiare un effetto
| Campo | Significato | Limiti |
|---|---|---|
| `velocita` | moltiplica la velocità massima | 0.7-1.4 |
| `sterzo` | moltiplica la sterzata | 0.6-1.5 |
| `aderenza` | 1 asfalto, 0.4 ghiaccio | 0.4-1 |
| `gravita` | sotto 1 si vola più a lungo | 0.4-1.5 |
| `scala` | grandezza dei kart | 0.5-1.6 |
| `rimbalzo` | forza degli urti tra kart | 0.5-3 |
| `specchio` | sterzo invertito | true o false |
| `oggetto` | riceve questo oggetto | un id esistente o null |
Il valore normale di ogni numero è 1.

## Compiti
1. **20 eventi della Tribuna**: 8 regali, 8 dispetti, 4 per tutti. Ognuno ha nome (massimo 20 caratteri), avviso sul Mac (massimo 28), tipo ("regalo", "dispetto", "tutti"), bersaglio ("ultimo", "primo", "scelto" o "tutti"), durata 4-10 secondi, da 1 a 2 effetti. I regali non vanno mai al primo, i dispetti mai all'ultimo. Un evento "tutti" ha bersaglio "tutti", e solo lui. Al massimo 3 con `specchio`.
2. **12 mini-regole** nuove per la Gara Pazza: da 1 a 3 effetti, 8-14 secondi, avviso di massimo 28 caratteri. Almeno 3 usano calamita o soffio. Ci sono già: pioggia di turbo, di molle, di bombe, di colla, di scudi e di razzi, salto lunare, kart giganti, minuscoli o pesanti, flipper, pista saponetta, ipervelocità, rallentatore, volante allo specchio.
3. **Patata Bollente**: tre versioni con i caos `calmo`, `normale`, `scatenato`. Per ognuna: secondi della miccia minimo e massimo (tra 8 e 25), punti persi allo scoppio (1-5), punti al secondo per chi NON ce l'ha (0.1-1), velocità di chi ce l'ha (1-1.2: deve poter raggiungere gli altri), secondi di tregua dopo un passaggio (0.5-3), quante patate insieme (1-2). Spiega in chat perché chi guida peggio può vincere.
4. **8 tornei** da 4 gare con tutte e dieci le piste e le modalità gara, coppie, corona, stelle, pazza, patata. Nome (massimo 22 caratteri), descrizione (massimo 60). Ogni pista compare almeno una volta, `patata` in almeno 4 tornei.
5. **3 scalette di serata** pronte, da 30, 60 e 120 minuti: sequenza di blocchi con minuti, cosa si fa (massimo 60 caratteri) e quanti amici servono. La somma dei minuti deve tornare.
6. **10 varianti da casa** a voce, massimo 70 caratteri, senza rischi per persone o telefoni.
7. Simula a mente una gara con 4 che guidano e 3 in tribuna: racconta i 4 eventi. Correggi quelli che annoiano, che non si vedono dal divano o che decidono da soli chi vince.

## Consegna: un solo file, `modalita-1.0.json`
```json
{ "tribuna": [ { "id": "", "nome": "", "avviso": "", "tipo": "regalo", "bersaglio": "ultimo", "secondi": 6, "effetti": { "velocita": 1.2 } } ],
  "pazza": [ { "id": "", "nome": "", "avviso": "", "secondi": 12, "effetti": { "gravita": 0.5 } } ],
  "patata": { "calmo": { "miccia": [14, 20], "perde": 2, "guadagno": 0.3, "velocita": 1.08, "tregua": 1.5, "quante": 1 }, "normale": {}, "scatenato": {} },
  "tornei": [ { "nome": "", "descrizione": "", "gare": [ { "pista": "prato", "modo": "gara" } ] } ],
  "scalette": [ { "minuti": 30, "blocchi": [ { "minuti": 5, "cosa": "", "amici": 4 } ] } ],
  "varianti": [] }
```
`normale` e `scatenato` hanno gli stessi campi di `calmo`. In `effetti` scrivi solo i campi che cambiano.
