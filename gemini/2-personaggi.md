# Quattro personaggi nuovi per un gioco di kart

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

Il tuo ruolo: disegnatore di personaggi.

## Formato dei dati (reale)
```js
export const CHARS = [
  { id: 'volpe', name: 'Zoe', kind: 'Volpe', trait: 'Equilibrata', color: '#ff7a1f', dark: '#b8480a', speed: 1.0, accel: 1.0, turn: 1.0, mass: 1.0 },
  { id: 'orso', name: 'Bruno', kind: 'Orso', trait: 'Veloce e pesante', color: '#d63a4a', dark: '#8c1f2d', speed: 1.035, accel: 0.86, turn: 0.93, mass: 1.6 },
  { id: 'rana', name: 'Gigi', kind: 'Rana', trait: 'Scatta subito', color: '#37b34a', dark: '#1d7430', speed: 0.98, accel: 1.22, turn: 1.04, mass: 0.8 },
  { id: 'pinguino', name: 'Ugo', kind: 'Pinguino', trait: 'Agile in curva', color: '#2f7de1', dark: '#174d97', speed: 0.99, accel: 1.02, turn: 1.12, mass: 0.95 },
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

## Compiti
1. Proponi 8 animali con carattere buffo, una riga ciascuno. Scegline 4 riconoscibili anche a 30 pixel e con colori diversi tra loro e dai quattro esistenti.
2. Scrivi i dati dei 4 scelti nel formato sopra. Limiti: speed 0.97-1.04, accel 0.85-1.25, turn 0.92-1.12, mass 0.8-1.6. Ogni pregio deve avere un difetto: nessuno deve essere il migliore in tutto.
3. Disegna il viso di ognuno usando solo path, circle, ellipse, rect e g: al massimo 16 elementi, nessun testo, nessuna sfumatura.
4. Componi la testa 3D di ognuno con al massimo 10 forme. La testa è una sfera di raggio circa 0,6 metri centrata in 0,0,0; y è l'alto e z è il davanti.
5. Per tutti gli 8 personaggi, compresi i quattro esistenti, scrivi 3 battute da vittoria e 3 da ultimo posto, massimo 40 caratteri, spiritose e mai offensive.

## Consegna: un solo file, `personaggi.json`
```json
{ "personaggi": [ { "id": "", "name": "", "kind": "", "trait": "", "color": "#000000", "dark": "#000000", "speed": 1, "accel": 1, "turn": 1, "mass": 1, "viso": "<circle ... />", "testa": [] } ],
  "battute": { "volpe": { "vittoria": ["", "", ""], "ultimo": ["", "", ""] } } }
```
Dentro `viso` usa apici singoli per gli attributi SVG. `battute` ha una voce per ognuno degli 8 id.
