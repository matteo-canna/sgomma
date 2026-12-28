# Formula Folle: scelte di progetto (24 dicembre 2026)

**Il nome:** fino alla 3.0 il gioco si chiamava Sgomma. Il nome vecchio resta solo dove cambiarlo farebbe danni: l'indirizzo del sito (le app Mac installate si aggiornano da lì, e i profili online stanno in quel Worker), il repository, `appId`, la cartella `Application Support/Sgomma` dell'app Mac e le chiavi `sgomma.*` di telefono e Mac.

**Cosa:** gioco di kart multiplayer per Mac, il telefono fa da telecomando tramite QR.
**Perché:** serate con amici. Partite immediate, caos e rivincite veloci contano più del realismo.

**Richieste:** app Mac installabile (Intel e Apple Silicon) e web app; telefoni collegabili anche da reti diverse; una pista, 4 personaggi; prima il collegamento, poi il gioco.

**Fuori dal prototipo:** sterzo a inclinazione, partite tra due schermi lontani.

## Strade considerate
| Strada | Pro | Contro |
|---|---|---|
| **Ponte su Cloudflare + canale diretto (scelta)** | Funziona da qualsiasi rete, niente da installare sul telefono | Serve un servizio online |
| Solo rete locale | Nessun servizio | Non rispetta la richiesta "reti diverse" |
| Tunnel dal Mac | Nessun account | Indirizzo che cambia, niente web app |

## Come è fatto
- `src/`: gioco (schermo) e `src/pad/`: telecomando. Stesso codice per web app e app Mac.
- `src/game/sim.js`, `track.js`: fisica e gara, senza grafica, testate da sole.
- `shared/room.js`: logica delle stanze. `worker/` la fa girare su Cloudflare, `server/` in locale e dentro l'app Mac.
- `src/direct.js`: canale diretto telefono-Mac (WebRTC); se non si apre, i comandi passano dal ponte.
- `src/pad/plancia.js`: ciò che si vede sul telecomando in gara (volante col muso, raggi, semaforo, scintille). Solo transform e opacity, per non rubare tempo allo sterzo.
- `src/vivo.css` e `src/vivo.js`: colori e animazioni del Mac, sopra `main.css` e `sala.css`. Solo transform, scale e opacity.
- `src/game/bot.js`: livelli e caratteri del computer. `src/pad/voce.js` con `src/contenuti/telefono.json`: suoni del telefono.
- `src/pad/invio.js`: sceglie la strada. Stesso Wi-Fi: solo la via diretta, fino a 120 invii al secondo. Rete lenta o muta: due copie, vince la prima che arriva. I tasti partono subito e per tutte e due.
- `electron/`: finestra dell'app Mac. Se il ponte online non risponde entro 7 secondi passa da sola alla rete locale.
- `src/game/series.js`: punti della serata (10, 7, 5, 3) e voto della pista.

## Versione 0.2: caos da serata
- **Piste:** Prato (pecore), Deserto (rotolacampo), Ghiaccio (aderenza ridotta, palle di neve). Una pista nuova è una voce in `src/game/tracks.js`.
- **Molla:** salto di 1,4 s alto 5 m; scavalca macchie, ostacoli, razzi e scoppi, e manda in testacoda chi sta sotto (con lo scudo si rimbalza di lato). Chi è ultimo riceve più spinta all'atterraggio.
- **Colla:** macchia rosa di raggio 4,5 m che dura 14 s e porta a 25 m/s. Gemini proponeva 2,5 s di effetto: ridotti a 1,6, così costa circa 29 m contro i 46 di un testacoda.
- **Oggetti:** turbo, banana (fino alla 0.9.3 era una macchia d'olio), razzo, scudo, bomba, fulmine, vernice, capogiro, pacco finto (dalla 2.5, al posto della molla), colla, calamita, soffio. Chi è ultimo riceve quelli più forti; le probabilità sono in `CHANCES` dentro `src/game/sim.js`.
- **Serata:** ognuno vota dal telefono; senza voti si passa alla pista successiva. La classifica resta finché non si preme "Azzera la serata" (dalla 0.3, per 12 ore anche chiudendo il gioco).

## Versione 0.3
- **Contenuti separati dal codice:** `src/contenuti/` contiene solo dati; `index.js` è l'unico ingresso, `schermo.js` quello che il telefono non scarica.
- **Turni:** `turnover` in `series.js` decide chi riposa; il cambio avviene alla partenza, così chi esce vede il suo risultato.
- **Torneo:** punti a parte, contano anche i kart del computer.
- **Contenuti di Gemini:** gli originali sono in `gemini/risposte/` (le immagini grandi in `../gemini/risposte/`); in `src/contenuti/` c'è la versione corretta, che è quella che vale.
- **Personaggi:** le velocità stanno tra 0,996 e 1,015. L'equilibrio si misura con `node test/equilibrio.mjs prato 200`.
- **Aggiornamento automatico (app Mac):** `electron/aggiorna.js` confronta la versione con `/aggiornamento/versione.json` sul sito, scarica il pacchetto (meno di 1 MB), ne controlla l'impronta e lo mette in `Application Support/Sgomma/giochi`. Il pacchetto contiene solo le pagine del gioco. Se una versione non parte si torna all'ultima buona. Prova completa: `test/aggiorna.test.js`.
- **Musica:** la sigla d'apertura, `public/sigla.mp3` (`src/game/sigla.js`), suona nella schermata iniziale del Mac e sfuma alla partenza. Una pista può avere la sua, dal via all'arrivo: si aggiunge il file in `public/` e una voce in `SONGS` (`game/audio.js`); per ora ce l'ha solo Grande albero, `public/albero.mp3`. Altrove, all'arrivo e alle premiazioni ci sono solo gli effetti. Per cambiarle basta sostituire il file. Non entrano nel pacchetto di aggiornamento, perché le app installate rifiutano i file audio: quelle le prendono dal sito.
- **Inclinazione:** richiede una pagina sicura, quindi non c'è quando si gioca senza internet sulla sola rete locale.

## Versione 0.8
- **Modalità:** ognuna è un gruppo di agganci in `RULES` (`src/game/modes.js`); `sim.js` li chiama e non sa quale modalità si gioca. La Gara Pazza cambia solo `race.fx`.
- **Corona dimenticata:** se tutti la superano, dopo 2,5 s ricompare 70 m davanti al gruppo.
- **Una sola tabella di misure** (`awards.js`) per premi, sfide lampo (`dares.js`) e figurine (`pad/album.js`).
- **Album:** è dentro al Profilo; sta nel telefono (`localStorage`); ogni gara ha un codice, così conta una volta sola.
- **Allenamento:** gara senza rivali, i passi sono in `school.js`.
- **Varianti:** una pista già corsa nella serata torna allo specchio, poi di notte (`variant` in `tracks.js`).
- **Miniature** di Ciliegi, Giungla, Sapone e Autunno: riprese dal gioco, non disegnate.
- **Equilibrio misurato** su 2614 gare: ogni personaggio vince tra il 21 e il 27%.

## Telecomando e guida (dopo la 0.9.3)
- **Sala sul telefono** (`#wait`, passo `classica` e fine gara): tutto in un pannello di vetro. Prima della gara (`.sala`) si parte da che cosa si gioca, senza kart né saluto; chi non comanda legge in basso chi dà il via.
- **Impostazioni:** una pagina sola (`#prefs`), uguale da dovunque la si apra: niente che riguardi la partita. In gara, dal tasto rotondo in alto, c'è lo stesso blocco del telecomando (`#ctl`), con in più i millesimi del collegamento.
- **Computer, bravura e caos dal telefono:** si scelgono una volta sola, nell'ultima pagina prima del via, e solo da chi comanda. Nel GP ci si arriva dalle piste con «Avanti» (`atStart` in `pad/main.js`): è la sala, con il pianeta del GP dietro.
- **Indietro:** un tasto solo (`#undo`), uguale e nello stesso punto in ogni pagina; `BACK` in `pad/main.js` dice dove porta. Le finestre dell'accesso e la personalizzazione ne hanno una copia con le stesse misure (`.undo`). Manca solo nella prima pagina e mentre si guida. Chi non comanda, e chi è a metà di un GP, con Indietro esce dalla partita (`exit`): non ricarica la pagina, il posto resta suo e rientra con lo stesso codice.
- **Memoria:** ogni telefono ricorda le sue scelte.
- **Lati:** volante a sinistra o a destra; i pulsanti si specchiano e il tasto grande resta verso l'esterno, sotto il pollice.
- **Sensibilità:** "Quanto inclini" (10-60 gradi per lo sterzo pieno, di partenza 30) vale solo inclinando. "Quanto sterza il kart" (60-130%) vale sempre; il gioco accetta sterzo fino a `STEER_MAX`.
- **Un tasto solo (2.8):** il kart accelera sempre da solo (`aid.gas`). Il tasto grande, e tutta la sua metà di schermo tranne il clacson, fa tre cose: un tocco sotto 0,17 secondi (`TAP` in `pad/main.js`) usa l'oggetto quando si alza il dito, tenuto sterzando fa derapare, tenuto sul dritto frena e poi fa retromarcia. Senza oggetto pronto la derapata parte subito, senza aspettare i 0,17 secondi.
- **Derapata a mano** (`aid.hand`, `HAND` in `sim.js`): sopra metà velocità, tenendo il tasto grande mentre si sterza, il kart fa un saltello e derapa da quella parte; il tasto tiene anche il gas. Lasciandolo parte la spinta: 0,6, 1,1 o 1,7 secondi secondo la carica (scintille di tre colori).
- **Derapata automatica:** la usa solo il computer. Parte oltre l'86% della velocità massima, con lo sterzo girato dentro una curva vera (`SLIDE`). Finisce raddrizzando, frenando o a curva finita. Con lo sterzo assistito a mani ferme non parte.
- **Il verso della derapata** è quello con cui è partita e non cambia finché si tiene il tasto (`carve`): il volante corregge soltanto, da «quasi dritto» (tutto dall'altra parte) a «curva stretta». Finisce lasciando il tasto, contro un muro (una botta, o tre strisciate: `HAND.rubs`), colpiti, incollati o quasi fermi (`HAND.least`). Vale anche allo stadio e nelle scorciatoie. Toccando il muro bisogna rilasciare il tasto prima di derapare ancora (`k.spent`); intanto, tenuto, vale come gas. Lo stesso per una pressione che ha già fatto derapare (`k.slid`): non diventa mai un freno.
- **Non incastrarsi:** a chi guida con le mani il muro rimette il muso verso la strada (`FREE`). Se per 2,5 secondi si resta entro 5 metri, si torna al centro della pista.
- **Barriere:** si rimbalza e basta (`rebound`, `WALLS`), derapando o no. Non ci si gira mai: si perde un po' di velocità secondo quanto è dritta la botta.
- **Scia:** fra 3 e 17 m dietro a un kart, quasi in linea, dopo 0,7 s si arriva al 15% di velocità in più (`WAKE`).
- **Traguardi e sfide** contano solo le derapate lunghe (`slide`), altrimenti con quella automatica sarebbero regalati.

## Foresta, saliscendi e fino a otto kart
- **Strada larga:** `half` e `wall` di una pista ne decidono la larghezza; Foresta è larga 32 m, le altre 18. Griglia, scatole, traiettorie del computer e telecamere si adattano a `track.wide`.
- **Saliscendi:** `hills` (quote lungo il giro), `bank` (curve inclinate) e `bridges`. La fisica resta piana: `k.y` è l'altezza sopra la strada, e la quota del terreno la aggiunge solo la scena (`track.over`, `track.lean`). In salita si va un po' più piano, in discesa un po' più forte. Le piste senza `hills` restano identiche (`track.flat`).
- **Terreno:** `ricca/terreno.js` fa colline, gola, fiume e lago; `ricca/bosco.js` il ponte e i tronchi.
- **Quanti computer:** da 0 a 7, scelti dal Mac o dal telefono di chi dà il via, fino a otto kart in tutto (`MAX_KARTS`). Le persone restano quattro al massimo. A squadre si completa sempre a quattro; Corona e Patata vogliono almeno due kart.
- **Costo:** nei quattro riquadri con otto kart Foresta pesa l'8-9% in più di Prato (in media 705 disegni e 2,13 milioni di triangoli, contro 653 e 1,95). Prima di infittire il bosco, rimisurare.

## Piste larghe e dodici kart (2.3)
- **Taglia unica:** `GRAND` in `tracks.js` porta ogni pista a strada di 32 m, 1,3-1,5 km, saliscendi e curve inclinate. `size` allunga il tracciato, `soft` stringe le curve, `waves` aggiunge esse lontano da partenza e scorciatoie. I contenuti consegnati (`piste.json`) restano come sono.
- **Scorciatoie in pendenza:** oltre la barriera la quota va dritta da un capo all'altro (`track.trail`); il terreno ci passa sotto e il sentiero ha le sue sponde.
- **Acqua, ghiaccio, lava:** stanno alla quota più bassa; la riva scende dal terreno (`lake` in `terreno.js`).
- **Rampe:** se una pista cambia forma, scivolano da sole fino al punto dritto più vicino.
- **Dodici riquadri:** da cinque in su niente ombre vere, meno oggetti lontani e scelta degli oggetti un fotogramma su quattro. Dodici riquadri costano circa 1,8 volte i disegni e 1,6 volte i triangoli di quattro (Foresta: 1450 e 3,2 milioni contro 800 e 1,9). La fluidità vera va provata sul Mac.
- **Record:** con le piste cambiate i vecchi tempi si azzerano (`PISTE` in `campionato.js`); punti e titoli restano.
- **Telefoni:** `MAX_PADS` 20 e più messaggi al secondo per lo schermo. Sulla sola rete Wi-Fi, senza internet, il ponte sta nell'app installata, che accetta 8 telefoni per stanza fino alla 2.0.1: il gioco apre due stanze gemelle (`doppia.js`) e chi trova piena la prima passa da solo alla seconda.

## Sedici piloti (2.4)
- **Quattro piloti nuovi:** squalo, unicorno, scimmia e mucca, in `modelli/piloti.py` come gli altri, con texture da 768 (`lato=768`). Per farci stare tutto, i rilievi più pesanti sono stati salvati di nuovo a qualità 85.
- **Colori:** 18 in tutto, provati anche per chi confonde rosso e verde (`test/colori.test.js`).
- **Schermo:** da 13 in su la griglia è 4 per 4. Da cinque riquadri in su non si disegnano i kart dietro la telecamera o oltre 170 metri, e targa e fari solo da vicino. Sedici riquadri costano circa 2,4 volte i disegni di quattro (Foresta: 1900 contro 760).
- **Sala:** file da sei, al massimo tre.
- **Equilibrio:** 1120 gare da quattro kart: ogni pilota vince fra il 22 e il 29%.

## Oggetti che si lasciano dietro (2.5)
- **Banana, bomba, colla e Pacco Finto** cadono nel punto dove si preme il tasto, appena dietro al kart (`drop` in `sim.js`), lungo la strada percorsa anche in derapata.
- **Bomba:** resta ferma. Scoppia quando un avversario arriva a 3 m, oppure da sola dopo 4 secondi (`FUSE`); chi la posa è al sicuro solo per il primo secondo.
- **Pacco Finto:** sembra una scatola, ma ha il punto interrogativo a testa in giù. Chi lo prende fa testacoda e chi l'ha posato riceve una spinta. Fra i computer lo riconoscono solo furbi e prudenti (`wary`).
- **Probabilità:** gli oggetti da lasciare dietro toccano soprattutto a chi è davanti; chi è ultimo riceve più turbo e razzi.

## Profili dei giocatori
- **Che cosa sono:** `{ id, name, char, look }`, con `look` uguale a quello del garage. Un nome vale una volta sola, senza badare a maiuscole, accenti e spazi.
- **Dove stanno:** online in un Durable Object a parte (`Profiles` in `worker/index.js`), uno solo per tutti; nell'app Mac in `Application Support/Sgomma/profili.json`. Regole e API sono le stesse (`shared/profili.js`), ma **i due archivi non si parlano**: chi si è registrato online, senza internet si registra di nuovo sul Mac.
- **PIN:** sul server resta solo l'impronta (PBKDF2 con sale). Un PIN ha poche combinazioni, quindi a difenderlo è il limite ai tentativi: dopo 5 errori si aspetta 1, 5, 15 e poi 60 minuti, e in un'ora al massimo 60 errori dallo stesso indirizzo. Chi conosce un nome può quindi bloccarne l'accesso per un po'; chi è già entrato non se ne accorge.
- **PIN dimenticato:** sul Mac, tasto «PIN dimenticato» in alto a destra (si vede anche senza nessuno in sala). Compaiono solo i giocatori che su quel Mac, o su un altro dello stesso gruppo, hanno già giocato dopo l'accesso: online chiunque può aprire lo schermo del gioco, quindi essere «un Mac» non basta. Esce un codice di 6 cifre che vale 10 minuti e una volta sola; sul telefono si scrive al posto del PIN e se ne sceglie uno nuovo. Il server riconosce il Mac da un segreto (`sgomma.mac`), di cui tiene solo l'impronta, e il telefono dal suo `sgomma.pid`. Chi non ha mai giocato col profilo su nessuno di quei Mac non può azzerarlo.
- **Gruppo di Mac:** un nome e una password (almeno 8 caratteri, stessi limiti ai tentativi del PIN). I Mac collegati vedono gli stessi giocatori. Non c'è una password sola per tutto il gioco: la sceglierebbe il primo che apre il sito. Vale solo online; password dimenticata: da un Mac già collegato si crea un gruppo nuovo.
- **Token:** 32 byte a caso sul telefono (`sgomma.profilo`), sul server solo la sua impronta. Dura 180 giorni, cinque per profilo.
- **Personaggi:** online si controlla che esistano davvero. Il server dell'app Mac controlla solo la forma, perché non conosce quelli arrivati dopo con gli aggiornamenti; il telefono sostituisce ciò che non conosce.
- **Telefono:** `src/pad/accesso.js` crea le sue schermate da solo ed esporta `openRegister`, `openLogin`, `current`, `save` e `logout`.
- **Per provare:** `npm run dev`, oppure `SGOMMA_PROFILI=/percorso/profili.json npm run serve`. Senza quella variabile i profili restano in memoria.

## Ingresso del telefono con i profili
- **Schermate** (`src/pad/ingresso.js`): prima schermata (Accedi, Registrati), home (Profilo, Impostazioni, Cambia giocatore, Single player, Multiplayer). Dalla partita ci si torna con Indietro. `profilo.js` è la personalizzazione. Niente ospiti: chi arriva dal QR senza profilo si registra e accede. Dopo l'accesso si apre sempre la home, anche dal QR: Multiplayer porta a quella partita senza riscrivere il codice. Solo chi stava guidando e ricarica la pagina entro un minuto torna subito in gara.
- **Registrazione, lista e PIN** stanno in `src/pad/accesso.js`: vedi sopra.
- **Demo:** `public/demo.mp4`, 8 secondi senza audio. Non entra nel pacchetto di aggiornamento, perché le app installate rifiutano i video: lì si vede la foto.

## Prima della partita: chi comanda, GP e pianeti (2.7)
- **Passi:** `scelta` (GP, Singola gara, Battaglia e le altre), `pianeti` (voto), `pronti` (pagina finale), `classica` (la sala di prima, col voto della pista). Li tiene il Mac (`stage` in `main.js`) e valgono solo in sala; i telefoni li mostrano (`pad/partita.js`), il Mac li ha nella plancia (`partita.js`).
- **Chi comanda:** `captain()`, il primo collegato fra chi ha un posto, più il Mac. Il controllo è sul Mac: i messaggi degli altri si ignorano.
- **Coming soon:** Battaglia, Tornei e Allenamento per ora sono spenti (`SOON` in `game/pianeti.js`): nella scelta restano in vista con la scritta, altrove non compaiono, e il Mac rifiuta anche le richieste dei telefoni. Il GP non dipende dai tornei spenti.
- **Scelta sul telefono:** cinque targhe uguali, ognuna con il suo disegno a destra, tagliato dal bordo. Si tocca solo il GP, giallo: il suo disegno è il pianeta vero, piccolo, che gira: `stamp` in `pianeta3d.js` lo disegna un fotogramma sì e uno no e lo copia nel foglio della targa (`mini`). Dietro c'è lo stesso pianeta grande, in basso, come nella pagina del codice. Sfida, Battaglia, Tornei e Allenamento sono grigie. Singola gara, Sfida a coppie e Gara pazza si scelgono dal Mac.
- **Finestre di vetro sul telefono:** Registrati, conferma, lista, PIN e personalizzazione stanno in `.vetro` (o `#dress`), sopra alla pagina di prima. Con la personalizzazione aperta il pianeta dietro si ferma.
- **Pianeti:** `contenuti/pianeti.json` e `game/pianeti.js`. Un pianeta ha mappe, piloti e kart; se piloti e kart non sono scritti valgono tutti. Le caratteristiche delle mappe si leggono dalle piste vere, tranne i chilometri e la difficoltà, scritti a mano (i chilometri li controlla `test/pianeti.test.js`). **Piloti e kart di un pianeta per ora si contano soltanto:** Foresta usa quelli di tutti.
- **Piste dei pianeti:** le classiche stanno in `TRACKS`, valgono in ogni modalità e non sono su nessun pianeta (chilometri e difficoltà in `contenuti/classiche.json`); quelle dei pianeti in `PLANET_TRACKS` (`game/tracks.js`) e si corrono solo dal loro GP. `trackById` le trova tutte.
- **Pianeta Formula:** i 23 circuiti corsi nel 2026 (Gedda fu cancellata, il GP del Bahrain si corse a Sepang). I tracciati vengono da `bacinger/f1-circuits` (licenza MIT, testo in `docs/licenze/f1-circuits.txt`): `modelli/circuiti.py` li porta alla scala del gioco allargando solo dove due tratti si toccano o un tornante è troppo stretto, `scripts/formula.mjs` scrive `contenuti/formula.json`, i disegni e la voce in `pianeti.json`. Luce, alberi, palazzi e mare di ogni posto stanno in `game/ricca/formula.js` (`PLACES`), gli arredi in `modelli/formula.py`. Suzuka passa sopra sé stessa: `bridges` con `over`, e in `collide` chi sta sopra non urta chi sta sotto.
- **Pianeta Formula, guida:** le piste con `pure: true` non hanno scatole, strisce turbo, rampe, scorciatoie, ostacoli, regali della tribuna né spinte da derapata. Tutto il resto sta in `src/game/guida.js`. *Boost elettrico:* 5 secondi (`ERS.full`) usabili a pezzi tenendo premuto il tasto (`e` nei comandi del telefono), +27% di velocità; finita la carica bisogna lasciare il tasto. Si ricarica a metro di curva percorso sull'asfalto: in un giro pulito circa 7,5 secondi, uguali su ogni pista. *Tempi:* tre settori che finiscono sempre sul dritto; viola = il migliore di tutti in questa gara, verde = record personale di sempre (`season.giri` nel Campionato, per nome e per pista), giallo = nessuno dei due. Un giro in cui ha guidato il computer non è un record. La carica arriva al telefono sulla via diretta; dal ponte solo ogni mezzo secondo di carica.
- **Vestito da gara del pianeta Formula:** dal via al traguardo `main.js` mette `f1` sul body del Mac e `pure` su riquadri e telefono; tutto lo stile sta in fondo a `mac.css` e `telefono.css` e fuori di lì non cambia niente. Marcia, km/h e luci del cambio vengono da `dash()` in `guida.js` (stessi numeri su Mac e telefono), le cinque luci del via da `lamps()`: sul telefono arrivano come segnali `l1`-`l5`.
- **Il globo Formula** (`pianeta-formula.js`): calcolato tutto nel codice, nessun file da scaricare. Terra rossa a gradini e canyon, cinque posti (`SPOTS`) con un autodromo ciascuno: un tappeto disegnato su una tela (`drawPark`) con i tracciati di `tracciati.json`, e attorno tribune, box, torri faro e alberi. Quando si sceglie una pista che non è su nessun posto, `pick` la costruisce sul prossimo e il pianeta gira a portarla davanti; `level` rimodella il terreno attorno. L'anello-pista e le macchine sono a parte (`extra`) e non girano col globo. È più piccolo degli altri (`FIT`) perché l'anello ci stia.
- **Effetti del pianeta Formula** (`ricca/atmosfera.js`): tutti gli interruttori stanno in `FX`, uno per effetto, e valgono solo se il mondo in scena ha `W.f1`; altrove `on(...)` dice sempre no e i numeri comuni (`CLOUDY`, `WET`, `RAIN`, `SOFT`, `CARS` in `base.js`) restano a zero. In gara il tasto **E** li spegne e li riaccende tutti, per il confronto. Nell'immagine finale (`makeFinish`): tinta di ogni circuito (`TONO` in `formula.js`), velocità ai bordi col boost, sole nell'obiettivo, sfondo sfocato attorno al vincitore. Con uno o due riquadri e qualità alta le ombre arrivano a 88 metri su una mappa da 4096.
- **Pianeta Formula, fine settimana di gara (3.2):** le regole stanno in `src/game/weekend.js`, provate da `test/weekend.test.js`; le schermate del Mac in `src/fine-settimana.js`.
  - *Qualifica:* prima di ogni gara un giro lanciato tutti insieme, senza scontri né scia; `griglia(race)` dà l'ordine di partenza. Si spegne in sala («Qualifica: No»): allora i computer partono davanti come prima. In `main.js` la qualifica è una `makeRace` con `quali: true`, poi la fase `griglia`, poi la gara vera (`field`).
  - *Computer onesti:* sul pianeta Formula niente elastico. Ognuno va al suo passo (`passo` in `bot.js`), mai più di quello di una persona: con una mano finta «principiante» si vince a facile e si arriva in fondo a normale e tosto, con una «normale» si vince a normale e si lotta a tosto.
  - *Via:* si preme Boost quando si spengono le luci. Sotto 0,28 s scatto perfetto, sotto 0,42 buono; chi lo tiene premuto prima parte piano.
  - *Pioggia:* sul bagnato meno tenuta (-30%), si frena più lungo, 4% di velocità in meno; appena smette, la traiettoria (`linea.js`, la stessa dell'asfalto) si asciuga prima. Le pozzanghere (`pozze`) stanno sempre negli stessi posti e lasciano sempre più di sei metri di passaggio; un giro bagnato costa circa il 6%.
  - *Tagli:* con tutte le ruote fuori, all'interno di una curva, per più di mezzo secondo: due avvisi, al terzo +5 s sul tempo finale, poi si ricomincia a contare. Una botta non vale come taglio.
  - *Duelli:* a meno di 17 metri da un rivale il boost si ricarica da solo, 0,2 s ogni secondo.
  - *Distacchi:* misurati nello stesso punto della pista (un cronometro ogni 20 metri), verde se si guadagna, rosso se si perde.
  - *Gomme e box:* morbide 2,8 giri e +3% di velocità, dure 3,5 giri; finite tolgono il 7%. Una sosta costa circa 7,5 s: con 3 giri non serve, con 5 si può scegliere, con 8 conviene (`piano` fa i conti anche per i computer). La corsia sta fra la riga bianca e il muretto, dalla parte dei garage (`box` in `formula.json`: 1 destra, -1 sinistra; allo specchio è sempre a destra): si entra uscendo di strada negli ultimi 190 metri, poi guida il gioco fino all'uscita. `ricca/corsia.js` disegna corsia, pozzanghere e meccanici.
  - *Giri:* 3, 5 o 8, dal Mac o dal telefono di chi comanda; un GP cominciato tiene i suoi.
  - *Fantasma:* il giro più veloce mai fatto su quella pista (`sgomma.giro.<pista>`), riparte a ogni passaggio sul traguardo. Si vede quando corre una persona sola, e in qualifica.
  - *Scuderie:* i punti delle due macchine si sommano in `cup.scuderie`; a fine GP c'è la scuderia campione.
  - *GP a puntate:* dopo ogni gara il GP si salva da solo (`sgomma.gp`, gli ultimi tre, per quattro mesi) e si riprende dalla prima schermata. *Mini mondiale:* cinque piste pescate su tutto il calendario.
- **Meteo** (`meteo.js`): prima di ogni gara del pianeta Formula `pickSky` sceglie un cielo (sereno, nuvole, tramonto, pioggia, temporale, schiarita), diverso dal maltempo della gara prima; `skyAt(nome, p)` dice com'è a che punto della gara. Nel deserto non piove, di notte niente tramonto. Nuvole e tramonto sono solo aspetto; quanto è bagnato invece conta, come spiegato qui sotto. Per provarlo: `?pista=spa&meteo=pioggia` in sviluppo.
- **Ali mobili:** `AlaDavanti` e `AlaDietro` in `modelli/monoposto.py` sono pezzi a parte; perni e angoli stanno in `MONO.flaps` (`src/game/ricca/kart.js`). Si aprono col boost. Il fanalino lampeggia mentre si ricarica. La scia del boost è in `src/game/ricca/elettrica.js`.
- **Dintorni veri dei circuiti:** edifici, acqua, boschi, colline, montagne, tribune e alberi vengono dai dati aperti (© OpenStreetMap, Overture Maps, licenza ODbL; quote: Terrain Tiles). `modelli/luoghi/` (nell'ordine `indice.py`, `prendi.py`, `quote.py`, `luoghi.py`) scrive `contenuti/luoghi/<id>.json` nella scala della pista: un edificio troppo vicino si scosta perché la nostra strada è più larga. `game/ricca/luogo.js` li disegna, `game/ricca/luoghi/<id>.js` aggiunge i luoghi famosi (guida in `LEGGIMI.md`). Undici piste le ha fatte Codex: `docs/note-codex.md`.
- **Uno stile solo per le 23 piste:** ogni file in `ricca/luoghi/` ha una scheda `ambiente` e chiama `gara` e `circuito` di `codex-comuni.js`, che mettono box aperti e numerati, cartelloni col nome del posto, cornici delle tribune, bandiere, alberi e velature. Poi ogni pista aggiunge la sua tribuna e i suoi monumenti. Velature e chiome disegnate non prendono luce dal sole: seguono il meteo con `alMeteo` (`base.js`). La guida per aggiungerne una è in `ricca/luoghi/LEGGIMI.md`; `test/formula.test.js` controlla che nessuna resti fuori dallo stile.
- **Vita a bordo pista** (`ricca/luoghi/bordopista.js`): cartelli col nome delle curve, passerelle, commissari, torri delle telecamere, mezzi, maxischermi con la pianta della pista, prati coi tifosi, dirigibile ed elicottero. La accende la voce `curve` della scheda `ambiente` (`[[punto del giro 0-1, 'NOME'], ...]`, con `ponti` per le passerelle); ogni oggetto cerca da solo un posto libero fuori dalle barriere e, se non lo trova, non c'è. Per trovare i punti: le curve in ordine escono da `track.curv`. La usano tutte e 23 le piste.
- **Asfalto e cordoli:** `game/ricca/asfalto.js`. La traiettoria (`raceLine`) è calcolata davvero: lì l'asfalto è gommato, dove si frena ci sono le strisciate, i cordoli stanno al punto di corda e in uscita. Terreno e scarpate non devono mai coprire la strada, nemmeno fra due tratti vicini a quote diverse (`cap` in `terreno.js`, `shoulder` in `mondo.js`).
- **Monoposto e scuderie:** `modelli/monoposto.py`, solo per i pianeti con `monoposto: true`. La quarta immagine (`-livrea.webp`) dice la zona di ogni punto (1-9) e `painted9` ci mette i colori di `contenuti/scuderie.json`. Una macchina viaggia come un colore (`f1-rossa-1`): `hue`, telefono e replay non sanno niente di speciale. Due macchine per scuderia; si sceglie dal telefono prima della partita. **Niente nomi, loghi o marchi veri:** solo combinazioni di colori e nomi di luoghi.
- **Modelli fuori dal pacchetto:** mappe, piloti, kart, cappelli e pianeti si scaricano dal sito, uno per file, e restano sul Mac (`scarica.js`). Nel progetto stanno dove sono sempre stati (`src/game/ricca/modelli`, `src/pianeti`): `scripts/lontani.mjs` li raccoglie da solo prima di prove, build e pubblicazione e scrive `contenuti/lontani.json`, **da caricare insieme al modello**. I file `public/mondi/*.pezzo` si rigenerano e non vanno su GitHub. Nel pacchetto restano `kart`, `natura` e `folla`: senza rete, la prima volta, si corre su mappe spoglie, con piloti semplici e il telaio di prima. Il Mac scarica tutto in sottofondo dopo l'apertura.
- **Kart di serie (`classico`):** fatto in `modelli/classico.py`. Se non è ancora arrivato, dopo un secondo e mezzo si corre col telaio `kart`.
- **Mondi grandi:** un mondo modellato in Blender non sta nel pacchetto delle app. `node scripts/mondo.mjs <id> <cartella>` ne fa un file solo in `public/mondi/`, col nome legato al contenuto, e lo segna in `contenuti/mondi.json`. `scripts/pacchetto.mjs` lo lascia fuori; `game/ricca/scarica.js` lo prende dal sito (`public/_headers` dà il permesso all'app), ne controlla l'impronta e lo tiene sul Mac. Se manca al via, la tendina mostra quanto manca; senza rete si resta in sala con un avviso. Le prove sono in `test/albero.test.js`.
- **Pianeti sul telefono:** piccoli, girano tutti (`spin`). Ci si arriva dalla scelta con una tappa (`via`): il pianeta in basso sale e riempie lo schermo, poi si torna indietro e si vedono tutti. Toccarne uno lo vota e ci si avvicina: chi comanda lo sceglie subito per tutti (`confirm` con il nome), gli altri lo guardano da vicino e aspettano. In basso ci sono le schede di vetro delle piste, tre alla volta, da scorrere di lato; sotto, la descrizione di quella accesa, e il pianeta si gira verso di lei. Chi comanda toglie e rimette una pista dalla sua scheda. Un pianeta con meno di tre piste (`MAPS`) mostra « In arrivo » al posto di quelle che mancano. Le schede a tutto schermo che si aprono tenendo premuto sono rimaste solo sul Mac.
- **Voto:** vale anche quello del Mac. A pari merito decide chi comanda. Con un pianeta solo si può confermare senza voti.
- **GP:** è un torneo con un programma (`cup.plan.gp`): tutte le mappe del pianeta, nel suo ordine, tranne quelle tolte da chi comanda; sempre «Tutti contro tutti».
- **Via:** chi comanda può partire anche se non tutti sono pronti, così un telefono in tasca non blocca la serata.
- **Profilo e Impostazioni** sono due icone, una coppia sola per tutto il telefono (`#cima` in `pad.html`; `EVERYWHERE` in `pad/main.js` dice in quali pagine): sempre in alto a destra, una sotto l'altra, affiancate col telefono coricato. Mancano prima di sapere chi gioca, davanti alla fotocamera e mentre si guida. Le pagine lasciano loro lo spazio `--testa`.
- **Il Profilo** (`customize` in `profilo.js`) è l'unico posto in cui si cambia il kart, e si apre sempre uguale sopra alla pagina in cui si è: « Il tuo kart » e « Album ». In partita i colori e i piloti già presi sono spenti (`rules`). Se la gara parte mentre è aperto, si chiude e le scelte fatte restano (`leaveDress`). Dal Profilo si cambia anche il nome (`PUT /profili/io` con `name`): il server dentro le app Mac installate prima della 2.7 lo ignora, e senza internet resta il nome vecchio.

## Suoni (2.8.2)
- **Dove si decide:** `src/game/ascolto.js`. `SOUNDS` dice quale suono fa ogni fatto della gara; `makeEar` ascolta ciò che dura o cambia (roulette, miccia, patata, razzo in arrivo, salti, cariche della derapata, gomme, freni, erba, aria). A farli uscire pensa `audio.js`.
- **Dove sono scritti:** `contenuti/suoni.json` (Mac) e `contenuti/telefono.json` (telefono). Sono note, non file audio: pesano pochi KB. L'onda `fruscio` è rumore filtrato che va da `da` ad `a`; c'è solo sul Mac.
- **Cambiare un suono:** si modifica la sua voce nel file. `usa-<oggetto>` è il suono di quando lo si usa.
- **Chi si sente:** le persone sempre; i computer solo entro 45 metri da una persona, e più piano (`FAR`).
- **Pulsanti:** ognuno fa almeno un clic, se toccandolo non parte già un suono suo.
- **Un fatto nuovo** in `sim.js`, `modes.js` o `calcio.js` deve avere una voce in `SOUNDS`: lo controlla `test/suoni.test.js`.

## Orbita: l'aspetto del gioco (3.0)
- **Regole:** bianco su nero spazio, linee da un punto, angoli da 3 punti, molto vuoto. Gli unici colori sono il pianeta, le piste e quello scelto da ogni pilota. Niente contorni spessi, ombre piene o icone colorate. Il carattere è Saira, che si allarga e si stringe (`font-stretch`): i titoli entrano stretti e si allargano.
- **Un foglio per schermo:** `src/mac.css` e `src/pad/telefono.css`; `schede.css` è del Mac. Sul Mac l'unità è il rem, 80 per 45 su uno schermo 16:9.
- **Lo spazio** (`cosmo.js`): un canvas solo dietro a tutto, con un pianeta in primo piano che non sparisce mai. Ogni schermata è una funzione che dice dove sta e da quale finestra si vede; nella pagina di scelta ogni pianeta sta dentro al suo pulsante (`spots`), poi quello confermato viene avanti e gli altri escono dallo schermo; `go` ci va con un movimento, `dive` ci si tuffa. In gara si spegne, e prima della gara è il gioco a disegnarsi solo una volta ogni tanto.
- **I tasti del telefono** (`pulsanti.css`): targa appena trasparente (`--plate`); la bandiera a scacchi è in dieci strisce (`--flag`) e ondeggia mentre si preme (`sventola.js`). I tasti piccoli (anche Indietro, in alto) e quelli grigi non l'hanno.
- **Fotocamera per il QR** (`scan` in `stanza.js`): zoom da 1 a 6 con due dita o con − e +. Prima lo zoom della fotocamera, se c'è; il resto ingrandendo l'immagine, e il QR si cerca solo nella parte che si vede.
- **La home del telefono**: titolo in alto, i due pulsanti a metà schermo, dietro lo stesso sfondo della prima schermata, il pianeta all'orizzonte con le stelle. Anche nella pagina del codice pulsante e caselle stanno a metà schermo, sotto il titolo.
- **I pianeti** (`pianeta3d.js`): chi ha un modello usa quello; agli altri terra, mare e nuvole si calcolano una volta sola in una mappa. `PLACES` ha una voce per ogni pianeta di `pianeti.json` (lo controlla `test/pianeti.test.js`) e dice dove sta ogni pista; `look(id)` la porta davanti.
- **Pianeta modellato** (`pianeta-modello.js`): una cartella `src/pianeti/<id>/` con `pianeta.json` (modelli, posti degli alberi, strada, cascate, lanterne) e quattro immagini webp: `terra` e `rilievo` per tutto il globo, `mappa` e `rilievo-mappa` per la zona della pista. Niente `.glb`: le app già installate accettano negli aggiornamenti solo json e immagini. La cartella deve **pesare meno di 800 KB** (lo controlla `test/pianeti.test.js`). La pista si guarda inclinata (`TILT`), quindi la lineetta di `#pin` in `mac.css` parte dal Grande albero e va rivista se cambia il modello. Sul telefono metà bosco e niente ombre; sul Mac, se i fotogrammi rallentano, si spengono le ombre e poi metà degli alberi. Se il modello non si carica resta il pianeta dipinto.
- **Tracciati** (`contenuti/tracciati.json`): il disegno di ogni pista, ricavato dalle piste vere. Se una pista cambia, `test/pianeti.test.js` dice che il disegno va rifatto.
- **Dal pianeta alla pista:** tuffo, lampo, buio col tracciato e il nome mentre si prepara il mondo. Il telefono si tuffa insieme al Mac (`st.dive`).
- **Caratteri:** uno solo, `Folle` (`src/caratteri/folle.woff2`), per interfaccia e scena: è Bakbak One modificato, con licenza libera OFL (`src/caratteri/LICENZA.txt`). Ha solo maiuscole e un solo spessore; **Lilita One** resta nel logo del titolo.
- **Schermata di caricamento:** una sola per app Mac, sito e telefono. Aspetto e immagini stanno in `public/avvio/`; `electron/avvio.html`, `index.html` e `pad.html` ne hanno solo la struttura. Se si cambia `public/avvio/`, sul sito e nel gioco arriva subito; la prima schermata dell'app Mac cambia col DMG nuovo.
- **Icone:** si rigenerano dal logo della home con `node scripts/icone.cjs`. Quella del Mac (`build/icon.png`) sta nel DMG, quelle del telefono in `public/`. `SHELL` non cresce: le app già installate continuano ad aggiornarsi.
- **Leggibilità:** in gara ogni scritta ha un fondo scuro; dietro ai testi le stelle si smorzano (`stars` in `cosmo.go`); da cinque schermi in su restano nome e giro, in misure compensate da `--px`; il QR piccolo si apre con un clic; nelle finestre lunghe scorre la lista e «Indietro» resta in vista. Il telefono coricato ha le sue misure in fondo a `telefono.css`.
