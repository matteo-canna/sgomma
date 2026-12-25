# Contenuti per le modalità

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

Il tuo ruolo: progettista di giochi di gruppo.

## Cosa può cambiare una mini-regola della Gara Pazza
| Campo | Significato | Limiti |
|---|---|---|
| `velocita` | moltiplica la velocità massima | 0.7-1.4 |
| `sterzo` | moltiplica la sterzata | 0.6-1.5 |
| `aderenza` | 1 asfalto, 0.4 ghiaccio | 0.4-1 |
| `gravita` | sotto 1 si vola più a lungo | 0.4-1.5 |
| `scala` | grandezza dei kart | 0.5-1.6 |
| `rimbalzo` | forza degli urti tra kart | 0.5-3 |
| `specchio` | sterzo invertito per tutti | true o false |
| `oggetto` | tutti ricevono questo oggetto | un id esistente o null |
Oggetti: turbo, olio, razzo, scudo, bomba, fulmine, vernice, capogiro, molla, colla. Il valore normale di ogni numero è 1.

## Compiti
1. Inventa 16 mini-regole. Ognuna cambia da 1 a 3 campi, dura 8-14 secondi e ha un avviso che tutti capiscono in un secondo (massimo 28 caratteri). Al massimo 2 con `specchio`, al massimo 6 con `oggetto`.
2. Indica 10 coppie di mini-regole che non devono mai capitare una dopo l'altra, e perché. La spiegazione resta in chat.
3. Disegna 8 schemi di stelle per la Caccia alle Stelle, ciascuno con 14 stelle: `f` è la posizione lungo il giro da 0 a 1, `lat` i metri a destra del centro tra -7 e 7, `punti` 1 o 3. In ogni schema 4 stelle da 3, messe dove si rischia. Almeno due schemi devono formare file da raccogliere di seguito, con `f` che cresce di circa 0.008 per volta.
4. Scrivi 8 tornei già pronti da 4 gare: nome (massimo 22 caratteri), una riga di descrizione (massimo 60) e per ogni gara pista e modalità. Piste: prato, deserto, ghiaccio, spiaggia, notte, vulcano. Modalità: gara, coppie, corona, stelle, pazza. Vari per durata e difficoltà.
5. Scrivi 10 varianti da casa, regole a voce che non richiedono modifiche al gioco (esempio: "si guida con la mano sinistra"), massimo 70 caratteri, senza rischi per persone o telefoni.
6. Simula a mente una Gara Pazza di 100 secondi con 6 delle tue regole di fila: racconta cosa succede e correggi quelle che bloccano o annoiano.

## Consegna: un solo file, `modalita.json`
```json
{ "pazza": [ { "id": "", "nome": "", "avviso": "", "secondi": 12, "effetti": { "gravita": 0.5 } } ],
  "maiDiSeguito": [["id1", "id2"]],
  "stelle": [ [ { "f": 0.1, "lat": 0, "punti": 1 } ] ],
  "tornei": [ { "nome": "", "descrizione": "", "gare": [ { "pista": "prato", "modo": "gara" } ] } ],
  "varianti": [] }
```
In `effetti` scrivi solo i campi che cambiano.
