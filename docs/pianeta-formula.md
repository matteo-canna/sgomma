# Pianeta Formula

## Preparare la gara

Scegli GP e poi Formula. In **Piste e coppe** puoi scorrere i circuiti, salvare i preferiti con la stella e impostare l'ordine delle gare. Il primo telefono collegato e il Mac possono scegliere una coppa. Gli altri piloti possono consultare le schede.

Ogni circuito ha una sequenza di quattro immagini di gioco che dura cinque secondi. La velocità di punta viene da un giro del computer. I punti gialli sulla pianta suggeriscono dove attaccare prima di una frenata. Il record è il miglior giro salvato dal Mac su quel tracciato nella versione normale.

| Coppa | Ordine di gara |
| --- | --- |
| Europa | Monza, Spa, Silverstone, Barcellona |
| Notti in pista | Singapore, Las Vegas, Lusail |
| Circuiti cittadini | Monaco, Baku, Miami, Madrid |
| Endurance | Suzuka, Spa, Silverstone |

In Endurance ogni gara dura otto giri e richiede almeno una sosta. Saltarla aggiunge 20 secondi al tempo finale. Questa regola vale anche con le Regole Pro spente.

## Garage e carriera

Sul telefono passa alla tua scuderia, apri **Garage 3D e carriera** e trascina la macchina per ruotarla. Puoi scegliere il numero da 1 a 99, casco, adesivo, livrea e assetto. Più carico aumenta la tenuta in curva e riduce la velocità di punta. Meno carico favorisce i rettilinei. Il pulsante giallo salva le modifiche.

La prima gara conclusa sblocca la livrea Notte. Se firmi con una scuderia, corri tre gare per quella squadra e arriva sul podio almeno una volta per sbloccare la livrea Oro. Le gare corse con un'altra scuderia non consumano il contratto. Al termine puoi firmarne un altro.

Preferiti del telefono, progressi e personalizzazione vengono salvati nel profilo privato. Se il collegamento salta, il telefono riprova al ritorno della rete o al prossimo accesso. I preferiti sul Mac sono locali. I risultati della carriera sono inviati dal telefono e servono alla progressione personale.

## In pista

Le Regole Pro sono facoltative e si scelgono prima del GP.

- Alla partenza premi **Boost** quando le luci si spengono. Anticipare penalizza lo scatto. Dopo 1,8 secondi interviene l'avvio assistito.
- La gialla limita la velocità nei 180 metri prima e nei 45 dopo un incidente. La doppia gialla impone un limite più basso. Due auto coinvolte in due secondi attivano la Virtual Safety Car per dieci secondi. Il sorpasso vietato costa 5 secondi. La Safety Car fisica conserva le sue regole e ha la precedenza.
- Tre vetture coinvolte in due secondi sospendono la simulazione per cinque secondi. Alla verde la corsa riprende dalle posizioni congelate. È una semplificazione della procedura reale.
- La blu segnala un doppiaggio imminente, la bianca una vettura lenta, la gialla a strisce rosse l'asfalto diventato scivoloso. La diagonale bianca e nera avvisa per tagli ripetuti o sorpassi vietati.
- La nera con disco arancione impone la riparazione dopo due urti forti. Hai poco più di un giro per entrare ai box, poi arriva la nera con squalifica. La sosta ripara le ali. Premi Boost al verde durante il cambio gomme.
- La bandiera a scacchi segnala l’arrivo anche senza Regole Pro. La partenza usa i semafori.

Le intermedie sono disponibili anche nelle gare standard. Rendono meglio sul bagnato. Alla sosta il gioco monta le intermedie se la pista è bagnata e sceglie una gomma da asciutto in base ai giri rimasti negli altri casi.

In Impostazioni puoi attivare la **Radio** se il browser supporta la sintesi vocale. Sul volante restano le indicazioni visive per meteo, sosta e auto affiancate. La vibrazione dipende dal dispositivo. Dalla tribuna tocca un pilota per seguire giro, velocità e gomme.

## Regia e verifiche

Prima del via puoi saltare la presentazione dal Mac o dal primo telefono. La simulazione resta ferma durante la presentazione. La preferenza di sistema per il movimento ridotto disattiva la sigla. Il replay può includere un sorpasso confermato prima dell'arrivo. La registrazione del filmato richiede un browser con MediaRecorder.

Dopo una modifica a tracciati o fisica, esegui `node scripts/settori-formula.js` dalla radice per aggiornare i dati delle schede. Le anteprime in `src/panorami` sono immagini WebP da 960 × 540 con quattro viste in ordine di lettura. I test mirati si eseguono con `node --test test/formula-gp.test.js test/accesso.test.js test/replay.test.js test/weekend.test.js`.
