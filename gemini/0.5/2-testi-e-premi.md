# Testi, squadre e premi buffi

## Il gioco
"Sgomma" è un gioco di kart 3D per serate tra amici. Lo schermo è un Mac, ogni telefono diventa il volante inquadrando un QR. Giocano da 1 a 4 persone a schermo diviso, con turni fino a 8 amici; il computer guida i kart rimasti liberi. Una gara dura 3 giri, circa 100 secondi.
Contano divertimento immediato, risate e rivincite veloci, non il realismo. Stile: 3D a poligoni semplici, colori pieni e allegri, interfaccia scura con giallo #ffd21f e crema #fff6e2.
Già presenti (versione 0.4):
- piste: Prato, Deserto, Ghiaccio, Spiaggia, Notte Stellata, Vulcano;
- personaggi: Zoe la volpe, Bruno l'orso, Gigi la rana, Ugo il pinguino, Milo il leone, Lola il maiale, Cleo il gatto, Toto il coniglio;
- oggetti: turbo, olio, razzo, scudo, bomba, fulmine, vernice, capogiro, molla (salto lungo), colla (macchia che rallenta).
In arrivo nella 0.5: la modalità "Sfida a Coppie", due contro due.

## Regole per tutti i compiti
- Tutto originale: niente nomi, personaggi, oggetti, musiche o grafica di Nintendo o di altri giochi.
- Testi in italiano semplice, adatti anche ai bambini. Chi gioca può essere chiunque: evita aggettivi maschili o femminili riferiti a {nome}.
- Svolgi tutti i compiti nell'ordine, con un titolo per ognuno. Non farmi domande: se manca qualcosa scegli tu e scrivilo in una riga.
- Un altro sviluppatore sta modificando il gioco nello stesso momento. Consegna solo i file indicati in "Consegna": non proporre modifiche al codice.
- Se hai accesso alla cartella del progetto, scrivi soltanto dentro `KKK Kart/gemini/risposte-0.5/`. Non toccare nient'altro.
- I formati sono fissi: non aggiungere, togliere o rinominare campi. Il JSON deve essere valido: virgolette doppie, niente commenti, niente virgola finale, niente puntini di sospensione al posto dei dati.

Il tuo ruolo: autore comico per una serata in famiglia. Umorismo gentile: si ride con chi gioca, mai di qualcuno.

## Compiti
1. **Telecronaca:** 8 frasi nuove per ognuno di questi momenti, massimo 45 caratteri, con {nome} presente una volta in ogni frase:
   - `partenza`, `sorpasso`, `colpito`, `ultimogiro`, `vittoria`: diverse dalle classiche;
   - `molla`: un kart atterra sopra {nome};
   - `colla`: {nome} resta sulla colla;
   - `spinta`: {nome} riceve la spinta dal compagno di squadra;
   - `ostacolo`: {nome} finisce contro {cosa}. Qui usa anche {cosa}, che diventa per esempio "una palla di neve" o "un granchio".
2. **Nomi delle squadre:** 8 coppie di nomi buffi che stiano bene uno contro l'altro (esempio: "Marmitte" e "Freni a mano"), massimo 14 caratteri l'uno.
3. **Premi di fine serata:** per ognuno dei 10 premi sotto scrivi un titolo (massimo 24 caratteri) e una motivazione (massimo 60) con {nome} e {n}, il numero misurato dal gioco:
   - `ostacoli` (ostacoli centrati), `colpito` (volte in testacoda), `colla` (volte sulla colla), `salti` (atterraggi da rampe e molle), `derapate`, `sorpassi`, `barriere` (urti contro il muro), `erba` (secondi fuori pista), `oggetti` (oggetti usati), `rimonta` (posizioni recuperate).
4. **Regole della Sfida a Coppie** da leggere ad alta voce, massimo 60 parole: due squadre da due; gli oggetti non colpiscono il compagno; se lo tamponi da dietro gli dai una spinta; si sommano i punti 10, 7, 5, 3; in parità vince la squadra di chi arriva primo.
5. Rileggi tutto contando i caratteri e correggi quello che supera i limiti.

## Consegna: un solo file, `testi-serata.json`
```json
{ "telecronaca": { "partenza": [], "sorpasso": [], "colpito": [], "ultimogiro": [], "vittoria": [], "molla": [], "colla": [], "spinta": [], "ostacolo": [] },
  "squadre": [["Marmitte", "Freni a mano"]],
  "premi": { "ostacoli": { "titolo": "", "motivo": "" } },
  "regoleCoppie": "" }
```
8 frasi per voce, 8 coppie di squadre, tutti e 10 i premi.
