# Musica e suoni per un gioco di kart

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

Il tuo ruolo: compositore per videogiochi.
Il gioco non usa file audio: suona le note con un sintetizzatore nel browser. Quindi scrivi la musica come dati, non come audio.

## Formato di un brano
```json
{ "nome": "prato", "bpm": 150, "battute": 16, "tracce": [
  { "ruolo": "melodia", "onda": "square", "volume": 0.10, "note": [[0, "E5", 0.5], [0.5, "G5", 0.5]] },
  { "ruolo": "basso", "onda": "triangle", "volume": 0.18, "note": [[0, "C2", 1]] },
  { "ruolo": "ritmo", "onda": "noise", "volume": 0.08, "note": [[0, "cassa", 0.25], [1, "rullante", 0.25], [0.5, "piatto", 0.1]] }
] }
```
Ogni nota è [inizio in quarti dall'inizio del brano, nota, durata in quarti]. Tempo 4/4, quindi 16 battute = 64 quarti. Onde ammesse: square, triangle, sawtooth, sine, noise.

## Formato di un effetto sonoro
```json
{ "votato": [ { "da": 660, "a": 220, "durata": 0.6, "onda": "square", "volume": 0.12, "ritardo": 0 } ] }
```
`da` e `a` sono le frequenze iniziale e finale in Hz, i tempi sono in secondi. Fino a 5 toni per effetto.

## Compiti
1. Scrivi 4 brani completi di 16 battute, che si ripetano senza stacco: "attesa" (rilassato, invita a entrare), "prato" (allegro), "deserto" (caldo e avventuroso), "ghiaccio" (brillante e scivoloso). Tutte le note scritte per esteso: niente "eccetera" o "ripeti".
2. Scrivi un brano "arrivo" di 4 battute, festoso, che si suona una volta sola.
3. Per ogni brano indica come cambia all'ultimo giro: velocità e una traccia in più.
4. Scrivi gli effetti sonori per: belato di pecora, rotolacampo, palla di neve, sorpasso, primo posto conquistato, voto della pista, giocatore che entra, conto alla rovescia più emozionante.
5. Controlla ogni brano: nessuna nota oltre la fine, JSON valido, melodia originale che non ricordi brani famosi.

## Consegna: sei file separati
- `musica-attesa.json`, `musica-prato.json`, `musica-deserto.json`, `musica-ghiaccio.json`, `musica-arrivo.json`: un brano ciascuno, nel formato sopra, con in più `"ultimoGiro": { "bpm": 165, "traccia": { ... } }` (per attesa e arrivo scrivi `null`).
- `suoni.json`: tutti gli effetti, con queste chiavi: pecora, rotolacampo, neve, sorpasso, primo, votato, entra, conto.
Un blocco di codice per file, con il nome del file scritto sopra. Se la risposta è troppo lunga, fermati alla fine di un file intero e scrivi "CONTINUA": ti risponderò "vai".
