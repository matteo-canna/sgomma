# Oggetti e modalità nuove per un gioco di kart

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

Il tuo ruolo: progettista di regole di gioco.

## Cosa sa già fare il gioco
Un kart può ricevere: spinta, testacoda (1,1 secondi), scudo che ferma un colpo, rimpicciolimento, vernice sullo schermo, sterzo invertito, salto. Sulla pista possono esserci macchie a terra, razzi che inseguono, bombe che rimbalzano. Ogni giocatore tiene un solo oggetto e il telefono ha un solo tasto per usarlo. Velocità massima 33 metri al secondo; la pista è larga 18 metri più 7 di erba per lato.

## Probabilità attuali: [chi è primo, chi è ultimo]
```js
const CHANCES = {
  olio: [30, 5], scudo: [26, 8], bomba: [16, 15], vernice: [14, 13], capogiro: [8, 13], razzo: [6, 18], turbo: [6, 20], fulmine: [0, 10],
};
```

## Formato di un'icona (esempio reale)
```js
  bomba: { name: 'Bomba', svg: svg('<circle cx="28" cy="38" r="21" fill="#2a2f3b" stroke="#16181d" stroke-width="3.5"/><path d="M42 22q6-12 14-8" stroke="#8a5636" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M56 5l2 6 6 1-5 4 2 6-6-3-5 4 1-7-5-4 6-1z" fill="#ff9d1f"/><path d="M16 34a13 13 0 018-9" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round"/>') },
```
`svg(...)` aggiunge il contenitore con viewBox 0 0 64 64: tu scrivi solo le forme interne.

## Compiti
1. Inventa 8 oggetti nuovi, diversi da quelli esistenti. Per ognuno: nome di una parola, effetto in una frase, a chi capita, durata in secondi, come ci si difende, perché fa ridere.
2. Scegline 4. Per ognuno scrivi regole precise con tutti i numeri (durata, raggio, velocità) e i casi limite: chi lo usa è primo, è ultimo, il bersaglio ha lo scudo, il bersaglio sta saltando.
3. Disegna l'icona dei 4 scelti nel formato sopra: contorno #16181d spesso 3,5, colori pieni, leggibile a 40 pixel.
4. Riscrivi la tabella delle probabilità con tutti i 12 oggetti. Chi è ultimo deve poter rimontare, ma chi guida bene deve vincere più spesso.
5. Inventa 4 modalità da serata, da 1 a 3 minuti ciascuna, giocabili sulle piste esistenti da 2 a 4 persone. Almeno una a squadre 2 contro 2 e una in cui nessuno resta a guardare. Per ognuna: regole in 5 righe, come si vince, cosa si vede sullo schermo, cosa si vede sul telefono.
6. Ordina oggetti e modalità in una tabella per divertimento (1-5) e difficoltà di realizzazione (1-5), e indica le 3 cose da fare per prime.

## Consegna: un solo file, `oggetti.json`
```json
{ "oggetti": [ { "id": "", "nome": "", "effetto": "", "durata": 0, "raggio": 0, "velocita": 0, "difesa": "", "regole": ["", ""], "icona": "<path ... />" } ],
  "probabilita": { "turbo": [6, 20] },
  "modalita": [ { "id": "", "nome": "", "secondi": 120, "squadre": false, "regole": ["", ""], "vittoria": "", "schermo": "", "telefono": "" } ],
  "priorita": ["", "", ""] }
```
4 oggetti, 12 voci in `probabilita`, 4 modalità. Dentro `icona` usa apici singoli e solo path, circle, ellipse, rect e g. Metti 0 dove un numero non serve.
