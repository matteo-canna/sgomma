# Critica della versione 0.9.2 / 0.9.3 (per la 1.0)

Scelta presa in autonomia: tutte e 12 le schermate allegate si aprono regolarmente e sono state analizzate nell'ordine numerico (`01` → `12`), escludendo luce, ombre, acqua e fiamme delle piste come richiesto.

---

## 1. Analisi schermata per schermata

### 01 — Attesa con QR (`01-corona-lobby.jpg`)
1. **Dove:** riquadro modalità in basso a sinistra (`Acchiappa Corona` + anteprima + tre tasti `Caos`).
   - **Vedo:** non c'è nessuna freccia, cornice gialla o scritta che faccia capire che cliccando si cambia modalità.
   - **Perché dà fastidio a 3 metri:** chi guarda il Mac pensa che esista solo `Acchiappa Corona` e non capisce come passare a `Gara`, `Coppie` o `Stelle`.
   - **Correzione:** aggiungi bordo `2px solid #ffd21f` al riquadro modalità, frecce `‹` e `›` larghe `36px` in `#ffd21f` ai lati dell'anteprima e sottotitolo `"Cambia modalità"` in `#fff6e2` (`14px`).
2. **Dove:** griglia delle 10 piste al centro in basso (`Votate la pista dal telefono, o la scelgo io`).
   - **Vedo:** le 10 miniature sono molto piccole (`~115×48px` in proporzione), senza fascia scura uniforme sotto il testo (su `Ghiaccio`, `Parco Ciliegi` e `Valle Sapone` il bianco fonde con lo sfondo chiaro) e non mostrano chiaramente la pista selezionata né eventuali voti.
   - **Perché dà fastidio a 3 metri:** i titoli delle piste più chiare spariscono e nessuno capisce su cosa si correrà tra 3 secondi.
   - **Correzione:** aggiungi una fascia inferiore semitrasparente `rgba(22,24,29,0.78)` alta `22px` su ogni miniatura, testo `#fff6e2` grassetto minimo `16px`, e bordo `3px solid #ffd21f` + badge giallo con il conteggio voti sulla pista in testa.
3. **Dove:** targhette sotto i 4 kart (`1 Mariachiara8 / dà il via`, `2 Luca / Bruno`, `3 Sara / Gigi`, `4 Giulia / Ugo`).
   - **Vedo:** sotto `Mariachiara8` la scritta `dà il via` sostituisce il nome dell'animale (`Zoe`), mentre gli altri mostrano `Bruno`, `Gigi`, `Ugo`.
   - **Perché dà fastidio a 3 metri:** i nomi secondari sono molto piccoli e asimmetrici; inoltre `Versione 0.9.2` in alto a destra ha lo stesso identico aspetto di un pulsante (`Audio: pieno`, `Schermo intero`).
   - **Correzione:** mostra sempre il nome animale (`Zoe`) sotto il nome del giocatore e sposta una piccola corona/stella `#ffd21f` accanto al numero `1` per indicare il capogruppo; trasforma `Versione 0.9.2` in testo semplice `12px` a opacità `0.6` senza sfondo pulsante.

### 02 — Regole prima del via (`02-corona-regole.jpg`)
1. **Dove:** scheda centrale `Acchiappa Corona`.
   - **Vedo:** copre il centro di tutti e 4 i riquadri ma non mostra nessun timer né un'indicazione `"Si parte tra..."` o `"Premi GAS per iniziare"`.
   - **Immagino:** sparisce da sola dopo qualche secondo, oppure aspetta il via del capogruppo.
   - **Perché dà fastidio a 3 metri:** quattro amici guardano lo schermo chiedendosi se devono toccare il telefono o aspettare.
   - **Correzione:** aggiungi una barra gialla `#ffd21f` alta `6px` in fondo alla card che si svuota in 4 secondi con la scritta `"Si parte tra 3..."` (`18px` bold `#ffd21f`).
2. **Dove:** testo delle regole dentro la scheda centrale (`Un punto al secondo a chi ha la corona. Tocca il kart per rubarla!`).
   - **Vedo:** l'illustrazione prende circa il 75% dell'altezza della card mentre il testo è piccolo su due righe compatte.
   - **Perché dà fastidio a 3 metri:** chi legge dal divano ha pochi secondi e fatica a decifrare il corpo piccolo.
   - **Correzione:** riduci l'immagine al 55% dell'altezza della card e porta il testo a `22–24px` `#fff6e2` con parole chiave in `#ffd21f` (`1 punto/s`, `Tocca il kart per rubarla!`).
3. **Dove:** barra punteggi in alto al centro (`2:00 [volpe] 0 [orso] 0 [rana] 0 [pinguino] 0`).
   - **Vedo:** la pillola scura si appoggia sullo striscione 3D `SGOMMA` dietro, con musi minuscoli (~20px) senza il colore del giocatore.
   - **Perché dà fastidio a 3 metri:** i quattro zeri e i musi piccoli si impastano con la grafica gialla/nera dello striscione.
   - **Correzione:** alza la pillola a `48px`, aggiungi un bordo `2px solid #fff6e2`, ingrandisci i musi a `30px` dentro un cerchio del colore del giocatore e porta i punteggi a `22px` bold.

### 03 — Gara a Coppie (`03-coppie-gara.jpg`)
1. **Dove:** bordi dei 4 riquadri split-screen e barra punteggio squadra in alto (`● Clacson d'Oro 8 - 17 Semafori ◆`).
   - **Vedo:** i 4 riquadri mantengono i colori individuali (arancione, rosso, verde, blu) invece dei colori delle due squadre, mentre il simbolo squadra accanto ai nomi (`●` giallo e `◆` blu) è minuscolo.
   - **Perché dà fastidio a 3 metri:** non si capisce al volo chi è compagno di chi! Anzi, `Giulia` ha bordo blu e simbolo blu, quindi sembra l'unica dei Semafori mentre `Luca` ha bordo rosso.
   - **Correzione:** in `Coppie`, colora i bordi dei riquadri con i **due colori di squadra** (`#ffd21f` giallo per squadra 1, `#38c2ff` azzurro per squadra 2), raddoppia la dimensione dei simboli `●` e `◆` a `22px` e aggiungi una fascetta squadra sul cartellino di ciascun giocatore.
2. **Dove:** minimappa al centro dello schermo.
   - **Vedo:** i 4 kart sono sovrapposti quasi nello stesso punto e si legge solo il rombo rosso `L`, nascondendo gli altri 3.
   - **Perché dà fastidio a 3 metri:** nei gruppi compatti la minimappa smette di informare dove sono i compagni.
   - **Correzione:** applica un piccolo offset radiale (`±6px`) quando due marker distano meno di `12px` e mostra sempre sopra il marker della squadra in vantaggio con contorno bianco `2px`.
3. **Dove:** distacchi sotto `Giro 1/2` (`Giulia a 0,5 s`, `Mariachiara8 a 0,1 s`, `Luca a 0,1 s`).
   - **Vedo:** testo minuscolo (~13px) su pillola scura stretta.
   - **Perché dà fastidio a 3 metri:** è quasi illeggibile dal divano e distrae da `Giro 1/2` e dai simboli squadra.
   - **Correzione:** rimuovilo del tutto in 4 giocatori (vedi anche Compito 7), oppure mostralo solo nell'ultimo giro a `18px` bold.

### 04 — Caccia alle Stelle (`04-stelle-gara.jpg`)
1. **Dove:** banner telecronaca in basso al centro (`Mariachiara8 vola sulla stella gigante da 3!`).
   - **Vedo:** testo nero relativamente piccolo su pillola crema `#fff6e2` appoggiata sulla linea di divisione inferiore tra i riquadri 3 e 4.
   - **Perché dà fastidio a 3 metri:** a distanza di salotto si legge a fatica nei 2 secondi in cui compare e manca del colore del giocatore nominato.
   - **Correzione:** porta il testo a `22px` bold, aggiungi bordo `3px solid #16181d` + ombra morbida e metti l'icona del personaggio (`28px`) sul lato sinistro del banner.
2. **Dove:** riquadri punteggio per giocatore (`3 punti`, `0 punti`) sotto ogni nome.
   - **Vedo:** tutti e 4 i riquadri sono uguali (bianco su nero), senza icona stella e senza evidenziare chi è in testa.
   - **Perché dà fastidio a 3 metri:** devi leggere quattro scritte uguali per capire chi sta vincendo invece di vederlo con la coda dell'occhio.
   - **Correzione:** aggiungi una stella gialla `#ffd21f` (`22px`) prima del numero (`★ 3`) e colora il bordo del riquadro di chi è in testa in `#ffd21f` (`3px`).
3. **Dove:** stelle dorate lontane sulla pista `Giungla d'Oro` (es. in alto a sinistra davanti a `Mariachiara8`).
   - **Vedo:** la stella gialla sulla strada di pietra sabbia chiara (`#d9c59a`) ha pochissimo contrasto da lontano.
   - **Perché dà fastidio a 3 metri:** finché non ci sei quasi sopra non vedi dove sterzare per prenderla.
   - **Correzione:** aggiungi un disco d'ombra scuro (`rgba(22,24,29,0.55)`) sul terreno sotto ogni stella e un anello contorno scuro/luminoso attorno alle stelle da 3 punti.

### 05 — Gara Pazza (`05-pazza-gara.jpg`)
1. **Dove:** pillola della mini-regola attiva in alto al centro (`Specchio Mini`).
   - **Vedo:** è una pillola minuscola e stretta, quasi invisibile, con solo il nome (`Specchio Mini`) e una sottile riga gialla di progresso; non spiega cosa succede (`STERZO INVERTITO!`) e non mostra i secondi rimasti.
   - **Perché dà fastidio a 3 metri:** i kart diventano piccoli e sterzano al contrario all'improvviso e dal divano nessuno capisce perché, pensando a un bug del telefono!
   - **Correzione:** all'attivazione mostra per 2 secondi un banner centrale largo (`32px` bold `#ffd21f` su `#16181d`) con l'avviso esplicito (`MINI E AL ROVESCIO!`), poi riducilo in alto in una pillola alta `44px` con icona + testo breve (`Specchio Mini · 6 s`) e bordo giallo `#ffd21f`.
2. **Dove:** box oggetto di `Mariachiara8` e `Luca` (in alto nei loro riquadri).
   - **Vedo:** l'icona è una macchia rosa a punte (`vernice` o `colla`) senza testo sotto.
   - **Perché dà fastidio a 3 metri:** a distanza sembra una stella fucsia e chi gioca per la prima volta non sa se rallenta, acceca o fa saltare.
   - **Correzione:** aggiungi sotto l'icona una micro-etichetta di una parola (`Vernice`, `Colla`, `Scudo`, `Molla`) in `13px` bold `#16181d` dentro la stessa cornice crema (allungando il box di `14px` in basso).
3. **Dove:** minimappa al centro dello schermo (`M`, `L` sovrapposti).
   - **Vedo:** ancora una volta le 4 iniziali sono impilate una sopra l'altra (si leggono solo `M` e `L`, spariscono `S` e `G`).
   - **Perché dà fastidio a 3 metri:** inutile per Sara e Giulia che non trovano il proprio pallino.
   - **Correzione:** applica l'offset anti-sovrapposizione (`±6px`) come indicato in `03-coppie-gara.jpg`.

### 06 — Arrivo Acchiappa Corona (`06-corona-fine.jpg`)
1. **Dove:** tabella `Questa gara` in alto a sinistra.
   - **Vedo:** `1° Giulia — 6 s di corona (+10)` e `2° Sara — 6 s di corona (+7)` hanno lo stesso identico valore `6 s`, ma Giulia prende 10 punti e Sara 7 senza alcuna spiegazione visibile.
   - **Immagino:** il gioco spareggia sui decimi di secondo o sull'ordine di chi l'ha tenuta per ultimo, ma arrotonda all'intero in tabella.
   - **Perché dà fastidio a 3 metri:** sul divano scatta subito la discussione ("Avevo 6 secondi anch'io!").
   - **Correzione:** mostra un decimale solo in caso di parità (`6,4 s` vs `6,1 s`) oppure aggiungi un tag giallo `Spareggio` / `Arrivo` accanto al 1° posto.
2. **Dove:** coppia di bottoni scuri sotto la tabella (`Torna al QR` e `Azzera la serata`).
   - **Vedo:** sono due rettangoli scuri identici, distanti pochi pixel.
   - **Perché dà fastidio a 3 metri:** un clic distratto su `Azzera la serata` cancella tutti i punti del torneo senza distinzione visiva.
   - **Correzione:** sposta `Azzera la serata` nelle impostazioni o coloralo rosso tenue (`#7a222b` con bordo `#e63946`), separandolo di almeno `24px` da `Torna al QR` e richiedendo un doppio clic `"Sicuro?"`.
3. **Dove:** tasto `Premi` in basso a destra sotto `Rivincita`.
   - **Vedo:** `Premi` ha lo stesso grigio spento di `Torneo`, nascosto nell'angolo inferiore destro.
   - **Perché dà fastidio a 3 metri:** a fine serata gli amici rischiano di chiudere il gioco senza mai scoprire i premi buffi.
   - **Correzione:** dopo la 3ª gara della serata (o a fine torneo) evidenzia `Premi` con bordo `2px solid #ffd21f` e icona trofeo `#ffd21f`.

### 07 — I premi della serata (`07-corona-premi.jpg`)
1. **Dove:** testo dentro tutte e tre le schede premio (`Paraurti Allegro`, `Spirito Rimonta`, `Guida al Comando`).
   - **Vedo:** il nome del giocatore è ripetuto due volte di seguito! (`Mariachiara8  Mariachiara8 ha dato 8 buffe spintarelle...`, `Giulia  Giulia ha recuperato 3 posizioni...`, `Sara  Ben 12 secondi davanti a tutti: che ritmo di Sara!`).
   - **Perché dà fastidio a 3 metri:** sembra un errore di stampa evidente e allunga inutilmente la frase riducendo la leggibilità.
   - **Correzione:** togli il prefisso nome in grassetto prima della frase (oppure metti il nome del giocatore in un badge colorato sopra il titolo e lascia la motivazione pulita sotto a `20px`).
2. **Dove:** elenco completo dei premi (3 schede su 4 giocatori).
   - **Vedo:** in una gara a 4 (`Mariachiara8`, `Giulia`, `Sara`, `Luca`), `Luca` non riceve nessun premio.
   - **Perché dà fastidio a 3 metri:** in un gioco da serata e per bambini lasciare una sola persona senza premio spegne l'entusiasmo proprio sul finale.
   - **Correzione:** assegna sempre **un premio a ogni giocatore umano** (4 card in 2×2 con 4 amici), garantendo che nessuno resti escluso.
3. **Dove:** pulsante `Chiudi i premi` in basso.
   - **Vedo:** bottone piccolo, scuro su sfondo scuro sfocato, senza alcun riferimento al telefono del capogruppo.
   - **Perché dà fastidio a 3 metri:** chi è sul divano non capisce se deve alzarsi per cliccare sul Mac.
   - **Correzione:** ingrandisci il bottone a `220×52px` con sfondo `#ffd21f` e testo `#16181d` (`20px` bold) e aggiungi sotto `"oppure dal telefono di Mariachiara8"`.

### 08 — Telefono del capogruppo in attesa (`08-corona-tel-capo.jpg`)
1. **Dove:** area destra del telefono in orizzontale (`Vota la pista` + `Inizia la gara`).
   - **Vedo:** manca del tutto il selettore di modalità (sul Mac è attiva `Acchiappa Corona`, ma dal telefono il capo non può cambiarla!), la tab `Gara` in basso NON è colorata in giallo (non si capisce in quale sezione ci si trovi) e `Bosco d'Autunno` va su due righe coprendo l'immagine.
   - **Perché dà fastidio (sul divano):** il capogruppo deve comunque alzarsi e andare al Mac per cambiare modalità!
   - **Correzione:** evidenzia la tab attiva `Gara` in `#ffd21f`, aggiungi una pillola `Modalità: Acchiappa Corona ▾` subito sopra `Vota la pista`, e accorcia o metti su una sola riga i titoli delle piste con font `12px` su fascia scura.
2. **Dove:** colonna sinistra del telefono (sfondo arancione con il kart 3D di Zoe).
   - **Vedo:** occupa il 36% della larghezza dello schermo in orizzontale solo per mostrare il kart, schiacciando le 10 piste su 3 righe strette alte appena `~44px`.
   - **Perché dà fastidio:** con pollici grandi si sbaglia pista facilmente e si rischia di toccare `Inizia la gara` per errore.
   - **Correzione:** in orizzontale riduci il pannello sinistro al 24% (o mostra solo musetto + nome + badge `1` in una barra superiore compatta) e dai alle piste tasti alti almeno `54px` su 2 righe da 5.
3. **Dove:** griglia delle 10 piste.
   - **Vedo:** nessun contorno o spunta indica quale pista hai votato.
   - **Perché dà fastidio:** l'utente tocca più volte chiedendosi se il voto sia partito.
   - **Correzione:** mostra bordo `3px solid #ffd21f` + badge `"Votata"` in giallo sulla pista scelta.

### 09 — Telefono in gara (`09-corona-tel-gara.jpg`)
1. **Dove:** tasto oggetto in alto a destra (cerchio crema con macchia rosa) e tasto altoparlante verde scuro nell'angolo in alto a destra.
   - **Vedo:** il tasto oggetto non ha alcuna scritta (es. `USA` o `VERNICE`) ed è molto in alto; l'icona dell'altoparlante `(🔊)` sembra un pulsante per togliere l'audio invece del clacson.
   - **Perché dà fastidio:** un nuovo giocatore non capisce cosa fa il cerchio rosa e non osa premere l'altoparlante per paura di zittire il Mac (oppure lo tocca per sbaglio!).
   - **Correzione:** abbassa il tasto oggetto di `24px` verso l'arco naturale del pollice destro aggiungendo una piccola etichetta `USA` (`13px` bold `#16181d`), e sostituisci l'altoparlante con un'icona trombetta/clacson chiara (o rimuovilo se è il muto).
2. **Dove:** barra superiore sinistra (`○ [rana] Sara 1° 6 s · 1:47`).
   - **Vedo:** testo nero piccolo su sfondo verde acceso (`#37b34a`), preceduto da un cerchietto vuoto `○` non spiegato.
   - **Perché dà fastidio:** in salotto con luce bassa o di sfuggita il nero sul verde medio ha contrasto insufficiente e il cerchietto `○` non si capisce (connessione? corona?).
   - **Correzione:** racchiudi la barra di stato in una pillola scura `#16181d` con testo `#fff6e2` (`16px` bold) e sostituisci `○` con un'icona chiara (es. piccola corona grigia/gialla o pallino verde connessione).
3. **Dove:** lato sinistro (`Trascina qui per sterzare`) e coppia `Derapa e freno` / `Gas` a destra.
   - **Vedo:** la scritta dice `Trascina qui per sterzare`, mentre il gioco è presentato come "il telefono diventa il volante" (chi arriva pensa di inclinare il telefono); inoltre `Derapa e freno` è vicinissimo a `Gas` (`~8px` di margine).
   - **Perché dà fastidio:** con pollici grandi si preme `Derapa` al posto di `Gas` frenando sul rettilineo, e chi prova a inclinare il telefono non capisce perché il kart va dritto.
   - **Correzione:** separa `Derapa` e `Gas` di almeno `20px` (spostando `Derapa` leggermente più a sinistra/in alto), aggiungi due frecce `◀ ▶` ai lati del volante disegnato e rendi il testo `"Trascina a destra o sinistra"` (`16px` bold in pillola semitrasparente).

### 10 — Telefono Garage (`10-corona-garage.jpg`)
1. **Dove:** orientamento dell'intera schermata (verticale) rispetto a `08` e `09` (orizzontali).
   - **Vedo:** il Garage è impaginato in verticale, mentre la lobby e la gara sono in orizzontale.
   - **Perché dà fastidio:** costringe a ruotare il telefono avanti e indietro tra gara e garage (un incubo per chi ha il blocco rotazione attivo su iOS/Android).
   - **Correzione:** supporta anche il layout orizzontale (kart 3D a sinistra 40%, categorie e griglia 4×3 a destra 60%), così il telefono non si deve mai girare durante la serata.
2. **Dove:** parte bassa della griglia `Adesivo` (sotto `Zampetta`, `Cometa`, `Sorriso`, `Sole Raggiante`).
   - **Vedo:** si intravede appena 10% di una quarta riga tagliata (`Diamante`), senza barra di scorrimento né sfumatura.
   - **Perché dà fastidio:** sembra un difetto di taglio e molti non scoprono gli adesivi sotto.
   - **Correzione:** aggiungi una sfumatura scura alta `24px` (`linear-gradient` verso `#16181d`) sul bordo inferiore della griglia e una scrollbar sottile visibile (`4px`, `#ffd21f`).
3. **Dove:** anteprima 3D del kart di `Luca / Bruno` in alto.
   - **Vedo:** non c'è alcun invito a ruotare il kart né un tasto rapido `"Pronto / Torna alla gara"`.
   - **Immagino:** si può trascinare il kart 3D per ruotarlo, ma nessun segnale lo suggerisce.
   - **Correzione:** aggiungi una piccola icona `↻` (`24px`, opacità `0.7`) nell'angolo in basso a destra del riquadro 3D e un bottone compatto `"Fatto"` (`#ffd21f`) in alto a destra.

### 11 — Telefono Album (`11-corona-album.jpg`)
1. **Dove:** icone delle figurine bloccate (`Oro al Primo Colpo`, `Festa sul Podio`, `Bip Bip Allegro`, ecc.).
   - **Vedo:** sono disegnate in contorno nero/grigio scuro su card grigio-blu scuro (`#2b313f`).
   - **Perché dà fastidio:** al buio sul divano il contrasto è bassissimo e tutte le 30 figurine sembrano macchie grigie uguali.
   - **Correzione:** aumenta la luminosità delle icone bloccate a `#8a95a8` (opacità `0.65`) e aggiungi un piccolo lucchetto discreto nell'angolo in alto a destra.
2. **Dove:** etichette e contatore di collezione.
   - **Vedo:** non compare da nessuna parte la rarità (`Comune`, `Rara`, `Epica`) né il totale sbloccato (`1/30`).
   - **Perché dà fastidio:** toglie il gusto della collezione e non fa capire quali figurine sono traguardi speciali.
   - **Correzione:** aggiungi una striscia superiore `"Album: 1 / 30"` (`16px` bold `#fff6e2`) e un pallino/bordo superiore colorato per rarità su ogni card (`#9aa5b8` comune, `#38c2ff` rara, `#ffd21f` epica).
3. **Dove:** barra di progresso della Patente in alto (`Patente di Cartone`) vs barra delle figurine sotto (`Festa sul Podio`).
   - **Vedo:** la barra della patente è verde (`#37b34a`) senza numeri (`1/3`), mentre le barre delle figurine sotto sono gialle (`#ffd21f`) con numeri (`1/3`).
   - **Perché dà fastidio:** incoerenza visiva immediata nella stessa schermata.
   - **Correzione:** usa lo stesso giallo `#ffd21f` per entrambe le barre e mostra sempre il contatore (`1 / 3 gare`) a destra della barra patente.

### 12 — Podio finale (`12-c4-podio.jpg`)
1. **Dove:** titolo in alto a sinistra `Coppa a Gigi!`.
   - **Vedo:** si sovrappone direttamente sopra lo striscione 3D `SGOMMA` dietro, impastando giallo su giallo/nero.
   - **Perché dà fastidio a 3 metri:** sporca proprio il momento più bello della serata (la proclamazione del vincitore).
   - **Correzione:** sposta la telecamera del podio leggermente più a destra/più alta in modo che il terzo superiore sinistro inquadri solo cielo azzurro pulito, oppure aggiungi dietro `Coppa a Gigi!` una fascia scura arrotondata (`rgba(22,24,29,0.75)`).
2. **Dove:** nomi sui 4 gradini (`2° Ugo`, `1° Gigi`, `3° Anna`, `4° Luca`) e striscia `Penitenza per Luca`.
   - **Vedo:** i kart del computer (`Gigi`, `Ugo`) compaiono senza alcuna etichetta `CPU` accanto agli umani (`Anna`, `Luca`), e la frase della penitenza in basso (`Penitenza per Luca: Racconta la tua gara come se fossi un telecronista sportivo.`) è scritta piccola (~13–14px).
   - **Perché dà fastidio a 3 metri:** gli ospiti si chiedono chi sia `Gigi` che ha vinto la coppa e devono avvicinarsi al Mac per leggere la penitenza ad alta voce.
   - **Correzione:** aggiungi un badge `CPU` (`#2a2f3b`, testo `#fff6e2` `12px`) accanto a `Gigi` e `Ugo`, e aumenta la scritta della penitenza a `20px` bold (su 2 righe se serve).
3. **Dove:** area pulsanti in basso a destra (`Gara singola` + `Torneo`).
   - **Vedo:** rispetto a `06-corona-fine.jpg` scompare del tutto il tasto `Premi`, e il bottone principale cambia nome da `Rivincita` a `Gara singola`.
   - **Perché dà fastidio a 3 metri:** proprio alla fine di un torneo (il momento naturale per consegnare i premi buffi!) il tasto `Premi` non c'è.
   - **Correzione:** rimetti `Premi` ben visibile accanto a `Torneo` (con bordo `#ffd21f`) e mantieni etichette coerenti (`Nuova gara` / `Rivincita`).

---

## 2. Classifica dei 10 problemi più gravi

| # | Schermata | Problema | Impatto (1-5) | Fatica (1-5) |
|---|---|---|---:|---:|
| 1 | `03` Coppie | Bordi split-screen con colori individuali invece dei colori di squadra: a 3 m non si capisce chi sta con chi | 5 | 1 |
| 2 | `05` Pazza | Mini-regola attiva (`Specchio Mini`) in pillola minuscola senza spiegazione né countdown: sembra un bug | 5 | 1 |
| 3 | `08` Tel. capo | Il capogruppo non può cambiare modalità/caos dal telefono (deve alzarsi fino al Mac) | 5 | 2 |
| 4 | `10` / `11` Tel. | Cambio forzato tra telefono orizzontale (lobby/gara) e verticale (garage/album) | 4 | 3 |
| 5 | `07` Premi | Nome giocatore ripetuto due volte di fila in ogni card e 1 giocatore su 4 escluso dai premi | 4 | 1 |
| 6 | `09` Tel. gara | Tasto oggetto senza scritta e troppo in alto + icona altoparlante ambigua + `Derapa` attaccato a `Gas` | 4 | 1 |
| 7 | `06` Arrivo | Parità `6 s` tra 1° e 2° senza spiegazione dello spareggio + `Azzera la serata` identico a `Torna al QR` | 4 | 1 |
| 8 | `01` Lobby | Box modalità non sembra cliccabile e titoli delle 10 piste poco leggibili su sfondi chiari | 4 | 1 |
| 9 | `12` Podio | Titolo `Coppa a Gigi!` sovrapposto allo striscione `SGOMMA`, bot senza `CPU`, tasto `Premi` sparito | 4 | 1 |
| 10 | `03` / `05` Gara | Minimappa con i 4 marker impilati uno sopra l'altro quando il gruppo è compatto | 3 | 1 |

---

## 3. Sembra un gioco commerciale? Cinque differenze e rimedi leggeri (60 fps garantiti)

Sgomma ha già un'identità molto allegra e pulita, ma a colpo d'occhio si notano **5 differenze** rispetto a un titolo da scaffale (tutte risolvibili senza appesantire la GPU del portatile):

1. **Titoli e HUD che si sovrappongono a elementi 3D rumorosi** (es. `Coppa a Gigi!` sopra lo striscione `SGOMMA` in `12`, barra `2:00` sopra `SGOMMA` in `02`).
   - *Rimedio economico (0 fps):* inquadrature fisse di lobby/podio con il terzo superiore su cielo pulito + pillole HUD con ombra CSS e margine minimo di `16px`.
2. **Poca sensazione di velocità nei 4 riquadri** (in `03`, `04`, `05` i rettilinei sembrano statici, tranne le fiammelle degli scarichi).
   - *Rimedio economico (<0,5 ms/frame):* 4–6 linee di velocità in overlay 2D ai bordi del riquadro solo durante turbo/rampa + apertura FOV di `+6°` in sprint.
3. **Identità immediata debole nei momenti caotici** (squadre confuse in `03`, regola pazza minuscola in `05`, stelle su sabbia chiara in `04`, bot senza `CPU` in `12`).
   - *Rimedio economico (0 fps):* bordi squadra coerenti, banner centrale da 2 s per ogni cambio regola, dischetto scuro sotto ogni stella (una singola mesh piana riusata) e tag `CPU` in HUD.
4. **Momenti di festa un po' statici** (scheda regole piatta in `02`, premi su sfondo sfocato fermo in `07`, podio senza animazione celebrativa visibile in `12`).
   - *Rimedio economico (<0,5 ms/frame):* 30 coriandoli CSS/Canvas 2D leggeri su podio e premi + ingresso elastico `transform: scale()` in CSS (accelerato in hardware) per titoli e coppe.
5. **Micro-incoerenze di interfaccia tra Mac e telefono** (orientamento che salta, barre verdi vs gialle, bottoni che cambiano testo, tab attiva non accesa in `08`).
   - *Rimedio economico (0 fps):* un'unica griglia di dimensioni minime (`20px` testi chiave su Mac, `16px` su telefono) e una tabella colori fissa condivisa tra Mac e telefono.

---

## 4. Primi 60 secondi di chi arriva senza sapere nulla

1. **0–10 s (Vede `01-corona-lobby.jpg` sul Mac):** inquadra il QR grande (molto chiaro!) e si collega.
   - *Possibile blocco 1:* non sa se deve essere sullo stesso Wi-Fi, ma la riga `"Da qualsiasi rete: Wi-Fi o dati mobili."` è scritta piccola (`~12px`) in fondo al foglio QR.
   - *Rimedio:* ingrandire quella riga a `16px` bold.
2. **10–25 s (Entra sul telefono — `08-corona-tel-capo.jpg`):** vede il proprio kart e 10 piste.
   - *Possibile blocco 2:* tocca una pista ma non vede nessun bordo giallo di conferma; poi se è il giocatore 1 non trova dove cambiare la modalità `Acchiappa Corona` e si guarda attorno cercando aiuto.
   - *Rimedio:* bordo giallo `"Votata"` sulla pista + pillola `Modalità` sopra le piste.
3. **25–35 s (Parte la gara — `02-corona-regole.jpg`):** sul Mac compare la scheda `Acchiappa Corona` sopra i 4 kart.
   - *Possibile blocco 3:* nessun conto alla rovescia sulla scheda — il nuovo giocatore non sa se deve toccare qualcosa sul telefono per farla sparire.
   - *Rimedio:* barra timer gialla `"Si parte tra 3..."` in fondo alla card.
4. **35–48 s (Guarda il telefono — `09-corona-tel-gara.jpg`):** ha il telefono in mano al via.
   - *Possibile blocco 4:* vede il disegno di un volante a sinistra e **inclina il telefono** (perché gli hanno detto "il telefono diventa il volante"), ma il kart va dritto contro il muro perché in realtà serve trascinare il dito (`Trascina qui per sterzare` è piccolo in basso).
   - *Rimedio:* 2 frecce grandi `◀ ▶` sul volante con scritta chiara `"Scorri col pollice ◀ ▶"` (oppure avviso di 2 secondi al primo avvio).
5. **48–60 s (Prima curva e primo oggetto — `09-corona-tel-gara.jpg`):** tenta di fare la curva e prende la prima scatola.
   - *Possibile blocco 5:* con il pollice destro cerca `Gas` ma sfiora `Derapa e freno` (troppo vicino) e inchioda; poi compare la macchia rosa in alto a destra senza scritta e non capisce che è un tasto da premere.
   - *Rimedio:* distanziare `Derapa` da `Gas` (`≥ 20px`) e scrivere `USA` sotto l'icona oggetto, che lampeggia quando è pronta.

---

## 5. Coerenza tra Mac e telefono

- **Nomi diversi per lo stesso pulsante/modalità:** sul Mac in `01` c'è `Inizia la gara`, in `06` diventa `Rivincita`, in `12` diventa `Gara singola`; in `12` la modalità base si chiama `Tutti contro tutti`, mentre altrove si parla di `Gara`.
- **Sottotitolo incoerente nei cartellini lobby (`01`):** il giocatore 1 mostra `dà il via` al posto del nome animale (`Zoe`), mentre 2, 3 e 4 mostrano `Bruno`, `Gigi`, `Ugo`.
- **Bot senza distinzione sul podio (`12`):** `Ugo` e `Gigi` (CPU) sono identici a `Anna` e `Luca` (umani), senza tag `CPU`.
- **Doppio nome nei premi (`07`):** il nome del giocatore viene stampato in grassetto davanti a una frase che contiene già il nome (`Mariachiara8 Mariachiara8 ha dato...`).
- **Colori con significati diversi:** nella schermata `11` (Album) la barra progresso patente è **verde** mentre le barre delle figurine sono **gialle**; in `03` (Coppie) i bordi dello split-screen usano i 4 colori individuali mentre la barra punteggio usa solo giallo e blu.
- **Tab attiva sul telefono:** in `10` (`Garage`) e `11` (`Album`) la voce attiva in basso è gialla `#ffd21f`, mentre in `08` (`Gara`) resta bianca come le altre.
- **Orientamento incoerente:** lobby (`08`) e gara (`09`) in orizzontale, Garage (`10`) e Album (`11`) in verticale.
- **Icona ambigua:** in `09` l'altoparlante `(🔊)` in alto a destra non fa capire se è il clacson o il muto audio.

---

## 6. Telefono in condizioni reali di salotto

- **Una mano sola:** in `09` (gara orizzontale) è impossibile guidare con una mano (sterzo a sinistra, gas a destra). In `10` e `11` (verticale) la navigazione a una mano funziona, ma i tasti `Pilota / Kart / Cappello / Adesivo` sono a metà schermo e comodi; manca invece il ritorno rapido alla gara vicino al pollice.
- **Pollici grandi:** in `08` le 10 piste su 3 righe sono troppo basse (`~44px`) e vicinissime al bottone giallo `Inizia la gara` (rischio altissimo di far partire la gara mentre si vota una pista!). In `09`, `Derapa e freno` quasi tocca `Gas`, causando frenate involontarie in rettilineo.
- **Luce bassa (salotto serale):** `09` ha sfondo verde/arancione/blu molto saturo a tutto schermo — al buio abbaglia chi guarda verso il Mac! Meglio sfondo scuro `#16181d` con sola cornice colorata del giocatore (`6px`) o tinta attenuata. Al contrario `11` (Album) ha icone bloccate troppo scure che al buio spariscono.
- **Notifiche in arrivo (banner dall'alto):** su iOS/Android una notifica di chat scende esattamente sopra la barra superiore di `09`, coprendo `Sara 1° 6 s · 1:47`, il tasto oggetto (troppo alto!) e l'icona altoparlante. Abbassare il tasto oggetto di `24–30px` lo salva completamente dai banner di notifica.
- **Batteria al 5% (risparmio energetico):** in `08` e `10` c'è un render 3D continuo del kart sul telefono: in risparmio energetico (dove Safari/Chrome tagliano i frame a 30 fps e la GPU rallenta) può scaldare e scaricare il telefono in 15 minuti. Conviene offrire (o attivare automaticamente se il frame rate scende) un'anteprima statica 2D del musetto/kart nella lobby, tenendo il 3D solo nel Garage quando si modifica.

---

## 7. Cinque cose da togliere o nascondere

1. **La pillola `Versione 0.9.2` in alto a destra nella lobby (`01`):** sembra un terzo pulsante cliccabile ma agli amici non serve; va tolta dalla barra alta (o spostata minuscola dentro `Opzioni`).
2. **I distacchi in secondi (`Giulia a 0,5 s`, `Sara a 0,8 s`) nei 4 riquadri (`03`, `05`):** troppo piccoli a 3 metri, aggiungono rumore visivo nell'angolo di `Giro 1/2`.
3. **Il pulsante `Azzera la serata` su `Arrivo!` (`06`) e `Podio` (`12`):** troppo rischioso proprio accanto a `Torna al QR`; meglio nasconderlo dentro `Opzioni` sul telefono del capo o dietro una finestra di conferma.
4. **Il grosso riquadro 3D del kart nella lobby orizzontale del telefono (`08`):** ruba oltre un terzo dello schermo utile schiacciando le 10 piste; basta il musetto compatto in alto (il kart 3D c'è già sul Mac e nel Garage!).
5. **Il pulsante altoparlante `(🔊)` sul telefono in gara (`09`)** se controlla il volume/muto (durante 100 secondi di gara non serve e causa tocchi accidentali); se invece è il clacson, togliere l'icona altoparlante e mettere una trombetta chiara.
