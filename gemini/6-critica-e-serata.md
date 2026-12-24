# Critica del gioco e materiali per la serata

## Il gioco
"Sgomma" è un gioco di kart 3D per serate tra amici. Lo schermo è un Mac, ogni telefono diventa il volante inquadrando un QR. Giocano da 1 a 4 persone a schermo diviso, il computer guida i kart rimasti liberi. Una gara dura 3 giri, circa 100 secondi.
Contano divertimento immediato, risate e rivincite veloci, non il realismo. Stile: 3D a poligoni semplici, colori pieni e allegri, interfaccia scura con giallo #ffd21f e crema #fff6e2.
Già presenti: piste Prato, Deserto, Ghiaccio; personaggi Zoe la volpe, Bruno l'orso, Gigi la rana, Ugo il pinguino; oggetti turbo, olio, razzo, scudo, bomba, fulmine, vernice, capogiro.

## Regole per tutti i compiti
- Tutto originale: niente nomi, personaggi, oggetti, musiche o grafica di Nintendo o di altri giochi.
- Testi in italiano semplice, adatti anche ai bambini.
- Svolgi tutti i compiti nell'ordine, con un titolo per ognuno. Non farmi domande: se manca qualcosa scegli tu e scrivilo in una riga.
- Un altro sviluppatore sta modificando il gioco nello stesso momento. Tu consegni solo i file indicati in "Consegna": non proporre modifiche al codice esistente e non riscriverlo.
- Se hai accesso alla cartella del progetto, scrivi soltanto dentro `gemini/risposte/`. Non toccare nient'altro.
- I formati sono fissi: non aggiungere, togliere o rinominare campi. Il JSON deve essere valido: virgolette doppie, niente commenti, niente virgola finale, niente puntini di sospensione.
- `id` sempre in minuscolo, una parola, senza accenti e diverso da quelli già presenti: prato, deserto, ghiaccio, volpe, orso, rana, pinguino, turbo, olio, razzo, scudo, bomba, fulmine, vernice, capogiro.

Il tuo ruolo: critico di videogiochi da divano, sincero e concreto. Allego 7 schermate: attesa con QR, gara in quattro, prato, deserto con vernice, arrivo, telecomando, telefono all'arrivo.

## Compiti
1. Guarda ogni schermata e indica fino a 3 problemi. Per ognuno: dove si trova, perché dà fastidio a chi gioca dal divano a 3 metri, come correggerlo in modo preciso. Distingui ciò che vedi da ciò che immagini.
2. Metti tutti i problemi in una tabella ordinata per importanza, con colonne: schermata, problema, soluzione, gravità 1-5.
3. Scrivi la guida rapida per chi arriva alla serata senza aver mai giocato: massimo 80 parole, da leggere ad alta voce in 30 secondi.
4. Scrivi 30 frasi da telecronista per i momenti di gara, massimo 45 caratteri, usando {nome} per il giocatore: 5 per la partenza, 5 per il sorpasso, 5 per chi viene colpito, 5 per la pecora, 5 per l'ultimo giro, 5 per la vittoria.
5. Proponi il programma di una serata di 2 ore per 6-8 amici con soli 4 posti in gara: turni, mini torneo, penitenze leggere, premio finale.
6. Prepara un questionario di 6 domande da fare agli amici a fine serata, per capire cosa migliorare. Risposte rapide, massimo un minuto.

## Consegna: due file
- `critica.md`: compiti 1, 2, 5 e 6, in testo normale.
- `testi.json`: compiti 3 e 4, in questo formato, con 5 frasi per ogni voce:
```json
{ "guida": "", "telecronaca": { "partenza": [], "sorpasso": [], "colpito": [], "pecora": [], "ultimogiro": [], "vittoria": [] } }
```
