# Critica di Sgomma e materiali per la serata

Nota: analisi basata sulle 7 schermate trovate in `sgomma/gemini/schermate/` (`1-attesa-qr.png` … `7-telefono-arrivo.png`). Per ogni problema è indicato chiaramente ciò che si vede nell'immagine e ciò che si deduce immaginando una vera serata dal divano a 3 metri.

---

## 1. Analisi delle 7 schermate

### 1. Attesa con QR (`1-attesa-qr.png`)
1. **Pulsanti di voto pista e contatore troppo piccoli**
   - **Dove**: colonna sinistra, sotto il QR (`Prato`, `Deserto`, `Ghiaccio` e pallino giallo `4`).
   - **Perché dà fastidio dal divano a 3 metri**: *vedo* tre pillole molto basse e un cerchietto giallo con il numero `4` minuscolo; a 3 metri le sagome delle piste sono quasi indistinguibili e non si capisce chi ha votato cosa.
   - **Come correggere**: aumentare altezza e testo delle tre pillole almeno del 35% e mostrare sotto o dentro la pillola dei pallini colorati con il colore dei giocatori che l'hanno votata.
2. **Nomi giocatori piccoli e nessuna distinzione tra umani, host e computer**
   - **Dove**: in basso a sinistra, i quattro quadrati colorati (`Anna`, `Luca`, `Sara`, `Giulia`).
   - **Perché dà fastidio dal divano a 3 metri**: *vedo* quattro icone molto chiare ma nomi scritti in piccolo sotto, senza alcun segno di chi controlla l'avvio della partita; *immagino* che quando si è in 2 o 3 amici non sia immediato capire quali kart siano umani e quali guidati dal computer, né chi debba premere avvio.
   - **Come correggere**: ingrandire il nome, mettere una piccola coroncina o etichetta `"Host"` sul primo giocatore connesso e mostrare una targhetta `"CPU"` (con colore leggermente attenuato) sui kart lasciati liberi.
3. **Pulsante `"Inizia la gara"` ambiguo rispetto al divano e `"Schermo intero"` poco visibile**
   - **Dove**: pulsante giallo in basso a sinistra (`Inizia la gara`) e pillola scura in basso a destra (`Schermo intero`).
   - **Perché dà fastidio dal divano a 3 metri**: *vedo* un grande bottone sul Mac senza indicazione che si possa partire anche dal telefono, e il tasto `Schermo intero` è piccolo nell'angolo opposto; *immagino* che a inizio serata qualcuno si alzi apposta dal divano per cliccare sul Mac.
   - **Come correggere**: aggiungere una riga sotto il bottone giallo (`"Avvia qui o dal telefono di Anna"`) e rendere `Schermo intero` più contrastato finché la finestra non è già a tutto schermo.

---

### 2. Gara in quattro (`2-gara-in-quattro.png`)
1. **Nessun bordo colorato tra i 4 riquadri e minimappa centrale poco leggibile**
   - **Dove**: croce nera sottile tra i quattro schermi e minimappa al centro assoluto.
   - **Perché dà fastidio dal divano a 3 metri**: *vedo* una linea divisoria sottilissima e tutti i kart raggruppati in un unico punto blu sulla minimappa; *immagino* che nel caos di una partenza in 4 i giocatori perdano facilmente il proprio riquadro e finiscano a guardare quello del vicino per due secondi buoni.
   - **Come correggere**: incorniciare ogni riquadro con un bordo di 5–6 px del colore del giocatore (arancione, rosso, verde, blu), ispessire la croce centrale a 6 px e disegnare i puntini sulla minimappa con leggero offset o contorno scuro ben visibile.
2. **Telecamera bassa che fa coprire il proprio kart e nomi troppo piccoli**
   - **Dove**: centro di ogni riquadro (soprattutto Anna in alto a sinistra e Giulia in basso a destra) + pillole nome in alto agli angoli.
   - **Perché dà fastidio dal divano a 3 metri**: *vedo* che nel riquadro di Anna il kart di Bruno (orso rosso) è in primissimo piano e copre quasi tutta Anna, e nel riquadro di Giulia la rana verde invade l'inquadratura; inoltre le pillole nome (`Anna`, `Luca`, `Sara`, `Giulia`) sono piccole su sfondo nero. A 3 metri si fatica a capire "quale di questi kart sono io?".
   - **Come correggere**: alzare leggermente l'angolo della telecamera in schermo diviso a 4 così si vede meglio sopra i kart dietro, e colorare lo sfondo della pillola nome con il colore del giocatore (testo più grande).
3. **Slot oggetto vuoto al centro in alto e malus poco evidenti**
   - **Dove**: quadrato vuoto grigio-blu in alto al centro di 3 riquadri su 4, e stelline del capogiro sopra la volpe.
   - **Perché dà fastidio dal divano a 3 metri**: *vedo* un quadrato vuoto proprio sulla linea dell'orizzonte dove si guarda la curva successiva, mentre le piccole stelline sopra il kart si notano appena; *immagino* che chi prende il capogiro non si accorga subito del perché lo sterzo si sia invertito.
   - **Come correggere**: nascondere o sfumare molto lo slot oggetto finché è vuoto (facendolo comparire con un lampo solo quando peschi qualcosa) e aggiungere un chiaro bordo/icona viola lampeggiante sul riquadro quando è attivo il capogiro.

---

### 3. Prato (`3-prato.png`)
1. **HUD con poco contrasto sul cielo chiaro e troppo piccolo per la visione da lontano**
   - **Dove**: in alto a sinistra (`Anna`), in alto a destra (`Giro 1/3`) e in basso a sinistra (`1°`).
   - **Perché dà fastidio dal divano a 3 metri**: *vedo* `Giro 1/3` bianco con contorno nero direttamente sul cielo azzurro chiaro e `Anna` piccolissima nell'angolo; su una TV o un Mac a 3 metri i testi sugli angoli risultano minuti e leggermente impastati con lo sfondo luminoso.
   - **Come correggere**: inserire `Giro 1/3` e `1°` in pillole scure (`#16181d`) con testo giallo `#ffd21f` / crema `#fff6e2`, ingrandirli del 25% e aggiungere un margine sicuro di almeno 24 px dai bordi dello schermo.
2. **Pecora poco staccata dallo sfondo e curva cieca senza indicazioni**
   - **Dove**: centro-destra della carreggiata (pecora bianca vicino al cordolo bianco-rosso e prato verde brillante).
   - **Perché dà fastidio dal divano a 3 metri**: *vedo* la pecora bianca proprio davanti al cordolo bianco e senza un'ombra netta a terra; *immagino* che ad alta velocità chi gioca per la prima volta la noti tardi e non intuisca quanto chiuda la curva a sinistra.
   - **Come correggere**: rinforzare l'ombra scura sotto la pecora e posizionare 2–3 piccoli cartelli freccia gialli sul muretto esterno delle curve più strette.
3. **Slot oggetto vuoto centrale e poco feedback di velocità**
   - **Dove**: quadrato grigio vuoto in alto al centro e parte posteriore del kart.
   - **Perché dà fastidio dal divano a 3 metri**: *vedo* ancora il riquadro vuoto fermo al centro in alto e un kart dall'aspetto molto statico sul dritto; *immagino* che con una leggera scia o scintille di derapata la corsa sembrerebbe subito più viva anche a chi guarda dal divano.
   - **Come correggere**: nascondere lo slot oggetto quando è vuoto e aggiungere un feedback visivo morbido (sbuffi dagli scarichi o scintille in derapata).

---

### 4. Deserto con vernice (`4-deserto-vernice.png`)
1. **Vernice troppo opaca proprio sulla traiettoria e sopra lo slot oggetto**
   - **Dove**: metà sinistra (schermo di Anna), macchia azzurra al centro in alto e macchie rosa/gialla sul percorso.
   - **Perché dà fastidio dal divano a 3 metri**: *vedo* 5 macchie piene e opache che coprono gran parte dello schermo stretto da 2 giocatori: la macchia azzurra oscura esattamente la strada davanti al kart e una goccia copre addirittura il bordo dello slot bomba! *Immagino* che invece di far ridere blocchi del tutto la guida contro i muri.
   - **Come correggere**: disegnare la vernice sempre *sotto* l'HUD, abbassarne l'opacità intorno al 75–80% (oppure concentrare le macchie più ai lati lasciando uno spiraglio leggibile sulla linea di corsa).
2. **Strisce turbo poco leggibili sul terreno arancione del Deserto**
   - **Dove**: carreggiata di entrambi gli schermi (tappeti arancioni con frecce gialle su strada marrone e sabbia arancione).
   - **Perché dà fastidio dal divano a 3 metri**: *vedo* che i colori della striscia turbo (arancio e giallo) si fondono con la palette calda del Deserto, perdendo contrasto rispetto a Prato e Ghiaccio.
   - **Come correggere**: aggiungere un contorno scuro (`#16181d`) o un bordo luminoso crema (`#fff6e2`) attorno alle strisce turbo per farle risaltare su qualsiasi pista.
3. **Minimappa in basso al centro confusa con i puntini sovrapposti**
   - **Dove**: al centro in basso, a cavallo della riga verticale tra Anna e Luca.
   - **Perché dà fastidio dal divano a 3 metri**: *vedo* solo il puntino rosso e quello blu/verde, mentre il puntino arancione di Anna non si distingue (è coperto o sparito sotto quello rosso); inoltre la scritta `Giro 1/1` in alto a destra e sinistra ha poco contrasto sul cielo caldo.
   - **Come correggere**: dare ai puntini dei giocatori umani un diametro leggermente maggiore con bordo bianco/nero netto e mettere `Giro 1/1` su una pillola scura.

---

### 5. Arrivo sul Mac (`5-arrivo.png`)
1. **Pulsanti di voto pista minuscoli e rischio di cliccare `"Azzera la serata"`**
   - **Dove**: fascia inferiore sotto le classifiche (`Prossima pista: votate dal telefono`, 3 pillole pista e link `Torna al QR` / `Azzera la serata`).
   - **Perché dà fastidio dal divano a 3 metri**: *vedo* le tre pillole pista molto piccole e i due link secondari sottolineati vicinissimi al bottone giallo `Rivincita`; *immagino* che con un clic frettoloso dal Mac qualcuno possa premere `Azzera la serata` per sbaglio cancellando tutti i punti accumulati dagli amici.
   - **Come correggere**: ingrandire del 40% il blocco di voto pista mostrando i voti in tempo reale, spostare `Azzera la serata` in un angolo secondario e chiedere una conferma rapida prima di azzerare i punti.
2. **Colonne `"Questa gara"` e `"La serata"` sbilanciate e bot bloccati su `"In arrivo"`**
   - **Dove**: tabella a sinistra (4 righe, con Gigi e Ugo su `In arrivo`) rispetto a quella a destra (solo 2 righe).
   - **Perché dà fastidio dal divano a 3 metri**: *vedo* due elenchi di altezza diversa e i due kart del computer ancora `In arrivo`; *immagino* che gli amici si chiedano se devono aspettare che finiscano i bot o perché Gigi e Ugo non abbiano punti a destra.
   - **Come correggere**: etichettare chiaramente i bot con `"CPU"`, calcolare subito il loro arrivo appena tutti gli umani tagliano il traguardo e titolare la colonna di destra `"Classifica amici"`.
3. **Sfondo split-screen tagliato dietro la scritta `"Arrivo!"`**
   - **Dove**: sfondo scuro semitrasparente dietro il titolo giallo e le tabelle.
   - **Perché dà fastidio dal divano a 3 metri**: *vedo* la linea verticale centrale dello schermo diviso che taglia in due lo sfondo proprio dietro `Arrivo!`, insieme a due cerchi grigi piatti sotto i kart fermi. Riduce l'effetto festoso della vittoria.
   - **Come correggere**: applicare una leggera sfocatura (blur) allo sfondo oppure passare a un'unica inquadratura celebrativa del vincitore senza la riga dello split-screen.

---

### 6. Telecomando sul telefono (`6-telecomando.png`)
1. **Dati tecnici inutili (`2 ms diretto`) e assenza del nome/muso del personaggio**
   - **Dove**: in alto al centro (`1° Giro 1/1 2 ms diretto`).
   - **Perché dà fastidio**: *vedo* la scritta tecnica `2 ms diretto`, inutile per amici e bambini, mentre manca il nome o la faccina del personaggio per confermare subito quale kart stai guidando (specialmente se qualcuno si passa il telefono tra una gara e l'altra).
   - **Come correggere**: sostituire `2 ms diretto` con un piccolo pallino verde di stato e mostrare il musetto e il nome del giocatore accanto alla posizione.
2. **Volante statico senza riscontro visivo e testo troppo vicino al bordo inferiore**
   - **Dove**: metà sinistra (volante nero e scritta `Trascina qui per sterzare` quasi incollata al bordo basso).
   - **Perché dà fastidio**: *vedo* la scritta attaccata alla zona della barra Home di iOS e nessun indicatore di quanto stai girando; *immagino* che sterzando con il pollice sinistro senza guardare il telefono si perda facilmente il centro o si attivi per errore lo swipe di uscita dal browser.
   - **Come correggere**: alzare l'intera area volante e la scritta di almeno 24 px (safe area), far ruotare il volante in diretta sotto il dito e aggiungere un leggero scatto di vibrazione al centro.
3. **Tasto oggetto troppo vicino a `Gas` e difficile da premere senza mollare l'acceleratore**
   - **Dove**: lato destro, cerchio crema con la bomba appoggiato quasi sopra al cerchio `Gas`.
   - **Perché dà fastidio**: *vedo* il pulsante oggetto molto vicino a `Gas` e privo di un segnale luminoso quando è pronto; *immagino* che chi tiene sempre premuto `Gas` col pollice destro debba staccare il dito per lanciare la bomba (perdendo velocità) o la lanci per sbaglio.
   - **Come correggere**: aggiungere un alone giallo pulsante quando c'è un oggetto pronto, distanziare leggermente l'icona verso l'interno per raggiungerla senza errori e valutare un interruttore `"Gas automatico"` per i bambini.

---

### 7. Telefono all'arrivo (`7-telefono-arrivo.png`)
1. **Frase ambigua: `"La rivincita parte dal telefono del primo giocatore."`**
   - **Dove**: subito sotto il grande titolo `"Hai vinto!"`.
   - **Perché dà fastidio**: *vedo* che Luca ha vinto la gara (`1°`, `"Hai vinto!"`), eppure legge `"La rivincita parte dal telefono del primo giocatore."` senza avere alcun tasto per farla partire! Chi vince pensa ovviamente di essere lui il "primo giocatore" e aspetta invano.
   - **Come correggere**: scrivere il nome vero di chi controlla la rivincita (es. `"Aspetta che Anna prema Rivincita"`) oppure dare il tasto `"Rivincita"` direttamente al vincitore della gara.
2. **Icone di voto pista tutte bianche e senza stato di selezione visibile**
   - **Dove**: parte bassa, i tre pulsanti `Prato`, `Deserto`, `Ghiaccio`.
   - **Perché dà fastidio**: *vedo* tre sagome bianche identiche nello stile su riquadri grigio scuro: per un bambino o un ospite nuovo non comunicano il tema della pista, e *immagino* che dopo il tocco serva un segnale molto netto per capire di aver votato.
   - **Come correggere**: colorare ogni pulsante o sagoma col colore della pista (verde, arancio, azzurro) e illuminare la scelta fatta con bordo giallo `#ffd21f` e una spunta.
3. **Contrasto debole sulla riga rossa del vincitore (`1° Luca`)**
   - **Dove**: prima riga della classifica centrale (testo nero su fascia rossa).
   - **Perché dà fastidio**: *vedo* testo nero sopra un rosso medio-scuro: rispetto alle altre righe si legge peggio, soprattutto con poca luce in salotto.
   - **Come correggere**: usare testo crema/bianco `#fff6e2` in grassetto sulla barra rossa (oppure fascia gialla `#ffd21f` con testo nero come sul Mac) e trasformare `Cambia nome o personaggio` in un bottone secondario ben staccato dal bordo inferiore.

---

## 2. Tabella dei problemi ordinata per importanza

| Schermata | Problema | Soluzione | Gravità (1–5) |
| :--- | :--- | :--- | :---: |
| Gara in quattro | Mancano bordi colorati sui 4 riquadri e la telecamera bassa lascia il kart dietro coprire il proprio | Bordo di 5–6 px del colore del giocatore per ogni riquadro, croce centrale più spessa e telecamera leggermente rialzata | 5 |
| Deserto con vernice | Macchie di vernice 100% opache al centro della traiettoria e sopra lo slot oggetto | Disegnare la vernice sotto l'HUD, opaca al 75–80% e più distribuita ai lati | 5 |
| Telefono all'arrivo | Frase "primo giocatore" confusa con chi è arrivato 1° (che cerca invano il tasto Rivincita) | Indicare il nome reale dell'host ("Aspetta Anna") oppure dare il tasto Rivincita a chi ha vinto | 5 |
| Telecomando | Tasto oggetto attaccato a `Gas` e area sterzo troppo vicina alla barra inferiore di sistema | Safe area di +24 px dal bordo basso, volante che ruota sotto il dito, tasto oggetto più distinto (e opzione gas automatico) | 4 |
| Arrivo | Rischio di cliccare per sbaglio `Azzera la serata` e pillole voto pista minuscole da 3 metri | Spostare `Azzera la serata` con conferma rapida e ingrandire il blocco voto pista del 40% | 4 |
| Attesa con QR | Voti pista piccoli e nessuna distinzione chiara tra giocatori umani, host e bot | Pillole pista più grandi con pallini colorati dei voti, targhetta `Host` e badge `CPU` sui posti liberi | 4 |
| Gara in quattro | Minimappa con puntini sovrapposti e malus capogiro poco leggibile da 3 metri | Puntini umani più grandi con bordo scuro e cornice viola lampeggiante sul riquadro in capogiro | 4 |
| Prato | `Giro 1/3` e `1°` direttamente sul cielo chiaro senza pillola scura di contrasto | Inserire giro e posizione in pillole scure `#16181d` con testo giallo/crema e margine sicuro di 24 px | 3 |
| Deserto con vernice | Strisce turbo arancio-gialle mimetizzate sul terreno caldo del Deserto | Aggiungere contorno scuro `#16181d` o bordo luminoso crema `#fff6e2` alle strisce turbo | 3 |
| Telefono all'arrivo | Tre pulsanti pista tutti bianchi poco intuitivi per nuovi giocatori e bambini | Colorare i pulsanti con il colore del mondo (verde, arancio, azzurro) e bordo giallo `#ffd21f` al voto | 3 |
| Telecomando | Testo tecnico `2 ms diretto` inutile e assenza di nome/musetto del proprio personaggio | Rimuovere il dato tecnico (solo puntino verde) e mostrare icona e nome del personaggio in alto | 3 |
| Arrivo | Bot fermi su `In arrivo` e colonne sinistra/destra sbilanciate | Etichettare i bot come `CPU`, chiudere subito i loro tempi all'arrivo degli umani e titolare `"Classifica amici"` | 3 |
| Prato | Pecora poco staccata dai cordoli bianchi e curva cieca senza segnalazione | Ombra più scura sotto la pecora e cartelli freccia gialli sul bordo esterno delle curve strette | 3 |
| Telefono all'arrivo | Poco contrasto tra testo nero e fascia rossa sulla riga `1° Luca` | Usare testo crema `#fff6e2` sulla barra rossa (o barra gialla `#ffd21f` con testo nero) | 3 |
| Attesa con QR | `Inizia la gara` non spiega se parte anche dal telefono; `Schermo intero` poco visibile | Aggiungere sottotitolo `"Avvia qui o dal telefono di Anna"` e contrastare di più `Schermo intero` | 2 |
| Gara in quattro / Prato | Slot oggetto vuoto occupa lo spazio al centro in alto dell'orizzonte | Nascondere o attenuare lo slot finché è vuoto, mostrandolo con animazione quando raccogli un oggetto | 2 |
| Arrivo | Linea dello split-screen ancora visibile dietro la scritta `Arrivo!` | Applicare leggero blur allo sfondo o passare a un'unica camera sul vincitore | 2 |
| Prato | Sensazione di velocità poco marcata sul dritto per chi guarda dal divano | Aggiungere leggere scintille in derapata e piccoli sbuffi dagli scarichi | 2 |

---

## 5. Programma di una serata di 2 ore per 6–8 amici (con 4 posti in gara)

Con gare da circa 100 secondi, nessuno aspetta mai più di 2 minuti se si alternano due batterie rapide (**Gruppo A** e **Gruppo B**, da 3 o 4 persone ciascuno).

### Scaletta della serata
- **0:00 – 0:15 | Riscaldamento e QR (2 gare di prova)**
  - Si legge ad alta voce la guida rapida (30 secondi).
  - Gruppo A fa 1 gara di prova su **Prato**, poi Gruppo B fa 1 gara di prova su **Prato**. Chi guarda tifa e impara vedendo le curve sul Mac.
- **0:15 – 0:55 | Torneo a Batteria (6 gare ufficiali, 3 per gruppo)**
  - Si alternano sempre Gruppo A e Gruppo B: una gara ciascuno su **Prato**, una su **Deserto** e una su **Ghiaccio**.
  - Si segnano su un foglio i punti di ogni amico (10 al 1°, 7 al 2°, 5 al 3°, 3 al 4°). Con 6 o 7 amici il computer riempie i posti liberi ma non entra nella classifica del salotto.
- **0:55 – 1:10 | Pausa merenda + "Gara della Pecora"**
  - Pausa chiacchiere, bevande e snack.
  - Chi vuole fa 1 gara libera veloce su pista votata a sorpresa: nessuna classifica, solo risate.
- **1:10 – 1:45 | Finale di Consolazione e Finalissima**
  - **Coppa Salotto (1 gara secca)**: i 2–4 amici rimasti fuori dai primi 4 corrono una finale tutta loro su pista votata da loro, così nessuno si sente escluso.
  - **Finalissima (3 gare)**: i 4 migliori della classifica punti si sfidano in un mini-campionato su **Prato**, **Deserto** e **Ghiaccio**. Chi fa più punti nelle 3 gare vince la serata!
- **1:45 – 2:00 | Rivincite lampo e premiazione**
  - Ultime 2–3 gare "sfida il campione" (chiunque può chiedere la rivincita) e premiazione finale.

### Penitenze leggere (sempre simpatiche, zero imbarazzo)
- **Ultimo di batteria**: fa il telecronista ad alta voce per tutta la gara dell'altro gruppo!
- **Chi centra una pecora o finisce nella vernice**: fa il verso del proprio animale (volpe, orso, rana o pinguino) per 3 secondi oppure riempie i bicchieri sul tavolino.
- **Ultimo della serata**: scatta la foto ricordo al campione e ha il privilegio di scegliere la prima pista della prossima serata.

### Premio finale
- La **Coppa della Serata** (stampata o mostrata sul grande schermo, oppure una coroncina di carta / snack speciale riservato al vincitore) + il titolo di **Campione del Divano**, con diritto di scegliere per primo il personaggio la volta successiva.

---

## 6. Questionario lampo di fine serata (6 domande, massimo 1 minuto)

Da far compilare o rispondere a voce mentre si sgranocchia qualcosa alla fine:

1. **Collegare il telefono col QR è stato facile?** *(Da 1 = complicato a 5 = un lampo)*
2. **Come ti sei trovato a usare il telefono come volante?** *(Comodo / Così così / Scomodo)*
3. **Dal divano riuscivi a leggere bene la tua posizione, il giro e gli oggetti?** *(Sì subito / A volte mi perdevo / Facevo fatica)*
4. **Qual è stata la tua pista preferita stasera?** *(Prato / Deserto / Ghiaccio)*
5. **Quale oggetto ti ha fatto ridere di più e quale invece ti è sembrato troppo fastidioso?** *(Due nomi)*
6. **Se potessimo migliorare una sola cosa prima della prossima serata, cosa cambieresti?** *(Una frase breve)*
