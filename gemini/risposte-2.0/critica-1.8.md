# Critica della versione 1.8 di Sgomma

*Nota sulle foto: le ombre strane e le fasce azzurre in alto sono state ignorate come indicato.*

---

## 1. Analisi schermata per schermata

### 01-mac-attesa.jpg (Attesa con QR)
- **Problema 1 — Indirizzo da digitare troppo piccolo (pannello QR a sinistra).**
  - *Cosa vedo:* sotto il QR la riga `"oppure apri localhost:5700 e scrivi"` è in carattere minuscolo rispetto al resto del pannello, e le 6 lettere gialle `LH2TQF` sono tutte attaccate.
  - *Perché dà fastidio:* dal divano a 3 metri l'indirizzo non si legge (specialmente quando al posto di `localhost:5700` ci sarà un indirizzo vero più lungo) e dettare 6 lettere senza una pausa a metà fa sbagliare facilmente.
  - *Correzione:* ingrandire l'indirizzo almeno a 20–22 px in grassetto dentro una pillola chiara con bordo nero, e separare visivamente il codice in due gruppi da tre (`LH2 TQF`) mantenendo un unico campo da 6 lettere sul telefono.
- **Problema 2 — Il passo 1 in basso non nomina il codice stanza.**
  - *Cosa vedo:* la barra inferiore dice `1 Inquadra il QR — Con la fotocamera, da qualsiasi rete. Non serve installare niente.`
  - *Perché dà fastidio:* chi non riesce a inquadrare il QR guarda i 3 passi grandi in basso e pensa che la fotocamera sia l'unico modo per entrare.
  - *Correzione:* aggiornare il passo 1 in `"Inquadra il QR o scrivi il codice"` con sottotitolo `"Con la fotocamera o dal browser, senza installare niente."`

### 02-mac-sala.jpg (Sala d'attesa con 2 giocatori)
- **Problema 1 — Griglia delle 13 piste minuscola e senza evidenziazione chiara (fascia inferiore al centro).**
  - *Cosa vedo:* le 13 piste stanno su 2 file molto piccole; i testi bianchi sopra miniature luminose (`Valle Sapone`, `Grande Circo`, `Giungla d'Oro`, `Luna di Formaggio`) si confondono con lo sfondo e non si distingue a colpo d'occhio quale pista è selezionata.
  - *Perché dà fastidio:* a 3 metri è quasi impossibile leggere i nomi delle 13 piste e capire quale sta vincendo i voti.
  - *Correzione:* aggiungere una sfumatura scura fissa nella metà inferiore di ogni miniatura, mettere un bordo giallo `#ffd21f` spesso 4 px sulla pista attualmente scelta e mostrare il suo nome in grande subito sopra (`"Pista scelta: Prato"`).
- **Problema 2 — Selettore "Caos calmo / normale / scatenato" poco spiegabile (in basso a sinistra).**
  - *Cosa vedo:* sotto la card della modalità compare una barra a 3 voci (`Caos calmo`, `Caos normale`, `Caos scatenato`) senza nessuna etichetta sopra.
  - *Perché dà fastidio:* chi gioca per la prima volta non sa se sta cambiando la difficoltà del computer, la velocità o la quantità di oggetti in pista.
  - *Correzione:* aggiungere una micro-etichetta `"Oggetti e ostacoli"` sopra la barra, oppure usare nomi che si spiegano da soli (`"Pochi oggetti"`, `"Normale"`, `"Tutto matto"`).

### 03-mac-modalita.jpg (Scelta della modalità)
- **Problema 1 — Pulsante "Indietro" tagliato sul bordo inferiore.**
  - *Cosa vedo:* il bottone scuro `Indietro` in basso al centro ha il bordo inferiore mangiato dal limite dello schermo ed è molto piccolo rispetto alle 6 card.
  - *Perché dà fastidio:* sembra un difetto grafico e, se qualcuno usa il trackpad dal divano, è scomodo da centrare.
  - *Correzione:* ridurre di 18 px l'altezza delle due righe di card (o avvicinare leggermente il titolo `"Che cosa giochiamo?"` al bordo superiore) e ingrandire `Indietro` del 30% con almeno 16 px di margine sotto.
- **Problema 2 — Durata e formato nascosti nel testo piccolo (dentro le 6 card).**
  - *Cosa vedo:* per capire che `Sfida a Coppie` è 2 contro 2 o che `Caccia alle Stelle` dura 90 secondi bisogna leggere le due righe di testo piccolo in basso a ogni card.
  - *Perché dà fastidio:* da 3 metri si leggono bene i titoli in grassetto, ma le descrizioni sotto stancano quando gli amici stanno decidendo al volo.
  - *Correzione:* mettere una pillola scura nell'angolo in alto a destra di ogni immagine con un solo dato lampo: `3 giri`, `2 vs 2`, `2 min`, `90 sec`, `3 giri`, `Eliminazione`.

### 04-mac-cambio-pista.jpg (Schermata di cambio pista)
- **Va bene.** È nitida, allegra, si legge benissimo anche da 5 metri e fa capire subito sia la pista (`Prato`) sia la modalità (`Tutti contro tutti`) senza distrazioni.

### 05-mac-via.jpg (Partenza in split-screen a 2)
- **Problema 1 — Cartelli delle sfide lampo lunghi e proprio al via (in basso, in entrambe le metà).**
  - *Cosa vedo:* in basso compaiono due riquadri crema lunghi (`★ Calma in Fondo: Resta 30 secondi in coda e taglia il traguardo.`, `★ Sul Podio: Arriva tra i primi tre in questa gara.`) in caratteri piccoli, vicinissimi alla minimappa.
  - *Perché dà fastidio:* al momento della partenza tutti guardano il semaforo e il proprio kart: nessuno riesce a leggere una frase di 10 parole in 2 secondi da 3 metri.
  - *Correzione:* mostrare la sfida lampo già sulla schermata `04-mac-cambio-pista.jpg` (o in un banner breve 3 secondi prima del via), accorciandola a poche parole (`★ Sfida: 30 s in coda`), e farla sparire allo scatto del verde.
- **Problema 2 — Scritta "Prato" che galleggia sopra i kart in partenza (al centro di entrambe le metà).**
  - *Cosa vedo:* la parola gialla `Prato` è sospesa proprio sopra il casco di Gigi la rana sulla griglia, ripetuta due volte.
  - *Perché dà fastidio:* è ridondante (abbiamo appena visto la schermata gigante `Prato`) e sporca il punto esatto in cui il giocatore guarda per capire chi ha davanti al via.
  - *Correzione:* rimuovere la scritta `Prato` fluttuante sulla pista al via; se serve un promemoria, metterla piccola accanto a `Giro 1/3` solo per i primi 2 secondi.

### 06-mac-gara.jpg (Gara in corso in split-screen a 2)
- **Problema 1 — Fumetto della telecronaca sopra la pista e sopra i kart (al centro, sopra la minimappa).**
  - *Cosa vedo:* il fumetto `"La curva chiama e Gigi corre subito!"` attraversa la linea centrale e finisce sopra la parte posteriore del kart di Ugo nella metà di Anna.
  - *Perché dà fastidio:* nel vivo di un sorpasso copre esattamente la zona centrale dove arrivano curve, buche, colla e altri kart.
  - *Correzione:* spostare il fumetto della telecronaca in alto al centro (a cavallo della linea divisoria, sulla fascia del cielo dove non ci sono mai ostacoli né kart) e accorciarne leggermente la durata a 2,5 secondi.
- **Problema 2 — Kart del computer assenti sulla minimappa e pillola distacco piccola.**
  - *Cosa vedo:* sulla minimappa compaiono solo i pallini `A` e `L`, anche se Anna è `3°` dietro a Gigi e Ugo; inoltre le pillole `Ugo a 0,1 s` e `Anna a 0,5 s` sotto `Giro 1/1` hanno testo molto minuto.
  - *Perché dà fastidio:* dal divano non si capisce dov'è il primo in classifica né se si è vicini a riprenderlo.
  - *Correzione:* disegnare sulla minimappa anche i kart CPU come pallini più piccoli (8–10 px, senza lettera, del colore del loro kart) e ingrandire il testo del distacco del 25%.

### 07-mac-arrivo.jpg (Classifica di arrivo)
- **Problema 1 — Inquadratura del vincitore tagliata in alto (lato destro).**
  - *Cosa vedo:* Gigi la rana sul suo kart verde ha la parte superiore della testa e degli occhi tagliata dal bordo superiore dell'inquadratura, con la punta di un razzo che gli invade il retro.
  - *Perché dà fastidio:* toglie il momento comico del vincitore che festeggia e fa sembrare la scena casuale anziché un podio.
  - *Correzione:* allontanare e alzare la telecamera dell'arrivo sul lato destro di circa 1,5 metri così il personaggio entra intero (anche quando alza le braccia) e nascondere eventuali proiettili rimasti in pista.
- **Problema 2 — "Azzera la serata" identico e attaccato a "Torna al QR" (sinistra, sotto la classifica).**
  - *Cosa vedo:* i due bottoni `Torna al QR` e `Azzera la serata` hanno forma, colore e dimensione identici e stanno uno accanto all'altro.
  - *Perché dà fastidio:* un clic sbagliato cancella la classifica della serata di tutti gli amici senza che l'occhio percepisca il pericolo.
  - *Correzione:* separare `Azzera la serata` spostandolo in un angolo meno centrale (o dargli bordo rosso tenue) e chiedere sempre un secondo clic di conferma (`"Sicuro? Clicca ancora"`).

### 08-tel-entrata.jpg (Telefono: entrata e scelta pilota)
- **Problema 1 — Nomi dei piloti poco leggibili sulle tessere chiare (griglia 6x2 "Chi guida?").**
  - *Cosa vedo:* i nomi bianchi `Milo` (su giallo), `Momo` (su argento chiaro) e `Bibi` (su lime brillante) hanno contrasto bassissimo sullo sfondo della tessera.
  - *Perché dà fastidio:* anche da vicino, in una stanza illuminata o su uno schermo con luminosità media, i tre nomi si fondono con lo sfondo.
  - *Correzione:* mettere un contorno nero di 2 px ai nomi oppure una barretta scura trasparente alta 18 px sul fondo di ogni tessera.
- **Problema 2 — Non è chiaro che il colore del kart si può cambiare dopo.**
  - *Cosa vedo:* ogni personaggio ha una tessera colorata fissa (es. Bruno rosso, Zoe arancione) e non c'è alcun cenno al colore del kart.
  - *Cosa immagino:* un giocatore nuovo che vuole guidare l'orso ma odia il rosso potrebbe rinunciare a Bruno pensando che colore e animale siano legati.
  - *Correzione:* aggiungere una riga breve tra la griglia e `Entra in gara`: `"Dopo puoi cambiare colore e kart nel Garage."`

### 09-tel-attesa.jpg (Telefono: sala d'attesa)
- **Problema 1 — Elenco "Vota la pista" troncato senza segno di scorrimento.**
  - *Cosa vedo:* si vedono `Prato`, `Deserto` e solo una striscia di 15 px di `Ghiaccio` e `Spiaggia` subito sopra il bottone `Inizia la gara`, senza scrollbar né freccia.
  - *Perché dà fastidio:* chi non scorre col dito pensa che le piste disponibili siano solo 2 o 4 invece di 13.
  - *Correzione:* scrivere `"Vota la pista (scorri: 13 piste)"` nell'intestazione della sezione, aggiungere una sfumatura in basso che suggerisce altro contenuto e ridurre di 8 px l'altezza delle card per mostrarne almeno 4 ben riconoscibili.
- **Problema 2 — Bottone "Colore" isolato in alto mentre il cambio pilota è nascosto in Garage.**
  - *Cosa vedo:* in alto a sinistra c'è una pillola `Colore` comoda, ma se Anna vuole cambiare personaggio deve indovinare che si fa nella scheda `Garage` in basso.
  - *Perché dà fastidio:* durante l'attesa i giocatori cambiano spesso idea sul pilota e cercano il pulsante vicino al proprio nome (`1 Anna Zoe`).
  - *Correzione:* rendere cliccabile anche il badge `1 Anna Zoe` (aggiungendo una piccola matita o una freccina) per aprire direttamente `Garage → Pilota`.

### 10-tel-garage.jpg (Telefono: Garage)
- **Va bene.** Le 5 schede (`Pilota`, `Colore`, `Kart`, `Cappello`, `Adesivo`) sono leggibilissime, il modello 3D ruota/si vede grande in alto e le miniature delle carrozzerie (`Vasca da Bagno`, `Divano Turbo`, `Carrello Pazzo`) strappano subito un sorriso. *(Unico piccolo miglioramento opzionale: un tastino con un dado `"A caso"` per creare un kart buffo in un tocco.)*

### 11-tel-album.jpg (Telefono: Album e patente)
- **Problema 1 — Legenda "rara / epica" scollegata dalle figurine bloccate.**
  - *Cosa vedo:* sotto `"0 figurine su 45"` c'è la legenda `● rara  ● epica`, ma tutte le tessere bloccate sotto sono identiche (viola spento, senza nessun pallino azzurro o giallo).
  - *Perché dà fastidio:* chi apre l'album la prima volta non capisce a cosa si riferiscano i due pallini colorati e non sa quali obiettivi valgono una figurina epica.
  - *Correzione:* mostrare il pallino azzurro (rara) o giallo (epica) nell'angolo in alto a destra di ogni tessera anche prima dello sblocco.
- **Problema 2 — Testi troppo fitti nelle 3 colonne.**
  - *Cosa vedo:* ogni tessera ha icona, titolo su 2 righe, descrizione su 3 righe (`"Completa la tua primissima gara."`), contatore `0/1` e barra progresso: tutto schiacciato in un terzo della larghezza del telefono.
  - *Perché dà fastidio:* su telefoni compatti la descrizione è minuscola e stanca subito gli occhi.
  - *Correzione:* accorciare le descrizioni a 1–2 righe essenziali (es. `"Finisci 1 gara"`, `"Vinci 1 gara"`, `"20 derapate lunghe"`) oppure passare a 2 colonne più ariose.

### 12-tel-fine.jpg (Telefono: fine gara)
- **Problema 1 — Contenuto tagliato a metà sopra il bottone "Rivincita".**
  - *Cosa vedo:* sotto la riga `4° Luca` spunta il bordo superiore di un altro riquadro troncato netto dalla fascia inferiore di `Rivincita` e `Torneo`, senza alcun segnale che la pagina scorra.
  - *Perché dà fastidio:* sembra un bug grafico e nasconde informazioni utili (probabilmente la classifica della serata o il voto della prossima pista).
  - *Correzione:* rimpicciolire l'intestazione del kart 3D in alto a una fascia sottile da 60 px (qui non serve il 3D a un quarto di schermo), così la classifica e il riquadro sotto entrano interi senza tagli.
- **Problema 2 — Messaggio della sfida lampo poco incoraggiante e senza progresso.**
  - *Cosa vedo:* il riquadro recita `"Sfida «Sorpassi a Raffica» non riuscita, ci riprovi."`
  - *Perché dà fastidio:* non dice quanto ci è mancato e suona un po' freddo rispetto al tono allegro del gioco.
  - *Correzione:* mostrare il risultato parziale e un tono più amichevole, es. `"Sfida «Sorpassi a Raffica»: 2 su 3 — ci eri vicino!"` (in forma neutra: `"quasi fatta!"`).

### 13-tel-gara.jpg (Telefono: telecomando in gara)
- **Problema 1 — Contrasto basso fra sfondo del kart, pulsante "Freno" e badge "Rete molto lenta".**
  - *Cosa vedo:* lo sfondo a raggi arancione vivo (`#ff7a1f`) sta dietro al pulsante rosso-corallo `Freno` e al badge rosso `Rete molto lenta` (con scritta nera su rosso); anche l'icona ingranaggio in alto al centro è semitrasparente e quasi invisibile. *Cosa immagino:* con un kart verde o lime succederà la stessa fusione con il pulsante verde `Gas`!
  - *Correzione:* mettere un anello esterno crema `#fff6e2` di 4 px attorno al bordo nero dei pulsanti `Gas`, `Freno`, `Oggetto` e `Clacson`, scurire leggermente i raggi dello sfondo (es. velo scuro al 20% o saturazione più bassa) e usare testo crema `#fff6e2` sul badge `Rete molto lenta`.
- **Problema 2 — Oggetto senza nome e promemoria dello sterzo fisso in gara.**
  - *Cosa vedo:* il pulsante bianco dell'oggetto mostra solo una macchia rosa (la Colla) senza testo, mentre sotto il volante resta fissa la barra `"Scorri col pollice per sterzare"` anche durante la gara.
  - *Perché dà fastidio:* un giocatore nuovo vede la macchia rosa e non sa se frena chi sta dietro o sporca lo schermo; intanto la scritta dello sterzo occupa spazio inutile appena si è capito come funziona.
  - *Correzione:* aggiungere una piccola etichetta scura sotto il bottone oggetto con il nome di una parola (`Colla`, `Molla`, `Soffio`, `Calamita`) e far svanire `"Scorri col pollice per sterzare"` dopo 3 secondi di sterzata riuscita.

---

## 2. I 10 problemi più gravi (in ordine di priorità)

| # | Schermata | Problema | Impatto (1-5) | Fatica (1-5) |
|---|---|---|---|---|
| 1 | `06-mac-gara.jpg` | Il fumetto della telecronaca sta al centro sopra la pista e copre i kart durante i sorpassi. | 5 | 1 |
| 2 | `01-mac-attesa.jpg` | Indirizzo per entrare col codice minuscolo da 3 metri e codice da 6 lettere senza pausa visiva. | 5 | 1 |
| 3 | `13-tel-gara.jpg` | Pulsanti `Freno`/`Gas` che si confondono con lo sfondo colorato del kart e oggetto senza nome. | 5 | 2 |
| 4 | `02-mac-sala.jpg` | Le 13 miniature delle piste sono piccole, poco leggibili su sfondi chiari e senza pista attiva evidenziata. | 4 | 2 |
| 5 | `06-mac-gara.jpg` | I kart CPU non compaiono sulla minimappa: non si capisce quanto è lontano il primo posto. | 4 | 2 |
| 6 | `05-mac-via.jpg` | Cartelli delle sfide lampo troppo lunghi al via: illeggibili in 2 secondi dal divano. | 4 | 2 |
| 7 | `09-tel-attesa.jpg` | Elenco `Vota la pista` tagliato dopo 2 piste senza indicazione che ce ne sono 13 scorrendo. | 4 | 1 |
| 8 | `07-mac-arrivo.jpg` | `Azzera la serata` identico e incollato a `Torna al QR`, con rischio di cancellare i punteggi per sbaglio. | 4 | 1 |
| 9 | `12-tel-fine.jpg` | Scheda sotto la classifica tagliata a metà sopra `Rivincita` a causa del banner 3D troppo alto. | 3 | 1 |
| 10 | `03-mac-modalita.jpg` | Pulsante `Indietro` tagliato sul bordo inferiore e durata/formato delle modalità nascosti nel testo piccolo. | 3 | 1 |

---

## 3. Troppo movimento?

### 5 animazioni da calmare
*(Nota: guardando schermate fisse distinguo ciò che si vede — raggi, elementi sovrapposti, badge — da ciò che si immagina in movimento durante una serata.)*

1. **Raggi rotanti sul telefono durante la gara (`13-tel-gara.jpg`):** se i raggi arancioni dietro al volante ruotano o pulsano mentre si guida, affaticano gli occhi con la coda dell'occhio e riducono la leggibilità dei pulsanti. **Come calmarli:** tenerli fermi durante la gara (o farli muovere lentissimi solo nella schermata di entrata e nel Garage).
2. **Telecronaca con rimbalzo continuo in gara (`06-mac-gara.jpg`):** se il fumetto salta o lampeggia ogni pochi secondi mentre 4 persone sorpassano, ruba continuamente attenzione alla curva successiva. **Come calmarla:** entrata morbida di 0,2 s in alto sul cielo, ferma mentre si legge, uscita pulita, e almeno 4 secondi di pausa tra una frase e l'altra.
3. **Sovrimpressioni al via (`05-mac-via.jpg`):** fra titolo pista fluttuante, semaforo, telecamera che gira e cartelli sfida che appaiono insieme, i primi 3 secondi hanno troppi oggetti che si muovono in punti diversi. **Come calmarle:** far entrare prima solo il semaforo e togliere la scritta pista fluttuante.
4. **Badge `Rete molto lenta` lampeggiante sul telefono (`13-tel-gara.jpg`):** *immagino* che pulsi o lampeggi di rosso quando c'è un picco di ping; se lampeggia di continuo mette ansia al giocatore senza che possa farci nulla. **Come calmarlo:** mostrarlo fisso solo se il ritardo supera davvero una soglia per più di 1,5 secondi, senza lampeggio frenetico.
5. **Kart che sobbalzano o ruotano troppo veloci nelle anteprime della sala (`02-mac-sala.jpg` / `09-tel-attesa.jpg`):** *immagino* animazioni continue di motori/fari/onde di tutti e 4 i kart mentre la gente sta leggendo il QR o votando la pista. **Come calmarle:** mantenere un respiro lento e regolare dei kart in sala, riservando gli scatti vivaci solo al momento in cui entra un giocatore nuovo o cambia colore.

### 3 animazioni che mancano
1. **Conferma viva quando entra un giocatore o sceglie il colore (Mac + telefono):** un piccolo "pop" del kart in sala con un paio di coriandoli del colore scelto (e un lampo leggero del riquadro del giocatore) rende magico il momento in cui l'amico compare sullo schermo del Mac.
2. **Effetto visivo chiaro della sportellata in gara:** due piccole scintille giocose o una nuvoletta fumettosa (`"BAM!"` solo grafico, senza testo) fra le due fiancate al momento del contatto, così anche dal divano si capisce al volo che ci si è dati una sportellata e non si è scivolati da soli.
3. **Voto della pista che "atterra" sulla miniatura sul Mac (`02-mac-sala.jpg`):** un gettone colorato con la faccina o l'iniziale di chi ha votato che cade con un rimbalzino sulla pista scelta sul Mac, così tutti ridono vedendo chi ha votato `Vulcano` o `Grande Circo`.

---

## 4. Analisi dei 14 colori dei kart

Ho verificato tutte le 91 coppie fra i 14 colori sia in visione normale (distanza percettiva CIELAB ΔE da 3 metri, anche sotto la luce calda del gioco) sia simulando daltonismo rosso-verde (deuteranopia e protanopia).

### Coppie che si confondono da 3 metri (visione normale)
1. **Argento `#c8d4e6` e Bianco `#f4f1e8`** *(ΔE = 18,3 — coppia più critica in assoluto)*: su piste luminose come `Ghiaccio`, `Spiaggia`, `Valle Sapone` o `Merenda Gigante`, sotto i riflessi del sole diventano quasi indistinguibili.
   - **Ritocco:** scurire Argento in un grigio acciaio più deciso **`#9aa8be`** (oppure aggiungere una banda metallica scura) e tenere Bianco caldo **`#faf7ef`**.
2. **Arancione `#ff7a1f` e Bronzo `#b86d2e`** *(ΔE = 32,5)*: appena il kart arancione entra in ombra (su `Deserto`, `Bosco d'Autunno` o `Notte Stellata`) assume quasi la stessa tinta del Bronzo.
   - **Ritocco:** rendere Bronzo più scuro e cioccolato-rame **`#8a4b1f`**, tenendo Arancione acceso **`#ff7a1f`**.
3. **Rosso `#d63a4a` e Rosa `#ff5ea8`** *(ΔE = 37,9 — già visibile in `05-mac-via.jpg`!)*: in `05-mac-via.jpg` il kart rosso di Luca sotto il sole sembra quasi corallo-rosa, molto vicino al rosa di Lola.
   - **Ritocco:** rendere Rosso più pieno e scarlatto **`#d91e2a`** (meno violaceo) e spingere Rosa più sul fucsia chiaro/confetto **`#ff77c8`**.
4. **Turchese `#14c7b8`, Azzurro `#38c2ff` e Blu `#2f7de1`**: tre tinte fredde vicine (soprattutto Azzurro e Argento `#c8d4e6`, ΔE = 35,6, e Azzurro vs Turchese in movimento rapido).
   - **Ritocco:** spostare Blu più verso il cobalto profondo **`#1d5fd6`**, spostare Turchese più verso il verde acqua/menta **`#00b894`** e tenere Azzurro cielo luminoso **`#45caff`**.
5. **Nero `#3f4658` contro l'asfalto**: non si confonde con un altro colore di kart, ma si confonde **con la strada** (`05-mac-via.jpg` ha un asfalto grigio-ardesia quasi identico a `#3f4658`).
   - **Ritocco:** scurire Nero a **`#222633`** e dargli di serie strisce crema `#fff6e2` o gialle `#ffd21f` molto marcate sul cofano e sul paraurti.

### Coppie che si confondono per chi distingue male i colori (rosso-verde)
6. **Giallo `#f2b705` e Lime `#a4de18`** *(ΔE = 5,4 in deuteranopia — praticamente identici!)*: entrambi appaiono come lo stesso giallo brillante.
   - **Ritocco:** spingere Giallo più luminoso e limone **`#ffe033`** e rendere Lime leggermente più verde-erba scuro **`#78c828`**, oppure sostituire Lime con un **Bordeaux/Prugna scuro `#6e1d4f`** che si stacca anche per luminosità.
7. **Rosa `#ff5ea8` e Turchese `#14c7b8`** *(ΔE = 8,6 in deuteranopia)*: entrambi crollano quasi nello stesso grigio medio.
   - **Ritocco:** oltre a spostare Turchese su **`#00b894`**, rendere Rosa nettamente più chiaro (**`#ff85d0`**) così i due colori si distinguono per luminosità anche senza percepire rosso e verde.
8. **Rosso `#d63a4a`, Verde `#37b34a` e Bronzo `#b86d2e`** *(ΔE = 10,2–13,8 in deuteranopia)*: tutti e tre diventano tonalità simili di oliva/ocra.
   - **Ritocco:** con Rosso **`#d91e2a`**, Bronzo scuro **`#8a4b1f`** e Verde più freddo e scuro **`#1f8f4e`** aumenta molto il distacco di luminosità; in più, **per aiutare davvero dal divano**, aggiungere un **segno geometrico sulla targa/striscia** (numero grande 1-4 sul retro + striscia singola, doppia o a scacchi) così nessun giocatore si affida solo al colore.
9. **Blu `#2f7de1` e Viola `#934dff`** *(ΔE = 17,1 in deuteranopia)*: senza componente rossa, Viola sembra un Blu leggermente più chiaro.
   - **Ritocco:** scurire Viola in un viola melanzana più profondo **`#6d28d9`** e tenere Blu su **`#1d5fd6`** (o azzurro più chiaro) separandoli bene in luminosità.

---

## 5. I primi 60 secondi di chi entra col codice (senza QR)

Ecco passo per passo cosa succede a un amico che si siede sul divano senza fotocamera (o col QR che non inquadra bene):

1. **Secondi 0–10 — Cerca cosa scrivere sul telefono.** Guarda lo schermo del Mac (`01-mac-attesa.jpg`). Il QR è enorme, i 3 passi in basso dicono solo `"1. Inquadra il QR"`, mentre l'indirizzo sotto il QR (`oppure apri ... e scrivi`) è piccolissimo.
   - **Punto di blocco #1:** *"Ma io non ho il QR che funziona, cosa devo aprire?"* Finché il padrone di casa non glielo detta, resta fermo.
   - **Soluzione:** citare il codice nel passo 1 e stampare l'indirizzo grande e leggibile dentro una barra chiara.
2. **Secondi 10–25 — Digita l'indirizzo nel browser.** Se l'indirizzo contiene numeri, due punti (`:5700`) o un percorso lungo, il correttore automatico del telefono lo trasforma in una ricerca Google.
   - **Punto di blocco #2:** finisce su Google invece che sul gioco, oppure sbaglia `http://` vs `https://`.
   - **Soluzione:** usare un indirizzo corto e facile da dettare (senza sottocartelle da ricordare) e ricordare a video che funziona sia in Wi-Fi sia con dati mobili (questo c'è già ed è ottimo!).
3. **Secondi 25–38 — Scrive il codice `LH2TQF`.** Legge le 6 lettere dal Mac e le inserisce sul telefono.
   - **Punto di blocco #3:** lettere e numeri ambigui (`0` vs `O`, `1` vs `I`, `2` vs `Z`, `Q` vs `O`) o tastiera del telefono che inserisce uno spazio alla fine del codice.
   - **Soluzione:** togliere `O, 0, I, 1, Q, Z` dai codici generati, mostrare il codice come `LH2 TQF` (due gruppi da 3), ignorare automaticamente spazi e minuscole e far entrare appena digitato il sesto carattere senza dover premere un secondo tasto.
4. **Secondi 38–52 — Sceglie nome e pilota (`08-tel-entrata.jpg`).** Apre la schermata, scrive il nome, tocca un animale (i nomi `Milo`, `Momo`, `Bibi` si leggono a fatica) e preme `Entra in gara`.
   - **Punto di blocco #4:** se la tastiera del telefono resta aperta sopra il campo `"Il tuo nome"`, copre la griglia `Chi guida?` e il bottone `Entra in gara`, e qualcuno resta bloccato cercando `"Fine"`.
   - **Soluzione:** chiudere la tastiera al tasto Invio e far scorrere automaticamente giù verso `Entra in gara` (e permettere di entrare anche con un nome precompilato se uno ha fretta).
5. **Secondi 52–60 — Arriva nella sala (`09-tel-attesa.jpg`).** Vede `"Ci sei, Anna!"` e controlla sul Mac se è comparso il suo kart.
   - **Punto di blocco #5:** se è il secondo, terzo o quarto giocatore, si chiede se deve premere qualcosa per dirsi "pronto" o se deve votare per forza una pista.
   - **Soluzione:** per chi non è il giocatore 1, mostrare una frase chiarissima al posto di `Inizia la gara`: `"Sei dentro! Vota una pista o aspetta che [Nome 1] dia il via."`

---

## 6. Progetto di gioco: Kart-Calcio (`calcio`)

### Idea in una frase
Due squadre da due kart (giallo contro blu, oppure i due colori delle coppie), un pallone gigante che rimbalza come un pallone da spiaggia pesante e due porte grandi: vince chi segna più gol in **3 minuti** (in caso di parità: **gol d'oro**, vince il primo che segna).

### Campo e porte
- **Arena chiusa e leggibile:** un rettangolo morbido (circa 110 m x 75 m) con **angoli arrotondati** (raggio 16 m) e sponde elastiche basse. Gli angoli arrotondati sono fondamentali: così la palla non si incastra mai in un angolo morto e torna sempre in gioco da sola.
- **Porte larghe e accoglienti:** larghe **24 metri** e alte **9 metri**, con palo e traversa ben spessi (per far suonare il `palo`!), rete colorata del colore della squadra che la difende e un'area disegnata a terra davanti alla porta.
- **Linee chiare e strisce turbo:** una linea di centrocampo, 4 strisce turbo lungo i bordi (non davanti alle porte!) e 2 piccole rampe laterali a metà campo per chi vuole arrivare in volo sulla palla.

### Pallone e come si segna
- **Il pallone:** diametro **4,2 metri** (più alto di un kart, così si vede sempre da 3 metri sul divano anche in 4 a schermo diviso!), leggero abbastanza da schizzare avanti a un colpo di muso, ma con attrito che lo frena dolcemente così non schizza all'infinito.
- **Come si spinge:** toccarlo a bassa velocità lo accompagna (dribbling facile anche per i bambini); colpirlo con **Turbo** o dopo una **derapata** fa un tiro teso con una scia luminosa.
- **Autogol e parata:** se la palla supera tutta la linea di porta è gol (assegnato all'ultimo giocatore della squadra attaccante che l'ha toccata negli ultimi 5 secondi; se l'ultimo tocco è di un difensore e nessun attaccante l'ha toccata di recente, è `autogol`!). Se un difensore respinge la palla dentro la propria area mentre andava verso la porta, scatta la telecronaca `parata`!

### Cosa succede dopo un gol
1. Fischio (`gol` + esplosione di coriandoli del colore della squadra che ha segnato).
2. Per **2 secondi** rallentatore leggero con il nome di chi ha segnato in grande (`GOOOL! ANNA!`) mentre tutti i kart possono continuare a saltellare e suonare il clacson.
3. Un taglio netto di 1 secondo riporta i 4 kart alle loro posizioni di partenza (2 per metà campo, schierati sfalsati) e lascia cadere il pallone al centro dall'alto con il fischio di ripresa (`fischio`). Niente tempi morti: in 3 secondi si gioca di nuovo.

### Quali oggetti tenere (e quali togliere)
Le scatole oggetti compaiono in 4 punti fissi ai lati del campo (si ricaricano ogni 8 secondi).
- **Da tenere (6 oggetti perfetti per il calcio):**
  - `turbo` (tiro potentissimo o recupero in difesa);
  - `soffio` (spazza via palla e avversari dalla porta: divertentissimo!);
  - `molla` (salta la mischia e colpisce la palla dall'alto);
  - `bomba` (lanciata verso la porta fa esplodere la difesa e sposta la palla);
  - `scudo` (para una bomba o ti fa passare indenne nella mischia);
  - `colla` (una macchia davanti alla porta avversaria o per rallentare un contropiede).
- **Da togliere (6 oggetti che rompono il ritmo in arena):**
  - `razzo` (in un campo senza giro si perde o diventa frustrante), `fulmine` (rallenta tutta la partita), `vernice` e `capogiro` (in arena stretta fanno solo girare a vuoto senza vedere la palla), `banana` (troppi testacoda continui), `calamita` (pensata per i sorpassi in pista).

### Come evitare le mischie noiose (4 regole salva-divertimento)
1. **Indicatore freccia palla sempre visibile:** se il pallone è fuori inquadratura, una freccia gialla grande sul bordo del proprio riquadro indica da che parte girarsi (così nessuno vaga perso guardando il muro).
2. **Sblocco anti-incastro ("Soffio del pallone"):** se la palla resta schiacciata fra due o più kart e si muove meno di 1 metro per 2,5 secondi, il pallone emette un piccolo sbuffo elastico verso il centro del campo e spinge via leggermente tutti i kart attorno. Zero stalli!
3. **Sportellate attive ma senza testacoda:** toccare gli avversari li sposta di lato con la `sportellata` (così si lotta spalla a spalla per la palla senza restare fermi puniti per 1,1 secondi).
4. **Ultimi 30 secondi elettrici:** compare il segnale `"ULTIMI 30 SECONDI"`, le scatole oggetti si ricaricano al doppio della velocità e il pallone diventa leggermente più rimbalzante per garantire un finale da urlo!
