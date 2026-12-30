# Formula Folle

![Formula Folle](public/copertina.jpg)

Gioco di kart multiplayer: lo schermo è il Mac, il volante è il telefono.

- **Web app:** https://sgomma.matteo-parkfinder.workers.dev
- **App Mac:** [scarica Formula-Folle-mac.dmg](https://github.com/matteo-canna/sgomma/releases/latest/download/Formula-Folle-mac.dmg) (Intel e Apple Silicon). La prima volta va permessa da Impostazioni di Sistema, Privacy e sicurezza, «Apri comunque». All'avvio si aggiorna da sola all'ultima versione pubblicata.

## Come si gioca (da leggere ad alta voce)
Nell’app Mac, prima di collegare i telefoni, scegli **Locale** (predefinita) oppure **Online**. Il Mac ricorda la scelta. In Locale usa la stessa rete del Mac e inquadra il QR generato dal Mac. Se il router isola gli ospiti, passa alla rete principale. I profili locali sono separati da quelli online.

Mappe, piloti e pianeti si scaricano da soli quando c'è rete, circa 50 MB la prima volta. Prima di giocare senza internet aspetta **Pronto anche senza internet ✓**; il tasto **Scarica per giocare senza internet** lo fa subito. Il valore in ms sul telefono misura il viaggio di andata e ritorno dei messaggi. Nelle impostazioni del telefono trovi anche il percorso dei comandi.

Benvenuti a Formula Folle! Inquadra il QR sul Mac con la fotocamera del telefono, funziona sia in Wi-Fi sia con i dati. Scegli nome e animale, poi gira il telefono in orizzontale: a sinistra trascini il pollice per sterzare (o inclini il telefono), e il kart accelera da solo. A destra c'è un tasto grande: in curva tienilo premuto mentre sterzi per derapare e lascialo per la spinta; sul dritto, tenendolo, freni. Quando prendi una scatola gialla, toccalo una volta per usare l'oggetto. Tre giri, schiva pecore e trappole: buon divertimento!

## Modalità e aiuti
Si scelgono dallo schermo d'attesa o dal telefono del primo giocatore.
- **Tutti contro tutti:** tre giri, vince chi arriva primo.
- **Sfida a Coppie:** due squadre, da due a otto kart l'una. Gli oggetti non colpiscono il compagno, tamponarlo da dietro gli dà una spinta, i punti (10, 7, 5, 3) si sommano.
- **Acchiappa Corona:** due minuti, un punto al secondo a chi la tiene. Si ruba toccando o colpendo chi ce l'ha.
- **Caccia alle Stelle:** 90 secondi; chi viene colpito ne perde due, negli ultimi 20 secondi valgono doppio.
- **Gara Pazza:** ogni 15 secondi una regola assurda per tutti.
- **Patata Bollente:** due minuti; chi ha la patata la passa toccando un altro, prima che scoppi.
- **Kart-Calcio:** due squadre allo stadio, da due a otto kart l'una, un pallone gigante, tre minuti. In parità c'è il gol d'oro.
- **Chi comanda:** il Mac e il primo telefono collegato. Solo loro scelgono modalità, mappe e il via; se quel telefono esce, passa al successivo.
- **GP:** chi comanda sceglie un pianeta, dal Mac o dal telefono, e nella pagina finale ognuno si segna pronto. Si corrono tutte le mappe del pianeta, dalla prima all'ultima, tranne quelle tolte da chi comanda; alla fine c'è una coppa. I pianeti stanno in fila e girano: con un tocco sul telefono, o un clic sul Mac, ci si avvicina e si apre l'elenco delle sue mappe, ognuna con il suo video. I pianeti sono tre: Pianeta Terra, con quattro mappe, Formula, con 23 circuiti, e Moto, con 3; le piste sono sempre dritte come quelle vere, mai allo specchio; le quattordici piste classiche si corrono in Singola gara e Gara pazza.
- **Coming soon:** Battaglia, Tornei e Allenamento per ora sono spenti; restano nel codice e si riaccendono da `SOON` in `src/game/pianeti.js`.
- **Singola gara:** passa dalla sala, dove chi comanda sceglie la pista.
- **Niente voti, per ora:** pianeti e piste li sceglie chi comanda, e la Tribuna è spenta (`OPEN` in `src/game/tribuna.js`).
- **Uscire dalla partita:** il pulsante c'è sempre, sul telefono e sullo schermo, in ogni mappa e modalità, e prima chiede conferma. Se esce chi comanda la partita finisce per tutti; se esce un altro, il suo kart passa al computer e lui rientra dalla gara dopo.
- **Tornei:** quello libero di 4 gare o quelli già pronti (23), compresi i Tredici Mondi, con piste e modalità miste. Chi arriva ultimo ha una penitenza.
- **Fino a sedici:** persone, computer o un misto, da 1 a 16 kart. Ogni persona ha il suo riquadro sullo schermo; i kart del computer si scelgono da 0 a 15 prima di ogni gara. A squadre si va da due contro due a otto contro otto.
- **Computer:** facile, normale o tosto. Ogni pilota ha il suo carattere: furbo, grintoso, prudente o pasticcione.
- **Oggetti:** banana, bomba, colla e pacco finto si lasciano dietro al kart; il razzo parte in avanti. Il pacco finto sembra una scatola, ma ha il «?» a testa in giù.
- **Caos:** calmo, normale o scatenato cambia quante scatole ci sono e cosa esce.
- **Entrare:** si inquadra il QR del Mac, oppure si apre il sito dal telefono e da lì si inquadra o si scrive il codice di 6 caratteri. Chi ha già giocato va dritto in partita.
- **Colori:** ognuno sceglie il suo fra quattordici. Due persone non hanno mai lo stesso, tranne nelle modalità a squadre.
- **Sportellate:** toccandosi ci si allarga, senza girarsi e senza perdere velocità. Contro le barriere si rimbalza e basta.
- **Derapata:** si tiene premuto il tasto grande mentre si sterza e si lascia per la spinta. Un tocco veloce sullo stesso tasto usa l'oggetto.
- **Rimonta:** chi gioca ed è molto indietro riceve una piccola spinta, che cresce col distacco e sparisce quando rientra nel gruppo. Vale su ogni pista di ogni pianeta; mai per il primo e mai per il computer.
- **Quattordici piste**, tutte larghe 32 metri, con saliscendi e curve inclinate; sei con una scorciatoia rischiosa: Prato, Deserto, Vulcano, Giungla, Spiaggia e Grande Circo. Foresta ha anche un ponte.
- **Grande albero**, la prima mappa di Pianeta Terra: 3,8 km su più piani, larga da 25 a 48 metri. Si passa sotto archi di radici, dentro un tronco caduto, attraverso una cascata, in una grotta, su per l'albero cavo, su un ramo, in mezzo alla chioma e sopra una fila di funghi giganti. Undici salti (radici, gradini, pedane, un ramo spezzato, funghi che rimbalzano, un ruscello) e una scorciatoia: il sentiero nel bosco. Si corre dal GP, con la sua musica. Pesa 14,8 MB: l'app la scarica dal sito la prima volta, poi si gioca anche senza rete.
- **La gola**, la seconda: 4 km dentro un canyon, su più livelli, dal fiume al viadotto a 40 metri d'altezza. La strada passa sei volte sopra sé stessa e si stringe in sei punti; c'è un ponte sospeso, un tunnel e una galleria dietro la cascata. Il canyon è allagato: laguna sul fondo, canali e laghetti a filo della strada, una quarantina di cascate. Nove salti (la pedana in mezzo al ponte sospeso, le cenge a gradini, il guado, i tronchi del fiume, il viadotto spezzato) e una scorciatoia: il ponticello di tronchi. Per ora non ha una musica sua. Pesa 9,4 MB e si scarica allo stesso modo.
- **In fondo al mare**, la terza: 4,8 km, dal molo del porto giù fino a 110 metri sott'acqua e ritorno. Barriera corallina con le vongole giganti che fanno rimbalzare, foresta di alghe, stiva di un galeone, città sommersa, una fossa coi camini che lanciano in aria e la piovra che mette i tentacoli in strada, la salita attorno a un vortice, il ponte del galeone e gli archi di corallo. Sott'acqua si pesa meno e si salta più lungo. Granchi enormi attraversano la strada, si passa accanto a una balena e la scorciatoia è dentro un sottomarino giallo affondato. Pesa 8,9 MB.
- **Il cuore della Terra**, la quarta: 3,9 km dentro la montagna, fino a 80 metri sotto terra: la strada passa quattordici volte sopra o sotto sé stessa. Miniera d'oro coi binari e i carrelli in corsa, dentro il teschio di un dinosauro e lungo la sua spina dorsale, geyser di lava che lanciano in aria, un anello attorno a un cuore gigante che batte, il geode coi cristalli, un bosco di funghi luminosi, la voragine da risalire a spirale attraverso la cascata, la giungla coi dinosauri vivi e l'interno di una trivella che gira. La scorciatoia passa dalla bocca di un golem di pietra, sopra la lava. Pesa 9,5 MB.
- **Pianeta Terra va più forte:** su queste quattro mappe si corre oltre il 20% più veloci che sulle altre, e ci sono più di 300 cubi oggetto per mappa, a file, punte, onde, anelli e anche sospesi sopra i salti.
- **Pianeta Moto:** Mugello, Phillip Island e Portimão in sella a una moto. In curva si frena e ci si piega, chi esagera cade e risale. Frenata assistita per chi comincia, linea di guida, gomme che devono durare tutta la gara.
- **Limite online:** il ponte gratuito ha un tetto giornaliero, che riparte a mezzanotte UTC. Il gioco avvisa all'80% e al 95%, e se è finito dice fra quanto si torna online. Il conto (`/limite.json`) riguarda solo Formula Folle: altri progetti sullo stesso account Cloudflare non ci sono.
- **Da soli:** si corre contro il proprio record, un kart trasparente che rifà la gara migliore.
- **Replay** dell'arrivo, o dell'ultimo gol, al rallentatore: un tocco lo salta. Se lo si guarda diventa un video, da salvare sul Mac o da mandare agli amici dal telefono.
- **Campionato:** punti, vittorie, coppe, titoli e record delle piste restano da una serata all'altra. Si apre dal Mac; ognuno vede il suo posto nell'Album, dentro al Profilo. Le persone si riconoscono dal nome.
- **Profilo:** il kart, l'album, la patente e le monete, sul telefono di ognuno. Le decorazioni cambiano solo l'aspetto.
- **Monete:** fino a 999 a testa. Si prendono in pista, in file di tre, e salendo sul podio: 30 al primo, 20 al secondo, 10 al terzo, se si è battuto almeno un avversario. Sul pianeta Formula, sulle moto e nel Kart-Calcio in pista non ce ne sono: paga solo il risultato. Serviranno a sbloccare personaggi, kart e accessori. Per ora ognuno ha Zoe, il kart di serie e tutti i colori; il resto si vede in grigio, « non ancora disponibile ». Zoe è una sola per gara: se la guida già un altro, il gioco presta un altro pilota per quella partita.
- **Sfide lampo:** un piccolo obiettivo a testa in ogni gara, vale un punto in più per la serata.
- **Premi e cartolina:** a fine gara, dal Mac o dal telefono del primo giocatore; la cartolina si salva dal telefono.
- **Allenamento:** otto passi per chi non ha mai giocato.
- **Aiuti per i bambini**, ognuno sul proprio telefono: sterzo assistito (il gas è automatico per tutti).

## Comandi
| Comando | Cosa fa |
|---|---|
| `npm start` | Apre l'app Mac dal codice |
| `npm run dev` | Web app in locale, con ponte simulato |
| `npm test` | Prove di ponte, fisica e gara |
| `npm run deploy` | Pubblica a mano, come fa Cloudflare |
| `npm run dist:mac` | Crea il DMG |

## Pubblicare un aggiornamento
1. Si unisce la modifica in `main`. Cloudflare (Workers Builds) lancia `npm test`, poi `npm run pubblica`: mette online insieme il sito e il pacchetto per le app Mac. Il pacchetto deve restare sotto 25 MiB (limite di Cloudflare per file): oltre, si ferma prima di pubblicare.
2. Il numero di versione sale da solo: se il gioco è cambiato, l'ultima cifra di quello online più uno; se sono cambiati solo documenti o prove, non si pubblica nulla. Per un salto più grande si scrive il numero a mano: `npm version 2.3.0 --no-git-tag-version`. Quello in `package.json` può quindi restare indietro: vale quello online.
3. Alla prossima apertura ogni app scarica la versione nuova e riparte. Se è senza rete, o il file è rovinato, parte con quella che ha.

L'app Mac da scaricare la costruisce GitHub: `git tag v2.1.0 && git push origin v2.1.0`.

Serve un DMG nuovo solo se cambiano `electron/`, `server/` o `shared/`: in quel caso aumenta `SHELL` in `electron/aggiorna.js`, crea il DMG e distribuiscilo a mano.

Se cambia l'indirizzo pubblico: `PUBLIC_URL=https://… npm run dist:mac`.
Scelte di progetto: [docs/progetto.md](docs/progetto.md).

### Controller e rete

Apri **Rete · QR** sul Mac per mostrare il codice anche in gara, vedere il ping e la variazione tra misure, oppure consultare la guida hotspot. Un picco può dipendere anche da un dispositivo occupato. In Locale il telefono sceglie da solo la strada più svelta e stabile; online usa sempre quella diretta, quando c'è, per non consumare il limite gratuito. Per i primi 0,7 secondi senza comandi vale l'ultimo ricevuto, poi guida il computer fino al rientro.

Sul telefono scegli **Guarda la gara** per entrare in tribuna. La classifica si aggiorna fino a 2,5 volte al secondo. Da Multiplayer, nella schermata di inserimento del codice, **Rientra** recupera l’ultima stanza del profilo su quell’indirizzo. Se il Mac cambia IP o stanza, inquadra il nuovo codice. Il rientro conserva il kart nella gara ancora in corso usando lo stesso browser con i dati salvati.

Il risparmio energetico riduce effetti e vibrazioni. Schermo sempre acceso, vibrazioni e segnalazione sotto il 15% dipendono dal browser e dal sistema operativo. In particolare, su un indirizzo HTTP locale alcune API richiedono un contesto sicuro e possono mancare.

### Controller sul telefono

Per installarlo una volta, apri [il controller](https://sgomma.matteo-parkfinder.workers.dev/pad) con Internet disponibile. Su iPhone usa Safari → Condividi → Aggiungi alla schermata Home → Apri come app web (se presente) → Aggiungi. Su Android usa il menu di Chrome → Installa app. Aspetta che il primo caricamento sia completo e prova a riaprire il controller in modalità aereo prima della serata.

Per giocare senza Internet collega i telefoni al Wi-Fi del Mac, scegli Locale e inquadra il QR della stanza. Il Mac serve direttamente il controller. Puoi usare la fotocamera anche senza installazione. Il collegamento HTTP locale può aprirsi nel browser con dati separati da quelli dell’app web. Precarica le piste sul Mac prima di scollegarti.

Con Internet il controller si apre sempre nell’ultima versione; senza, usa la copia salvata l’ultima volta. Per il gioco locale aggiorna il Mac e riapri la stanza dal QR.
