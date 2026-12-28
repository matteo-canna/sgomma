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
