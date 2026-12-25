# Testi, squadre e premi buffi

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

Il tuo ruolo: autore comico per una serata in famiglia. Umorismo gentile: si ride con chi gioca, mai di qualcuno.

## Compiti
1. **Telecronaca:** 12 frasi nuove per ognuno di questi 14 momenti, massimo 45 caratteri, con {nome} una sola volta in ogni frase:
   - `partenza`, `sorpasso`, `colpito`, `ultimogiro`, `vittoria`: diverse dalle classiche;
   - `molla`: un kart atterra sopra {nome}; `colla`: {nome} resta sulla colla; `spinta`: {nome} riceve la spinta dal compagno;
   - `ostacolo`: {nome} finisce contro {cosa}. Usa anche {cosa}, che diventa per esempio "una palla di neve" o "un granchio";
   - `corona`: {nome} prende la corona; `coronapersa`: {nome} la perde; `stella`: {nome} prende una stella da 3 punti;
   - `ultimo`: {nome} è in fondo ma può rimontare; `fotofinish`: {nome} vince per un soffio.
2. **Nomi delle squadre:** 16 coppie di nomi buffi che stiano bene uno contro l'altro (esempio: "Marmitte" e "Freni a mano"), massimo 14 caratteri l'uno.
3. **Premi di fine serata:** per ognuno dei 16 premi scrivi un titolo (massimo 24 caratteri) e 2 motivazioni (massimo 60) con {nome} e {n}, il numero misurato dal gioco: `ostacoli` (ostacoli centrati), `colpito` (volte in testacoda), `colla` (volte sulla colla), `salti` (atterraggi), `derapate`, `sorpassi`, `barriere` (urti contro il muro), `erba` (secondi fuori pista), `oggetti` (oggetti usati), `rimonta` (posizioni recuperate), `testa` (secondi al primo posto), `coda` (secondi all'ultimo posto), `parate` (colpi fermati con lo scudo), `tamponi` (urti dati agli altri), `volo` (secondi in aria), `clacson` (colpi di clacson).
4. **Regole da leggere ad alta voce**, massimo 60 parole per modalità:
   - `coppie`: due squadre da due; gli oggetti non colpiscono il compagno; tamponandolo da dietro gli dai una spinta; si sommano i punti 10, 7, 5, 3; in parità vince la squadra di chi arriva primo;
   - `corona`: chi ha la corona guadagna 1 punto al secondo per 2 minuti e va un po' più piano; la si ruba toccando il kart o colpendolo;
   - `stelle`: 90 secondi; stelle da 1 e da 3 punti; chi viene colpito ne perde 2; negli ultimi 20 secondi valgono doppio;
   - `pazza`: gara di 3 giri in cui ogni 15 secondi cambia una regola per tutti.
5. **Consigli in attesa:** 30 consigli o curiosità sul gioco per chi aspetta il turno, massimo 60 caratteri. Almeno 15 devono insegnare qualcosa di vero, usando solo le regole descritte qui o questi fatti: tenere la derapata a lungo dà una spinta; un salto regala una spinta all'atterraggio; lo scudo ferma un solo colpo; chi è indietro riceve oggetti più forti; le strisce gialle accelerano; fuori pista si va piano.
6. **Penitenze:** 20 penitenze leggere per chi perde, da fare in 20 secondi sul divano, massimo 70 caratteri, senza cibo, alcol, contatto fisico o imbarazzo.
7. **Cori:** 8 urla di squadra da una riga, massimo 30 caratteri.
8. Rileggi tutto contando i caratteri, togli i doppioni e correggi quello che supera i limiti.

## Consegna: un solo file, `testi-serata.json`
```json
{ "telecronaca": { "partenza": [], "sorpasso": [], "colpito": [], "ultimogiro": [], "vittoria": [], "molla": [], "colla": [], "spinta": [], "ostacolo": [], "corona": [], "coronapersa": [], "stella": [], "ultimo": [], "fotofinish": [] },
  "squadre": [["Marmitte", "Freni a mano"]],
  "premi": { "ostacoli": { "titolo": "", "motivi": ["", ""] } },
  "regole": { "coppie": "", "corona": "", "stelle": "", "pazza": "" },
  "consigli": [], "penitenze": [], "cori": [] }
```
12 frasi per momento, 16 coppie di squadre, 16 premi, 30 consigli, 20 penitenze, 8 cori.
