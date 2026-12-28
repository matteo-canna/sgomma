# Formula · Paesaggi di undici circuiti

Ho usato le mappe del progetto per collocare gli elementi e le immagini delle pagine collegate per confrontare forme e colori. Le fotografie risalgono a stagioni diverse. Le dimensioni degli edifici aggiunti sono stime. Tutte le nuove geometrie sono generate nel gioco.

| Pista e riferimento | Aggiunte e confronto visivo | Limiti |
| --- | --- | --- |
| [Shanghai](https://en.wikipedia.org/wiki/Shanghai_International_Circuit) | Due gallerie vetrate, grande copertura e tetti a loto. La vista aerea mostra il rapporto fra il rettilineo e le coperture tonde. Dai box si vede il passaggio sotto le gallerie. | Altezze stimate. I canali dipendono dalla mappa esistente. |
| [Barcellona](https://en.wikipedia.org/wiki/Circuit_de_Barcelona-Catalunya) | Tetto sporgente con travi rosse, vegetazione più fitta e colori secchi. Ho confrontato lo sbalzo e il profilo della tribuna dal rettilineo. | Curvatura semplificata. Zona industriale e profilo montuoso restano quelli dei dati comuni. |
| [Silverstone](https://en.wikipedia.org/wiki/Silverstone_Circuit) | Vetrata dei box, tetto a punte e tende. La foto aerea conferma il paesaggio pianeggiante e i campi. Nel gioco le punte si leggono bene sul rettilineo. | Le foto consultate non permettono di misurare le falde. Tende poco visibili da lontano. Nessuna nuova pista di atterraggio. |
| [Budapest](https://en.wikipedia.org/wiki/Hungaroring) | Pubblico sui pendii, box e tribuna in toni chiari, erba secca. Ho confrontato la disposizione dei prati e dei boschi con la veduta aerea. | La foto non conferma i particolari dell'ultima ristrutturazione. |
| [Zandvoort](https://en.wikipedia.org/wiki/Circuit_Zandvoort) | Dune con ciuffi d'erba e pubblico arancione. Ho confrontato le fasce sabbiose con la foto aerea e verificato la vista in curva. | Profili locali stimati. Mare e palazzi rimangono legati ai dati geografici e si distinguono poco. |
| [Madrid](https://en.wikipedia.org/wiki/IFEMA_Madrid) | Fasce di facciata, lucernari, quattro torri e colori aridi. Ho confrontato i volumi chiari dei padiglioni e le grandi superfici vetrate con la foto della fiera. | Posizione apparente delle torri approssimativa. Geometria e inclinazione della curva invariate. |
| [Sepang](https://en.wikipedia.org/wiki/Sepang_International_Circuit) | Gradinate contrapposte, ali a foglia su sostegni centrali e verde più fitto. Ho confrontato il ritmo dei bordi del tetto con la vista dai box. | Spaziatura e curvatura stimate. Vegetazione basata sulle specie disponibili nel gioco. |
| [Austin](https://en.wikipedia.org/wiki/Circuit_of_the_Americas) | Traliccio, belvedere, tubi rossi, palco e fasce tricolori. La foto della torre mostra la cascata rossa e la piattaforma a sbalzo, visibili anche in avvicinamento. | Gradinate parziali attorno al palco. Fasce decorative locali e pendenza originale. |
| [Messico](https://en.wikipedia.org/wiki/Estadio_GNP_Seguros) | Gradinate ad anello con due varchi, verde del parco e cupola. Ho confrontato la forma dello stadio con la vista aerea e controllato ingresso e uscita in pista. | La cupola è indicativa. I rilievi all'orizzonte dipendono dai dati comuni. |
| [Interlagos](https://en.wikipedia.org/wiki/Brazilian_Grand_Prix) | Box sfalsati, case in mattoni e intonaco, serbatoi sui tetti e colori del lago. La foto aerea mostra l'abitato fitto attorno alla conca. | Densità e altezze stimate. Lago poco visibile dalle camere scelte. |
| [Lusail](https://en.wikipedia.org/wiki/Lusail_Stadium) | Proiettori, tribuna illuminata, stadio dorato e torri lontane. Le foto interne mostrano gli anelli delle tribune. Nel gioco si distinguono i fari e la sagoma dello stadio. | Le immagini interne non confermano il rivestimento esterno. Resta da controllare il contrasto nella gara notturna. |

## Seconda revisione dalla visuale di guida

Ho confrontato quattro viste per circuito con il ramo main al commit bb7afe5. Per ciascuna coppia ho usato la stessa camera e la stessa illuminazione di prova. Il confronto include anche le differenze del motore geografico fra i rami. Le foto di riferimento sono quelle della prima revisione. Le proporzioni restano interpretazioni alla scala del gioco.

| Pista | Risultato osservato e limiti |
| --- | --- |
| Shanghai | Entrambi i ponti si vedono in avvicinamento. Il secondo è stato spostato per lasciare libera la curva vicina. Sono visibili le diagonali sulle vetrate e le nervature sotto la copertura. |
| Barcellona | Il bordo varia lungo il rettilineo e la struttura rossa si vede da sotto. Il tetto originale resta visibile al di sotto del nuovo ordine di tribune. |
| Silverstone | Il profilo spezzato è riconoscibile anche da lontano. Le ali terminano a sbalzo dove la pista torna vicino ai garage. |
| Budapest | I frangisole scandiscono la facciata sopra i box. Le travi della tribuna emergono lungo il rettilineo. |
| Zandvoort | Gradinate arancioni, logge e vegetazione più fitta. Le singole dune rimangono arrotondate e gli edifici sul mare si distinguono poco. |
| Madrid | Ho mantenuto le sagome rilevate e aggiunto vetri, fasce e pensiline. Alcuni prospetti lungo la pista rimangono spogli. |
| Sepang | Il bordo a festoni delle due coperture è visibile dal basso. Ho arretrato gli spettatori per rispettare la distanza dalle barriere. |
| Austin | Si distinguono i tubi rossi in salita e all'ingresso del settore della torre. Scala, palco e settori di gradinate sono più leggibili da vicino. |
| Messico | I ballatoi, i sostegni e i gruppi di proiettori si vedono nei varchi. La forma dello stadio è ancora schematica. |
| Interlagos | Le logge seguono il lato delle autorimesse. Ho lasciato libero il loro ingombro dalle case e aggiunto finestre e balconi ai quartieri. |
| Lusail | Vetri a luce calda e fasce luminose sono visibili sul rettilineo. Lo stadio ha una trama diagonale dorata. La prova non riproduce l'esposizione notturna della gara. |

## Verifiche

- Il server locale Cloudflare si è interrotto con ECONNRESET. Ho quindi usato Vite e Chromium con il generatore 3D del gioco, illuminazione di prova e camera senza kart o interfaccia. Ho esaminato quattro viste per pista, 44 in totale, senza errori durante il rendering né ostacoli evidenti sulla carreggiata. Resta da provare una gara completa.
- Ho controllato i vertici delle geometrie aggiunte sulle 22 varianti normali e specchiate. Il margine orizzontale minimo rilevato oltre la barriera è 2,91 m per le parti basse. La quota minima rilevata sopra la strada è 9,90 m. Il controllo a campione sui vertici non misura tutti i punti interni delle superfici.
- Per gli arredi aggregati ho rilevato fino a 49.284 triangoli e quattro chiamate di disegno per pista. Il conteggio esclude il paesaggio generato dal motore comune.
- npm test ha superato 440 test su 440. npm run build:app ha prodotto il pacchetto da 5,02 MB con avviso sui blocchi JavaScript superiori a 500 kB.

## Dieci circuiti con Silverstone come riferimento

La base del confronto è il commit `70f91d8` sul ramo `formula-codex`. Ho spostato le tecniche di Silverstone in `codex-comuni.js` per riutilizzare asfalto, griglia, cordoli, recinzioni, ombre a terra, nuvole, vetrate, pubblico e interni dei box. Il Wing, la seconda griglia e gli arredi specifici restano nel file di Silverstone. Le altre dieci piste hanno una sola griglia e rispettano il lato effettivo delle autorimesse. Geometria della strada, collisioni e fisica restano invariate.

Ho confrontato i riferimenti fotografici delle pagine indicate sopra con quattro inquadrature di gara per ogni circuito, prima e dopo, a 1024 × 576 con le stesse quattro vetture. Le fotografie servono da riferimento visivo. Tutte le nuove trame del gioco sono disegnate dal codice.

| Circuito | Riscontro in pista e limiti | Triangoli | Disegni |
| --- | --- | ---: | ---: |
| Shanghai | Vetrate delle gallerie, diagonali e dischi a loto in fondo al rettilineo. Il sostegno dei dischi è semplificato. | 18.174 | 10 |
| Barcellona | Travi rosse, coronamento della torre e chiome dei pini. La copertura esterna conserva i moduli della tribuna originale. | 16.300 | 10 |
| Budapest | Lamelle sul rettilineo e terrazze sui pendii. La distribuzione di gazebo e tifosi è indicativa. | 20.552 | 10 |
| Zandvoort | Box sul lato opposto, tifosi arancioni e vegetazione costiera. Le dune aggiunte seguono un profilo procedurale. | 30.332 | 10 |
| Madrid | Portico riallineato alla sagoma del centro congressi e vetrate lungo il viale. Le facciate sono interpretazioni degli edifici della fiera. | 22.656 | 9 |
| Sepang | Bordo curvo, nervature della copertura e palmeti. La membrana è approssimata da una superficie suddivisa. | 22.150 | 11 |
| Austin | Torre lungo la salita, bandiere texane e stelle nelle vie di fuga. I tubi rossi sono segmentati. | 13.584 | 9 |
| Città del Messico | Doppia tribuna nel tratto dello stadio e nervature sulla cupola del [Palacio de los Deportes](https://en.wikipedia.org/wiki/Palacio_de_los_Deportes). I varchi seguono il tracciato del gioco. | 22.560 | 11 |
| Interlagos | Logge in salita e profilo di case e torri oltre la pista. L'abitato oltre i dati cartografici è ricostruito per gruppi. | 36.874 | 13 |
| Lusail | Proiettori, riflessi e superficie dello stadio con l'esposizione notturna del gioco. Gli aloni sono piani semitrasparenti. | 28.982 | 11 |

I conteggi riguardano il gruppo di arredi locale e il piano delle nuvole, quando presente, nella variante normale. Non comprendono il resto del mondo né i passaggi per le ombre. La versione specchiata di ogni pista rientra negli stessi limiti. I valori sono conteggi di geometrie e materiali, non misure dei fotogrammi al secondo.

### Collaudo

- Ho campionato anche l'interno dei triangoli, con passo massimo di 0,8 m sulle superfici statiche, nelle venti varianti. Per le parti basse il margine minimo rilevato oltre il muro è 2,91 m a Sepang. Per le parti sopra la strada la quota minima rilevata è 11,81 m a Zandvoort. Ho corretto gli sbalzi di Barcellona, i bordi delle dune, il portico di Madrid e gli aloni di Lusail prima della verifica finale.
- Le 40 coppie sono state acquisite in Chromium con il motore di gioco. Ho controllato le immagini dalla telecamera di gara e la galleria alle larghezze di 1366, 390 e 320 pixel. Non ho misurato la fluidità su Mac o telefono fisici.
- `npm test` ha superato 440 test su 440. `npm run build:app` ha prodotto un pacchetto da 5,04 MB. Vite segnala ancora blocchi JavaScript superiori a 500 kB.
- Per Silverstone ho ripetuto quattro inquadrature a 1280 × 720 con i sorgenti di partenza e quelli finali. Tre immagini coincidono pixel per pixel. Davanti ai vecchi box la differenza riguarda 36 pixel su 921.600 in un solo blocco JPEG di 8 × 8, senza cambiamenti visibili all'inquadratura.
