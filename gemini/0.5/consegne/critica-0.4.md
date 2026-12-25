# Critica della versione 0.4 di Sgomma

Nota: analisi basata sulle 8 schermate reali trovate in `sgomma/gemini/0.5/schermate/` (`1-attesa.jpg` … `8-telefono-attesa.jpg`). Tutti i punti già in programma (riquadri scuri per giro/posizione, telecamera più alta in 4, puntini mappa, casella oggetto vuota, frecce curve, scritta CPU, millisecondi sul telefono, tasto oggetto lampeggiante, gas automatico) sono stati esclusi di proposito.

---

## 1. Analisi delle 8 schermate (nuovi problemi non ancora in programma)

### 1. Attesa con QR (`1-attesa.jpg`)
1. **Due piste evidenziate di giallo nello stesso momento**
   - **Dove**: griglia voto piste a sinistra (`Notte Stellata` con 2 pallini e `Vulcano` con 1 pallino).
   - **Perché dà fastidio a 3 m**: *vedo* il bordo giallo `#ffd21f` sia intorno a `Notte Stellata` sia intorno a `Vulcano`, mentre i pallini colorati in alto a destra delle card sono minuscoli (~10 px) e quasi attaccati tra loro. Dal divano non si capisce subito quale pista stia vincendo il voto.
   - **Correzione**: mettere il bordo giallo `#ffd21f` da 4 px **solo** sulla pista in testa (in caso di parità bordo tratteggiato crema `#fff6e2`), ingrandire i pallini voto a 18 px con bordo nero da 2 px e aggiungere un badge numero `2` ben staccato.
2. **Etichette delle piste poco leggibili sulle miniature chiare**
   - **Dove**: parte bassa delle 6 card pista (`Prato`, `Deserto`, `Ghiaccio`, `Spiaggia`, `Notte Stellata`, `Vulcano`).
   - **Perché dà fastidio a 3 m**: *vedo* testi bianchi con contorno nero appoggiati direttamente sulla sabbia chiara di `Spiaggia` e sulla neve di `Ghiaccio`, in un carattere piccolo (~13 px) compresso su 3 colonne strette.
   - **Correzione**: inserire una fascetta scura semitrasparente (`#16181d` all'80%, alta 24 px) sul fondo di ogni card con testo `#fff6e2` almeno 16 px.
3. **`Torneo di 4 gare` invisibile rispetto a `Inizia la gara` e nessun segno dell'host**
   - **Dove**: in basso a sinistra, testo sottolineato `Torneo di 4 gare` accanto al bottone giallo `Inizia la gara`, e nomi sotto i 4 avatar (`Mariachiara8`, `Luca`, `Sara`, `Giulia`).
   - **Perché dà fastidio a 3 m**: *vedo* un nome lungo (`Mariachiara8`) senza indicazione che comandi lei l'avvio e `Torneo di 4 gare` minuscolo come un link secondario; *immagino* che molti gruppi giochino tutta la sera senza accorgersi del torneo o chiedendosi chi deve premere avvio.
   - **Correzione**: trasformare `Torneo di 4 gare` in un vero bottone con bordo `#ffd21f` (alto almeno 44 px, testo `"Torneo (4 gare)"`) e mettere una piccola corona gialla `#ffd21f` da 16 px sopra il riquadro del primo giocatore (`Mariachiara8`).
4. **Badge tecnico `Versione 0.4.0` e scritta vaga `Audio: pieno`**
   - **Dove**: angolo in alto a destra (`Versione 0.4.0`) e angolo in basso a destra (`Audio: pieno`).
   - **Perché dà fastidio a 3 m**: *vedo* una pillola di versione utile solo allo sviluppatore e l'etichetta `Audio: pieno` che non spiega le altre scelte possibili; *immagino* che chi vuole abbassare solo la musica non capisca cosa farà cliccando `Audio: pieno`.
   - **Correzione**: rimuovere `Versione 0.4.0` dalla schermata principale e usare un'icona altoparlante con etichette chiarissime: `"Audio: tutto"`, `"Solo effetti"`, `"Audio: spento"`.

---

### 2. Gara in quattro (`2-gara-in-quattro.jpg`)
1. **Macchie di vernice troppo coprenti nello schermo diviso a 4**
   - **Dove**: riquadri di `Mariachiara8` (in alto a sinistra) e `Giulia` (in basso a destra).
   - **Perché dà fastidio a 3 m**: *vedo* 4–5 grandi macchie semitrasparenti che coprono quasi metà visuale nei riquadri già piccoli da 4 giocatori; la macchia viola copre persino il bordo di `1°` e quella gialla tocca la barra della telecronaca. *Immagino* che a 3 metri in curva porti dritti contro il muro per pura frustrazione.
   - **Correzione**: in schermo a 4 ridurre la scala delle macchie di vernice del 30%, tenerle lontane almeno 36 px dagli angoli dell'HUD e lasciare libero un corridoio centrale verticale largo il 25% del riquadro.
2. **Striscione `"SGOMMA"` del traguardo sovrapposto alla casella oggetto**
   - **Dove**: arco giallo-nero `"SGOMMA"` nella parte alta di tutti e 4 i riquadri.
   - **Perché dà fastidio a 3 m**: *vedo* la casella del razzo di `Mariachiara8` e quella della bomba di `Luca` tagliare esattamente a metà la scritta nera `SGOMMA` sullo striscione giallo; l'impatto visivo si sporca proprio al centro dello schermo.
   - **Correzione**: alzare l'arco 3D del traguardo di 1,5 metri oppure spostare la casella oggetto di 14 px più in basso rispetto al bordo superiore, con un'ombra esterna `#16181d` da 8 px per staccarla dallo sfondo.
3. **Barra della telecronaca che copre la strada dei due giocatori in basso**
   - **Dove**: pillola crema `"Via! Mariachiara8 scatta subito a razzo!"` appoggiata in basso al centro, a cavallo tra `Sara` e `Giulia`.
   - **Perché dà fastidio a 3 m**: *vedo* la pillola coprire il bordo inferiore della pista nei riquadri 3 e 4 (e sfiorare le macchie di vernice); *immagino* che quando appaiono frasi frequenti distraggono proprio chi sta lottando dietro.
   - **Correzione**: spostare la pillola telecronaca in alto al centro (sulla linea verticale superiore) oppure renderla più compatta (altezza 30 px, sfondo `#16181d` all'85% con testo `#fff6e2`, comparsa massima di 2,2 secondi).
4. **Nomi lunghi compressi in pillole tutte uguali e nere**
   - **Dove**: angoli superiori esterni dei 4 riquadri (`Mariachiara8`, `Luca`, `Sara`, `Giulia`).
   - **Perché dà fastidio a 3 m**: *vedo* che tutte e 4 le pillole hanno sfondo nero identico e testo bianco piccolo (~13 px); con un nome da 12 caratteri come `Mariachiara8` la pillola si allarga molto ma da 3 metri si fatica a leggerla al volo.
   - **Correzione**: colorare il bordo sinistro o lo sfondo della pillola con il colore scuro del giocatore, aumentare il testo a 16 px e limitare il nome visualizzato in gara a 10 caratteri con troncamento pulito.

---

### 3. Colla su Prato (`3-colla.jpg`)
1. **Macchia di colla troppo larga e nessun effetto visivo sul kart rallentato**
   - **Dove**: metà destra (schermo di `Luca`), enorme pozza rosa piatto sotto il kart rosso.
   - **Perché dà fastidio a 3 m**: *vedo* la colla rosa coprire circa il 70% della larghezza stradale e nessun segnale sul kart di Luca che mostri che è ancora rallentato una volta uscito dalla pozza; *immagino* che chi gioca pensi che il telefono abbia perso il gas invece di capire l'effetto della colla.
   - **Correzione**: ridurre il diametro della macchia del 15% (per lasciare un varco pulito ai lati) e aggiungere schizzi rosa sulle ruote posteriori + un leggero bordo rosa `#ff5ea8` (3 px) sul riquadro finché dura il rallentamento.
2. **Bordi arancione e rosso fusi insieme sulla linea centrale**
   - **Dove**: linea verticale al centro dello schermo tra `Anna` (bordo arancione `#ff7a1f`) e `Luca` (bordo rosso `#d63a4a`).
   - **Perché dà fastidio a 3 m**: *vedo* i due bordi caldi toccarsi direttamente senza separazione scura: da 3 metri sembrano un'unica riga arancio-rossa sfocata e i due schermi risultano meno staccati.
   - **Correzione**: inserire sempre una riga nera `#16181d` larga 6 px tra i riquadri, lasciando i bordi colorati (4 px) all'interno di ciascuno schermo.
3. **Scatole oggetti `?` ammassate come un muro in prospettiva**
   - **Dove**: linea delle 5 scatole gialle `?` all'orizzonte su entrambi gli schermi.
   - **Perché dà fastidio a 3 m**: *vedo* 5 cubi gialli vicinissimi che da lontano si sovrappongono formando una barriera compatta; *immagino* che chi gioca per la prima volta pensi sia un ostacolo da schivare invece di un bonus da prendere.
   - **Correzione**: distanziare le 4–5 scatole su tutta la larghezza della strada (almeno 3,2 metri da centro a centro) e farle ruotare lentamente con un bagliore morbido dorato sotto.

---

### 4. Molla di notte (`4-molla-di-notte.jpg`)
1. **Bordo bianco accecante attorno alle strisce turbo notturne**
   - **Dove**: metà sinistra (schermo di `Anna`), grande cornice bianca `#ffffff` attorno al tappeto turbo arancio-giallo.
   - **Perché dà fastidio a 3 m**: *vedo* un rettangolo bianco pieno e durissimo sul fondo scuro di `Notte Stellata` che stona con il resto della pista e ruba tutta l'attenzione alle frecce arancioni all'interno.
   - **Correzione**: sostituire il bordo bianco pieno con una cornice sottile gialla `#ffd21f` o ciano `#00e5ff` (spessa 0,3 m) e aumentare il contrasto tra frecce `#ffd21f` e fondo scuro `#242842`.
2. **Ombra del kart in volo poco leggibile sopra la colla rosa**
   - **Dove**: metà destra (schermo di `Luca`), sotto la molla gialla estesa del kart in aria.
   - **Perché dà fastidio a 3 m**: *vedo* un'ombra scura molto sfumata che quasi sparisce quando si avvicina alla macchia rosa in basso; *immagino* che chi usa la Molla non riesca a capire esattamente dove atterrerà rispetto a macchie o cordoli.
   - **Correzione**: disegnare a terra un anello ovale netto crema `#fff6e2` (o giallo `#ffd21f` al 60%) attorno all'ombra del kart in volo che si restringe man mano che il kart scende.
3. **Orizzonte notturno poco leggibile nelle curve lontane**
   - **Dove**: sfondo blu scuro di entrambi i riquadri, oltre le barriere gialle e ciano.
   - **Perché dà fastidio a 3 m**: *vedo* la pista grigio-blu fondersi con le colline blu-indaco appena finisce il rettilineo; a 3 metri con luci accese in salotto le curve lontane si distinguono tardi.
   - **Correzione**: schiarire leggermente le linee centrali gialle (`#ffe14d`, più larghe del 20%) e aggiungere un tenue bagliore azzurro `#2b4480` all'orizzonte per staccare bene la sagoma delle curve.

---

### 5. Arrivo intermedio (`5-arrivo.jpg`)
1. **Sfondo a 4 riquadri congelati che disturba la lettura delle classifiche**
   - **Dove**: tutto lo sfondo dietro `Torneo: gara 1 di 4` e le due tabelle.
   - **Perché dà fastidio a 3 m**: *vedo* quattro striscioni `SGOMMA` spezzati e quattro piste diverse che passano proprio dietro i numeri bianchi e i musetti; l'occhio fa fatica a concentrarsi sui risultati.
   - **Correzione**: applicare un blur da 10 px e un velo scuro `#12151f` al 72% su tutto lo sfondo appena compare la schermata di arrivo.
2. **Nessuna freccia di variazione posizione nella tabella `"Il torneo"`**
   - **Dove**: colonna destra `Il torneo` (`10`, `7`, `5`, `3`).
   - **Perché dà fastidio a 3 m**: *vedo* due elenchi quasi identici uno accanto all'altro; *immagino* che dalla gara 2 in poi serva un segnale immediato per capire chi ha appena superato chi nella classifica generale.
   - **Correzione**: aggiungere un piccolo badge `+10` / `+7` animato accanto al totale e una freccetta verde `▲` o rossa `▼` (alta 14 px) per chi sale o scende in classifica del torneo.
3. **Link `"Abbandona il torneo"` troppo vicino al bottone giallo `"Prossima gara"`**
   - **Dove**: in basso al centro, `Abbandona il torneo` subito a destra del tasto principale `Prossima gara`.
   - **Perché dà fastidio a 3 m**: *vedo* l'azione distruttiva proprio accanto al bottone che si clicca dopo ogni gara; *immagino* che basti un clic distratto sul Mac per perdere tutto il torneo.
   - **Correzione**: spostare `Abbandona il torneo` nell'angolo in basso a destra con margine di 24 px e chiedere una conferma in due tocchi (`"Sicuro? Clicca di nuovo"`).
4. **Riga `"Prossima pista: votate dal telefono"` troppo piccola e senza stato voti**
   - **Dove**: fascia sopra le 6 miniature pista nella metà inferiore.
   - **Perché dà fastidio a 3 m**: *vedo* testo bianco minuscolo (~13 px) e 6 card prive di conteggio voti o indicazione di quale pista partirà se nessuno vota.
   - **Correzione**: ingrandire il titolo a 18 px (`"Votate la prossima pista dal telefono"`) e mostrare i pallini/numeri dei voti anche qui, evidenziando in giallo la pista in vantaggio.

---

### 6. Podio finale (`6-podio.jpg`)
1. **Il 4° giocatore (`Giulia`) sparisce completamente dalla schermata**
   - **Dove**: centro dello schermo (ci sono solo `2° Luca`, `1° Mariachiara8`, `3° Sara`).
   - **Perché dà fastidio a 3 m**: *vedo* tre gradini e nessuna traccia del quarto giocatore né dei suoi punti finali; in una serata con amici o bambini, vedere uno dei 4 sparire dal riepilogo finale è antipatico.
   - **Correzione**: aggiungere una targhetta simpatica sotto o a destra del podio: `4° [muso] Giulia — 12 punti` (sfondo `#1e2230`, testo `#fff6e2` 16 px).
2. **Frase celebrativa piccola e senza fumetto, persa sullo sfondo caotico**
   - **Dove**: testo `«Vittoria pulita, quasi troppo facile!»` sopra la testa della volpe.
   - **Perché dà fastidio a 3 m**: *vedo* due righe bianche piccole (~15 px) sospese direttamente sopra la croce dello split-screen congelato; da 3 metri quasi nessuno riesce a leggerla in tempo.
   - **Correzione**: racchiudere la battuta in un vero fumetto crema `#fff6e2` con testo scuro `#16181d` da 20 px in grassetto e sfocare lo sfondo a 4 schermi dietro il podio.
3. **Gradini del 2° e 3° posto troppo scuri e punteggi troppo piccoli**
   - **Dove**: blocchi `2° 28 punti` e `3° 20 punti` ai lati del blocco giallo `1°`.
   - **Perché dà fastidio a 3 m**: *vedo* rettangoli grigio-neri che si fondono con lo sfondo scuro e la scritta `28 punti` / `40 punti` molto piccola rispetto ai numeri `1°`, `2°`, `3°`.
   - **Correzione**: dare al gradino `2°` un bordo argento `#cbd5e1` (3 px), al `3°` un bordo bronzo `#d98a4a` (3 px) e ingrandire il punteggio da ~14 px a 20 px in grassetto.
4. **Tre azioni testuali tutte uguali (`Torneo di 4 gare`, `Torna al QR`, `Azzera la serata`) attaccate in fila**
   - **Dove**: riga in basso a destra del bottone giallo `Gara singola`.
   - **Perché dà fastidio a 3 m**: *vedo* tre link sottolineati identici uno accanto all'altro, mescolando un'azione di gioco (`Torneo di 4 gare`) con una distruttiva (`Azzera la serata`).
   - **Correzione**: trasformare `Torneo di 4 gare` in un bottone secondario con bordo `#ffd21f` accanto a `Gara singola`, e relegare `Torna al QR` e `Azzera la serata` (con conferma) in un angolo separato.

---

### 7. Telecomando (`7-telecomando.jpg`)
1. **Nessun nome né musetto del pilota sul telecomando**
   - **Dove**: barra superiore (`1° Giro 1/2`).
   - **Perché dà fastidio**: *vedo* solo lo sfondo arancione senza icona o nome del personaggio; *immagino* che nei turni da 6–8 amici, quando ci si passa i telefoni sul divano, qualcuno parta senza essere sicuro di chi stia guidando.
   - **Correzione**: inserire in alto a sinistra il musetto del personaggio (32 px) con il nome del giocatore in nero `#16181d` (18 px grassetto).
2. **Volante statico e testo `"Trascina qui per sterzare"` troppo vicino al bordo basso**
   - **Dove**: metà sinistra dello schermo.
   - **Perché dà fastidio**: *vedo* il volante disegnato fermo senza riscontro di sterzata e la scritta a pochi pixel dalla barra inferiore del telefono; *immagino* che trascinando il pollice in basso scatti per errore lo swipe di uscita dal browser su iOS/Android.
   - **Correzione**: alzare l'area volante e il testo di 24 px (rispettando la safe area), far ruotare il volante fino a ±45° seguendo il pollice e illuminare due freccette `< >` ai lati del cerchio.
3. **Tasto `"Derapa e freno"` ambiguo per chi gioca la prima volta**
   - **Dove**: cerchio scuro a sinistra di `Gas`.
   - **Perché dà fastidio**: *vedo* la scritta `e freno` sotto `Derapa`: *immagino* che un principiante o un bambino eviti di toccarlo per paura di frenare e restare fermo, rinunciando al turbo di derapata!
   - **Correzione**: scrivere semplicemente `"Derapa"` in grande (24 px) e spiegare solo in una mini-nota in attesa che tenendolo da fermi fa retromarcia/freno.
4. **Nessun nome dell'oggetto pescato e nessuno spazio previsto per il clacson**
   - **Dove**: cerchio crema in alto a destra con l'icona della Colla.
   - **Perché dà fastidio**: *vedo* solo il disegno rosa della Colla senza parola: un ospite alla prima partita può confonderla con la vernice o non sapere cosa faccia finché non la usa; inoltre manca un piccolo tasto per suonare il clacson.
   - **Correzione**: mostrare una micro-etichetta di una parola (`"Colla"`, 13 px) sotto l'icona nel cerchio e collocare un bottone tondo piccolo (48 px, icona trombetta) in alto a sinistra o tra il volante e `Derapa`.

---

### 8. Telefono in attesa (`8-telefono-attesa.jpg`)
1. **Schermata verticale mentre il testo chiede `"Tieni il telefono in orizzontale"`**
   - **Dove**: fascia centrale sotto `Ci sei, Luca!`.
   - **Perché dà fastidio**: *vedo* l'avviso di tenere il telefono in orizzontale su un layout pensato in verticale e senza alcuna icona di rotazione; *immagino* che girando subito il telefono le 6 miniature e i link in basso richiedano di scorrere.
   - **Correzione**: aggiungere un'iconcina telefono che ruota accanto al testo e predisporre un layout orizzontale compatto (avatar a sinistra, 6 piste a destra) così il telefono sta già in posizione di guida prima del via.
2. **Nessuna spunta chiara su quale pista hai votato TU**
   - **Dove**: griglia `Vota la prossima pista` (`Notte Stellata` ha bordo giallo e `2`, `Vulcano` ha `1`).
   - **Perché dà fastidio**: *vedo* il bordo giallo su `Notte Stellata`, ma non è chiarissimo se significhi "è la pista in testa" oppure "è quella che ho votato io"; *immagino* che qualcuno tocchi due volte per sicurezza.
   - **Correzione**: aggiungere un piccolo badge `"Tuo voto ✓"` (sfondo `#ffd21f`, testo `#16181d` 11 px) sulla card scelta dal giocatore e usare un badge scuro con bordo giallo per il conteggio totale.
3. **Link `"Sterzo: col dito"` poco chiaro e visivamente debole**
   - **Dove**: in basso a sinistra, accanto a `Cambia pilota`.
   - **Perché dà fastidio**: *vedo* un semplice testo sottolineato `Sterzo: col dito` che non mostra l'alternativa (es. inclinando il telefono / pulsanti) e non sembra un vero selettore cliccabile.
   - **Correzione**: sostituirlo con un interruttore a due voci chiaro (`[ Dito | Inclina ]`, alto 40 px, voce attiva in `#ffd21f`) e trasformare `Cambia pilota` in un bottone secondario con bordo crema.
4. **Manca il nome della modalità in cui si sta per gareggiare**
   - **Dove**: area tra il titolo `Ci sei, Luca!` e `Vota la prossima pista`.
   - **Perché dà fastidio**: *vedo* solo il voto della pista ma nessun indizio se si stia per fare una gara singola, un torneo o una delle nuove modalità (Coppie, Corona, Stelle, Gara Pazza).
   - **Correzione**: mostrare una pillola in alto `"Modalità: Gara singola"` (o `"Torneo 4 gare"`, `"Acchiappa Corona"`, ecc.) aggiornata in tempo reale appena l'host cambia scelta.

---

## 2. Tabella dei problemi ordinata per importanza

| Schermata | Problema | Soluzione | Gravità (1–5) | Fatica (1–5) |
| :--- | :--- | :--- | :---: | :---: |
| Gara in quattro | Vernice troppo coprente sui riquadri piccoli (copre anche `1°` e tocca la telecronaca) | Ridurre le macchie del 30% in 4 giocatori, margine 36 px dall'HUD e varco centrale del 25% | 5 | 2 |
| Podio | Il 4° giocatore (`Giulia`) sparisce completamente dal riepilogo finale | Aggiungere la targhetta `4° [muso] Giulia — X punti` sotto/a lato del podio | 5 | 1 |
| Attesa con QR | Due piste (`Notte Stellata` e `Vulcano`) hanno il bordo giallo insieme | Bordo giallo `#ffd21f` solo sulla pista in testa (tratteggiato in parità) e pallini da 18 px | 4 | 1 |
| Colla | Macchia troppo larga (70% strada) e nessun effetto visivo sul kart rallentato | Ridurre diametro del 15%, aggiungere schizzi rosa sulle ruote e bordo rosa sul riquadro | 4 | 2 |
| Arrivo | `Abbandona il torneo` attaccato a `Prossima gara` senza conferma | Spostare in basso a destra con margine 24 px e conferma in 2 clic | 4 | 1 |
| Telecomando | Volante statico senza riscontro e testo troppo vicino al bordo basso (swipe iOS) | Safe area +24 px, rotazione visiva volante ±45° e freccette `< >` laterali | 4 | 2 |
| Telefono in attesa | Layout solo verticale mentre il testo chiede di girare in orizzontale | Layout responsive orizzontale (avatar a sinistra, piste a destra) + icona rotazione | 4 | 3 |
| Arrivo / Podio | Sfondo a 4 riquadri congelati con striscioni spezzati disturba la lettura | Applicare blur da 10 px e velo scuro `#12151f` al 72% dietro le classifiche | 4 | 1 |
| Molla di notte | Cornice bianca `#ffffff` accecante sul tappeto turbo notturno | Sostituire con bordo sottile `#ffd21f` o `#00e5ff` su fondo `#242842` | 3 | 1 |
| Gara in quattro | Barra telecronaca in basso copre la strada dei riquadri 3 e 4 | Spostarla in alto al centro, più compatta (30 px, sfondo `#16181d` 85%, durata 2,2 s) | 3 | 1 |
| Podio | Battuta finale piccola e senza fumetto, quasi illeggibile da 3 m | Inserirla in un fumetto crema `#fff6e2` con testo `#16181d` da 20 px grassetto | 3 | 1 |
| Attesa con QR | `Torneo di 4 gare` nascosto come link piccolo e nessun simbolo sull'host | Bottone con bordo `#ffd21f` (`Torneo (4 gare)`) e coroncina gialla sull'host | 3 | 1 |
| Telecomando | Nessun nome/musetto del pilota sul telecomando durante i cambi turno | Mettere musetto (32 px) e nome del giocatore in alto a sinistra | 3 | 1 |
| Telecomando | `Derapa e freno` spaventa i principianti; manca etichetta oggetto e clacson | Scrivere solo `"Derapa"`, micro-etichetta nome oggetto (13 px) e bottone clacson (48 px) | 3 | 2 |
| Telefono in attesa | `Sterzo: col dito` poco chiaro e manca la modalità di gara attiva | Selettore `[ Dito | Inclina ]` da 40 px e pillola `"Modalità: ..."` in alto | 3 | 2 |
| Attesa / Arrivo | Nomi pista bianchi poco leggibili sulle miniature chiare (`Spiaggia`, `Ghiaccio`) | Fascetta scura `#16181d` 80% alta 24 px sul fondo di ogni card con testo 16 px | 3 | 1 |
| Colla | Bordo arancio e rosso attaccati al centro senza riga nera di stacco | Inserire sempre una linea scura `#16181d` da 6 px tra i riquadri | 3 | 1 |
| Molla di notte | Ombra del kart in volo poco leggibile sopra la colla rosa | Aggiungere anello ovale netto crema `#fff6e2` a terra che si restringe in discesa | 3 | 2 |
| Gara in quattro | Striscione `SGOMMA` del traguardo finisce dietro alla casella oggetto | Alzare l'arco 3D di 1,5 m e aggiungere ombra `#16181d` da 8 px alla casella oggetto | 3 | 2 |
| Arrivo | Nessuna freccia di salita/discesa nella colonna `"Il torneo"` | Aggiungere freccette `▲` / `▼` (14 px) e badge punti `+10` animato | 3 | 2 |
| Podio | Gradini `2°` e `3°` troppo scuri e punti piccoli; link `Azzera la serata` esposto | Bordi argento/bronzo, punti 20 px, `Torneo` come bottone e `Azzera` separato con conferma | 3 | 2 |
| Telefono in attesa | Non è chiaro se il bordo giallo indica il proprio voto o la pista in testa | Aggiungere mini-badge `"Tuo voto ✓"` sulla card votata dal giocatore | 2 | 1 |
| Molla di notte | Curve lontane sul blu notte poco staccate dalle colline | Linee gialle centrali +20% più larghe e leggero bagliore `#2b4480` all'orizzonte | 2 | 2 |
| Colla | Fila di 5 scatole `?` troppo stretta sembra un muro da schivare | Distanziarle di almeno 3,2 m da centro a centro con lieve bagliore dorato sotto | 2 | 1 |
| Gara in quattro | Pillole nome tutte nere e nome lungo `Mariachiara8` poco leggibile | Sfondo/bordo nel colore del pilota, testo 16 px, max 10 caratteri | 2 | 1 |
| Attesa con QR | Badge `Versione 0.4.0` superfluo ed etichetta vaga `Audio: pieno` | Togliere `Versione 0.4.0` e scrivere `"Audio: tutto / Solo effetti / Spento"` | 2 | 1 |

---

## 3. Colori: la gara in quattro vista da chi confonde rosso e verde

In `2-gara-in-quattro.jpg`, una persona con daltonismo rosso-verde (deuteranopia o protanopia) vede il rosso (`#d63a4a` di Luca/Bruno), il verde (`#37b34a` di Sara/Gigi) e in parte l'arancione (`#ff7a1f` di Mariachiara8/Zoe) collassare verso tonalità simili di giallo-ocra e marrone-oliva.

**Elementi che si perdono subito:**
1. **Bordi dei riquadri e kart in pista**: il bordo rosso di Luca, quello verde di Sara e quello arancione di Mariachiara8 diventano molto vicini; solo il blu di Giulia spicca netto.
2. **Pallini voto pista e puntini minimappa**: nella lobby (`1-attesa.jpg`) i pallini arancione, rosso e verde sulle card sembrano quasi uguali; sulla minimappa i pallini di Bruno e Gigi si confondono.
3. **Cordoli rosso-crema sull'erba verde (`Prato`) e macchie di vernice**: la macchia verde e quella rosa/rossastra perdono stacco sullo sfondo, e i cordoli rossi sul prato verde si confondono (resta visibile solo il crema).
4. **Colla rosa vs altri ostacoli sul terreno caldo (`Deserto`, `Vulcano`)**: i toni rosati-aranciati possono impastarsi con la sabbia.

**Soluzioni con forme e segni (non solo nuovi colori):**
- **Un simbolo geometrico fisso per ogni posto (1P–4P)**: assegnare una forma netta ad alto contrasto che accompagna il pilota su riquadro, minimappa e voti — **Triangolo `▲`** (1° posto), **Quadrato `■`** (2°), **Cerchio `●`** (3°), **Rombo `◆`** (4°) — sempre disegnata con contorno scuro `#16181d` e centro crema `#fff6e2`.
- **Angolo del riquadro con icona grande del muso**: le sagome degli animali (orecchie a punta della volpe, orecchie tonde dell'orso, occhi sporgenti della rana, mascherina del pinguino) si distinguono anche in bianco e nero.
- **Texture diverse su ogni effetto in pista**:
  - **Olio**: pozzanghera nera lucida con chiazze bianche e gocce sottili.
  - **Colla**: pozza con bordo a onde spesse, contorno scuro e grandi bolle tonde in rilievo.
  - **Strisce turbo**: sempre 3 grandi frecce `>>>` ad altissimo contrasto scuro/chiaro.
  - **Cordoli**: alternanza scuro/chiaro (es. `#16181d` o colore molto saturo alternato a `#fff6e2`) così la luminosità basta da sola a leggere il bordo pista.

---

## 4. Il primo minuto di chi non ha mai giocato

1. **Vede lo schermo del Mac con il QR (`1-attesa.jpg`)**: prende il telefono e apre la fotocamera.
   - *Possibile blocco 1*: teme di dover scaricare un'app o connettersi al Wi-Fi di casa.
   - *Frase esatta che aiuta* (sotto il QR): `"Nessuna app da scaricare: inquadra e apri il link, anche coi tuoi dati."`
2. **Apre la pagina sul telefono e sceglie nome e personaggio**: digita il nome e tocca un animale.
   - *Possibile blocco 2*: non sa se i personaggi cambiano la guida o sono solo estetici, e si ferma a pensarci troppo.
   - *Frase esatta che aiuta* (sopra i personaggi): `"Scegli il tuo animale: puoi cambiarlo prima di ogni gara!"`
3. **Arriva su `"Ci sei, Luca!"` (`8-telefono-attesa.jpg`)**: vede 6 piste e il messaggio di girare il telefono.
   - *Possibile blocco 3*: gira il telefono ma non vede il tasto "Inizia" (perché non è l'host) e crede che il gioco sia bloccato.
   - *Frase esatta che aiuta*: `"Tocca una pista per votarla, poi gira il telefono: appena Mariachiara8 dà il via, si parte!"`
4. **Parte il conto alla rovescia 3-2-1 e compare il telecomando (`7-telecomando.jpg`)**: vede il volante a sinistra, `Derapa` e `Gas` a destra.
   - *Possibile blocco 4*: cerca di sterzare inclinando il telefono oppure tocca il volante una volta sola invece di trascinare il pollice; oppure non tiene premuto `Gas`.
   - *Frase esatta che aiuta* (per i primi 3 secondi sopra i tasti): `"Tieni premuto GAS a destra e scivola col pollice a sinistra per girare!"`
5. **Affronta la prima curva e prende la prima scatola `?`**: vede apparire un'icona nel cerchio in alto a destra.
   - *Possibile blocco 5*: preme `Derapa e freno` e teme di fermarsi, oppure non capisce che l'icona in alto a destra è un tasto da premere.
   - *Frase esatta che aiuta* (etichetta lampo sul cerchio oggetto al primo uso): `"Tocca qui per usare!"`

---

## 5. Quattro modalità sullo schermo (≤ 120 parole ciascuna + schizzo)

### Sfida a Coppie
Sul Mac, i 4 riquadri si colorano solo in due tinte di squadra (Giallo `#ffd21f` e Blu `#2f7de1`) con un'icona alleata sopra al kart del compagno. In alto al centro sta il tabellone unico con i punti live delle due squadre (`GIALLI 17 — BLU 8`, somma di 10-7-5-3); la barra della squadra in testa brilla di più. Sul telefono, il bordo è del colore della squadra e in alto compaiono la tua posizione e quella del compagno (`Tu 2° · Compagno 1°`), così capisci subito se ti conviene tamponarlo da dietro per spingerlo. *(94 parole)*

```text
MAC:    [ GIALLI 17  |  BLU 8 ]
   +----(G)----+----(B)----+
   | 1° Volpe  | 3° Rana   |
   +----(G)----+----(B)----+
   | 2° Orso   | 4° Ping.  |
   +-----------+-----------+
TEL:  [Bordo GIALLO] Tu 2° · Compagno 1°  [Oggetto]
```

### Acchiappa Corona
Sul Mac compare una barra unica in alto con il cronometro (`1:42`) e i 4 punteggi ordinati dal più alto al più basso; il giocatore con la corona ha un riquadro contornato d'oro `#ffd21f` e una freccia gialla in pista che indica sempre dove si trova chi porta la corona. Si capisce chi sta vincendo dal punteggio in cima alla barra, mentre chi ha la corona fa salire i punti di `+1` ogni secondo con un piccolo lampo. Sul telefono, quando hai la corona lo sfondo si accende d'oro con scritto `"SCAPPA! 34 pt"`; quando la perdi torna del tuo colore con `"PRENDI LA CORONA!"`. *(108 parole)*

```text
MAC:  [ 1:42 ]  1.Anna 34* | 2.Luca 21 | 3.Sara 15 | 4.Giulia 9
   +---[ORO]---+-----------+
   | Anna (*)  |  --> (*)  |
   +-----------+-----------+
TEL:  [ORO!]  SCAPPA! 34 pt  |  [Volante]   [Gas] [Oggetto]
```

### Caccia alle Stelle
Sul Mac il conto alla rovescia gigante (`0:48`) sta al centro in alto; sotto ogni nome, in ciascuno dei 4 riquadri, c'è il contatore stelle con un'icona stella gialla (`★ 12`) e una mini-coroncina accanto a chi è in testa. Negli ultimi 20 secondi il cronometro diventa giallo lampeggiante con la scritta `"STELLE x2!"` e il bordo esterno dello schermo si illumina d'oro. Sul telefono compaiono in alto le tue stelle e il distacco dal primo (`★ 12 · -3 dal 1°`), con avviso grande `"ULTIMI 20s: DOPPIE!"` nel finale. *(94 parole)*

```text
MAC:           [ 0:18  STELLE x2! ]
   +-----------+-----------+
   | Anna ★15* | Luca ★12  |
   +-----------+-----------+
   | Sara ★10  | Giulia ★8 |
   +-----------+-----------+
TEL:  [ ★ 12 · -3 dal 1° ]   STELLE x2!   [Gas] [Oggetto]
```

### Gara Pazza
Sul Mac, in cima al centro, un nastro colorato mostra sempre la mini-regola attiva con la sua barra del tempo di 15 secondi (`"PIOGGIA DI MOLLE · 11s"`). Negli ultimi 3 secondi prima del cambio appare un'anteprima lampeggiante `"TRA POCO: TUTTI TURBO!"` così tutti si preparano ridendo. La posizione in gara e i 3 giri restano quelli classici, quindi si capisce chi vince dal `1°` nel riquadro e dal traguardo. Sul telefono, la fascia superiore mostra il nome della regola in corso (`"PIOGGIA DI MOLLE"`) insieme alla tua posizione e al giro. *(95 parole)*

```text
MAC:     [  PIOGGIA DI MOLLE  ████████░░ 11s  ]
   +-----------+-----------+
   | 1° Anna   | 2° Luca   |
   +-----------+-----------+
   | 3° Sara   | 4° Giulia |
   +-----------+-----------+
TEL:  [ 1° · Giro 2/3 · PIOGGIA DI MOLLE ]  [Gas] [Oggetto]
```

---

## 6. Scelta della modalità in meno di 10 secondi e formazione delle squadre

**Scelta sul telefono del primo giocatore (3 tocchi, 5–7 secondi):**
1. Sopra le miniature delle piste, il telefono dell'host mostra una barra orizzontale a 5 pulsanti grossi con icona + una parola: **`Gara`** (selezionata di default), **`Coppie`**, **`Corona`**, **`Stelle`**, **`Pazza`**.
2. Un solo tocco seleziona la modalità e aggiorna all'istante la scritta sul Mac e su tutti gli altri telefoni (`"Modalità: Acchiappa Corona"`), con una riga brevissima di promemoria sotto (`"2 minuti · tieni la corona per fare punti"`).
3. Un tasto sotto permette di scegliere **`1 gara`** o **`Torneo (4 gare)`**, poi il grande bottone giallo **`Inizia la gara`** lancia subito la partita.

**Formazione delle squadre per `Sfida a Coppie` (istantanea e senza discussioni):**
- Appena l'host tocca **`Coppie`**, il gioco compone automaticamente due squadre equilibrate (Gialla e Blu) pescando una coppia di nomi buffi casuale (es. `Tutto Gas` vs `Senza Freni`), completando eventuali posti vuoti con il computer.
- Sul telefono dell'host compaiono i 4 nomi divisi in due colonne colorate con un solo bottone **`Mescola squadre`** (1 tocco per cambiare abbinamenti) e la possibilità di toccare un giocatore per spostarlo nell'altra squadra.
- Sugli altri telefoni appare subito lo sfondo della propria squadra (`"Sei nei Tutto Gas con Sara!"`) così nessuno deve chiedere "con chi sto?".

---

## 7. Tre serate complete (1, 2 e 3 ore per 4, 6 e 8 amici)

### Serata breve — 1 ora (4 amici, nessuno aspetta)
- **0:00 – 0:08**: QR, scelta personaggi e 1 **Gara singola** di riscaldamento su `Prato`.
- **0:08 – 0:25**: **Torneo da 4 gare** (`Spiaggia`, `Deserto`, `Notte Stellata`, `Ghiaccio`) per scaldare la classifica.
- **0:25 – 0:30**: Pausa breve (5 minuti per bere qualcosa e scambiarsi i personaggi).
- **0:30 – 0:42**: 2 gare di **Sfida a Coppie** (prima coppia casuale, poi si mescolano le coppie!) su `Vulcano` e `Prato`.
- **0:42 – 0:54**: 1 **Acchiappa Corona** su `Spiaggia`, 1 **Caccia alle Stelle** su `Notte Stellata` e 1 **Gara Pazza** finale su `Deserto`.
- **0:54 – 1:00**: **Cerimonia dei premi buffi** sul Mac (`Trottola d'Oro`, `Sinfonia di Clacson`, ecc.) e foto al podio finale.

### Serata media — 2 ore (6 amici, rotazione a 2 batterie da 3 + 1 CPU)
- **0:00 – 0:15**: QR, guida rapida ad alta voce e 2 **Gare di prova** (Gruppo A poi Gruppo B su `Prato`).
- **0:15 – 0:55**: **Torneo a batterie (6 gare)**: Gruppo A e Gruppo B si alternano su `Spiaggia`, `Deserto` e `Notte Stellata` (attesa massima 100 secondi, chi guarda fa il tifo o legge le penitenze leggere).
- **0:55 – 1:10**: Pausa merenda + 2 partite lampo di **Caccia alle Stelle** (90 secondi ciascuna, così girano subito tutti e 6).
- **1:10 – 1:35**: **Blocco Modalità Pazze**: 2 turni di **Acchiappa Corona** e 2 turni di **Gara Pazza** mescolando i gruppi (i primi 2 restano dentro, gli ultimi 2 lasciano il volante ai 2 in panchina).
- **1:35 – 1:52**: **Sfida a Coppie** (3 amici a coppia? No: i 4 più in forma in classifica giocano la finale **Torneo da 2 gare** su `Ghiaccio` e `Vulcano`, mentre gli altri 2 scelgono la pista della gara di consolazione **Coppie**!).
- **1:52 – 2:00**: **Premiazione finale**: Coppa della serata + 4 premi buffi estratti dalle statistiche per tutti i 6 amici.

### Serata lunga — 3 ore (8 amici, 2 gironi da 4 fissi poi incrociati)
- **0:00 – 0:20**: Accoglienza, QR per tutti (si collegano i primi 4, gli altri provano subito dopo) e 2 **Gare di riscaldamento** (Girone A e Girone B su `Prato`).
- **0:20 – 1:05**: **Fase a Gironi (8 gare)**: Girone A e Girone B si alternano in 4 gare ciascuno (`Spiaggia`, `Deserto`, `Notte Stellata`, `Vulcano`), sommando i punti personali.
- **1:05 – 1:25**: Pausa cena/snack lunga (20 minuti, si commenta la classifica parziale).
- **1:25 – 2:05**: **Torneo Sfida a Coppie (4 coppie fisse)**: semifinale 1 (Coppia 1 vs 2), semifinale 2 (Coppia 3 vs 4), finale 3°/4° posto e finalissima a Coppie!
- **2:05 – 2:35**: **Giro delle Modalità Speciali (6 partite veloci a rotazione di 4)**: 2 **Acchiappa Corona**, 2 **Caccia alle Stelle** (90 s) e 2 **Gara Pazza** così tutti gli 8 provano ogni modalità.
- **2:35 – 2:50**: **Finalissima della Serata**: prima la **Coppa Salotto** tra i classificati dal 5° all'8° posto (1 gara secca su pista votata da loro), poi la **Finalissima** tra i primi 4 su 2 gare (`Ghiaccio` e `Vulcano`).
- **2:50 – 3:00**: **Grande Cerimonia di Chiusura**: consegna della Coppa, lettura di almeno un premio buffo per ciascuno degli 8 amici e rivincita lampo libera di saluto.

---

## 8. Quindici prove da fare in una serata vera

1. **Scansione QR da 3 metri**: guarda quanti telefoni inquadrano il QR dal divano senza alzarsi; va bene se ci riescono tutti entro 10 secondi.
2. **Rete mista Wi-Fi e dati**: fai collegare 2 telefoni in Wi-Fi e 2 in 4G/5G; va bene se nessun kart ha scatti visibili in curva.
3. **Prima curva senza spiegazioni**: osserva un ospite nuovo alla prima partita; va bene se gira nella direzione giusta entro 5 secondi dal via.
4. **Riconoscimento del proprio riquadro in 4**: guarda se qualcuno fissa lo schermo sbagliato alla partenza; va bene se nessuno si confonde dopo i primi 2 secondi.
5. **Passaggio telefono tra turni (6–8 amici)**: cronometra il cambio di 4 giocatori tra due gare; va bene se i nuovi sono pronti in meno di 30 secondi.
6. **Leggibilità nomi e posizioni da 3 metri**: chiedi a chi siede più lontano di leggere il 2° e il 3° posto durante la corsa; va bene se risponde subito senza strizzare gli occhi.
7. **Effetto della vernice in 4 giocatori**: guarda cosa succede quando qualcuno prende la vernice; va bene se ride e riesce comunque a fare almeno una curva senza schiantarsi subito.
8. **Comprensione della Colla**: osserva la faccia di chi finisce sulla macchia rosa; va bene se capisce all'istante di essere rallentato dalla colla e non crede a un blocco del telefono.
9. **Salto con la Molla**: guarda se chi la usa riesce ad atterrare in pista scavalcando un ostacolo; va bene se almeno 3 salti su 4 finiscono sull'asfalto.
10. **Sbagli di tocco sul telecomando**: conta quante volte qualcuno chiude il browser per sbaglio o molla il Gas premendo l'oggetto; va bene se succede meno di una volta a serata.
11. **Voto della pista da tutti i telefoni**: osserva il voto tra una gara e l'altra; va bene se tutti votano in meno di 8 secondi e capiscono subito quale pista ha vinto.
12. **Partenza della rivincita**: misura quanti secondi passano dal traguardo alla gara successiva; va bene se si riparte in meno di 20 secondi senza alzarsi dal divano.
13. **Bilanciamento rimonte**: controlla dopo 6 gare se vince sempre la stessa persona o se chi era 4° riesce a risalire; va bene se chi guida meglio vince più spesso ma almeno 2 gare su 6 hanno un sorpasso finale.
14. **Volume musica, effetti e clacson**: ascolta in salotto mentre gli amici ridono e parlano; va bene se si sentono i clacson e la telecronaca senza dover urlare per parlarsi.
15. **Stabilità dopo 1 ora continua**: gioca 10 gare di fila con ri-connessioni e cambi personaggio; va bene se non serve mai ricaricare la pagina sul Mac né rientrare col QR.

---

## 9. Le 5 cose che toglierei dallo schermo, e perché

1. **La pillola `Versione 0.4.0` in alto a destra nella schermata di attesa (`1-attesa.jpg`)**: agli amici sul divano non interessa il numero di build; occupa un angolo pulito del cielo e fa sembrare il gioco una prova tecnica invece di una festa pronta.
2. **Lo sfondo a 4 riquadri congelati dietro `Arrivo` e `Podio` (`5-arrivo.jpg`, `6-podio.jpg`)**: quattro striscioni `SGOMMA` tagliati e linee di divisione che passano dietro i testi creano solo confusione visiva e tolgono importanza al momento della vittoria.
3. **La scritta `e freno` dentro il pulsante `Derapa` sul telefono (`7-telecomando.jpg`)**: fa paura a chi gioca per la prima volta (che non vuole frenare!) ed è troppo piccola per essere letta al volo durante una gara frenetica.
4. **Il link `Azzera la serata` messo allo scoperto accanto ai bottoni di gioco (`6-podio.jpg`)**: lasciarlo in bella vista vicino a `Gara singola` e `Torneo` invita solo errori accidentali che rovinano la classifica della serata; va nascosto in un piccolo menu impostazioni o protetto da conferma.
5. **Il secondo bordo giallo sulle piste che non sono in testa al voto (`1-attesa.jpg`)**: vedere due cornici gialle accese insieme crea subito dubbio su quale pista stia vincendo; tenere il giallo acceso solo sulla pista prima in classifica rende la schermata leggibile in mezzo secondo.
