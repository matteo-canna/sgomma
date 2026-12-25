# Personaggi nuovi e garage dei kart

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

Il tuo ruolo: disegnatore di personaggi e di giocattoli.
`id` in minuscolo, una parola, senza accenti, diversi da: volpe, orso, rana, pinguino, leone, maiale, gatto, coniglio.

## Formato dei dati (reale)
```js
export const CHARS = [
  { id: 'volpe', name: 'Zoe', kind: 'Volpe', trait: 'Equilibrata', color: '#ff7a1f', dark: '#b8480a', speed: 1.005, accel: 1.0, turn: 1.0, mass: 1.0 },
  { id: 'orso', name: 'Bruno', kind: 'Orso', trait: 'Veloce e pesante', color: '#d63a4a', dark: '#8c1f2d', speed: 1.015, accel: 0.86, turn: 0.93, mass: 1.6 },
  { id: 'rana', name: 'Gigi', kind: 'Rana', trait: 'Scatta subito', color: '#37b34a', dark: '#1d7430', speed: 1.0, accel: 1.22, turn: 1.04, mass: 0.8 },
  { id: 'pinguino', name: 'Ugo', kind: 'Pinguino', trait: 'Agile in curva', color: '#2f7de1', dark: '#174d97', speed: 1.0, accel: 1.02, turn: 1.12, mass: 0.95 },
];
```
`speed` velocità massima, `accel` ripresa, `turn` agilità, `mass` peso negli urti.

## Formato del viso (esempio reale)
```js
  orso: svg(`<circle cx="14" cy="15" r="9" fill="#8a5636"/><circle cx="50" cy="15" r="9" fill="#8a5636"/><circle cx="14" cy="15" r="4.5" fill="#d9a27a"/><circle cx="50" cy="15" r="4.5" fill="#d9a27a"/><circle cx="32" cy="34" r="25" fill="#8a5636"/><ellipse cx="32" cy="43" rx="13" ry="10.5" fill="#e6bd98"/>${eyes(30, 10)}<ellipse cx="32" cy="38.5" rx="5" ry="3.6" fill="#16181d"/><path d="M27 46q5 5 10 0" stroke="#16181d" stroke-width="2.4" fill="none" stroke-linecap="round"/>`),
```
`svg(...)` aggiunge il contenitore con viewBox 0 0 64 64. Tu scrivi solo le forme interne, e gli occhi come `circle` normali al posto di `eyes(...)`.

## Formato delle forme 3D
`{ "tipo": "sfera", "misure": [0.6], "posizione": [0, 1, 0], "rotazione": [0, 0, 0], "colore": "#ff7a1f" }`
Misure in metri: sfera [raggio], scatola [larghezza, altezza, profondità], cilindro [raggio sopra, raggio sotto, altezza], cono [raggio, altezza], anello [raggio, spessore]. Posizione [x, y, z] con y in alto e z in avanti. Rotazione in gradi.

## Il kart
Il kart è centrato in 0,0,0: lungo circa 4 metri (z da -2 a 2, davanti è positivo), largo 2 (x da -1 a 1), con il fondo a y 0,3 e il sedile a y 0,9. Le ruote, il pilota e il volante li mette il gioco. Il pilota occupa lo spazio x da -0,6 a 0,6, y da 0,8 a 2,6, z da -0,9 a 0,8: lascialo libero.
Nelle carrozzerie usa il colore speciale "#kart00" dove va il colore del giocatore.

## Compiti
1. Proponi 10 animali con carattere buffo, una riga ciascuno. Scegline 4 riconoscibili a 30 pixel, diversi per forma e colore dagli 8 esistenti.
2. Scrivi i dati dei 4 scelti. Abbiamo misurato che la velocità conta molto più del resto: tieni `speed` tra 0.996 e 1.015, `accel` 0.85-1.25, `turn` 0.92-1.12, `mass` 0.8-1.6. Più ripresa e agilità, meno velocità.
3. Disegna il viso di ognuno: solo path, circle, ellipse, rect e g, massimo 16 elementi, niente testo o sfumature.
4. Componi la testa 3D di ognuno con al massimo 10 forme: sfera di raggio circa 0,6 centrata in 0,0,0.
5. Per i 4 nuovi scrivi 5 battute da vittoria e 5 da ultimo posto, massimo 40 caratteri.
6. Disegna 6 carrozzerie che cambiano solo l'aspetto, non la velocità, ciascuna con 3-10 forme: per esempio una vasca da bagno, una saponetta, una scarpa. Nome massimo 16 caratteri.
7. Disegna 8 cappelli, ciascuno con 1-5 forme, da appoggiare sulla testa: base a y 0,55, larghezza massima 1 metro.
8. Disegna 12 adesivi per il cofano nel formato dei visi, massimo 8 elementi, leggibili a 40 pixel.
9. Rileggi: nessuna forma nello spazio del pilota, id tutti diversi, nessuna somiglianza con personaggi famosi.

## Consegna: due file
- `personaggi.json`:
```json
{ "personaggi": [ { "id": "", "name": "", "kind": "", "trait": "", "color": "#000000", "dark": "#000000", "speed": 1, "accel": 1, "turn": 1, "mass": 1, "viso": "<circle ... />", "testa": [] } ],
  "battute": { "id": { "vittoria": ["", "", "", "", ""], "ultimo": ["", "", "", "", ""] } } }
```
- `garage.json`:
```json
{ "carrozzerie": [ { "id": "", "nome": "", "forme": [] } ],
  "cappelli": [ { "id": "", "nome": "", "forme": [] } ],
  "adesivi": [ { "id": "", "nome": "", "disegno": "<path ... />" } ] }
```
Dentro `viso` e `disegno` usa apici singoli per gli attributi.
