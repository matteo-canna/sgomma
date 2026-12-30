# Formula Pad per iPhone

Controller nativo React Native per il Wi-Fi del Mac. La partita usa WebSocket e, con il Mac 3.13.0 completo, prova anche UDP. Non serve un abbonamento Expo, un server di sviluppo o un servizio di distribuzione. Usa una rete fidata, i messaggi locali non sono cifrati.

## Installare dal Mac

1. Installa Xcode completo, aprilo e aggiungi il tuo Apple Account in Settings → Accounts. Servono Node 22 e CocoaPods. Con Homebrew lo script può installare le dipendenze mancanti.
2. Con Internet disponibile esegui `bash mobile/prepara.command` dalla cartella principale. Si apre il workspace Xcode. Lo schema usa Release, con i file inclusi nell’app.
3. Collega l’iPhone al Mac, autorizza il computer e abilita Modalità sviluppatore in Impostazioni → Privacy e sicurezza se richiesto. Seleziona l’iPhone in Xcode.
4. Sotto Targets → FormulaPad → Signing & Capabilities scegli Automatically manage signing e il Personal Team. Usa un Bundle Identifier personale univoco. Premi ▶︎ e autorizza il profilo nelle impostazioni dell’iPhone se richiesto.
5. Con il team gratuito ripeti il passaggio di installazione ogni sette giorni. Il limite Apple è di tre dispositivi per piattaforma in sette giorni. Gli amici possono usare il proprio account in Xcode. Non condividere password. Gli aggiornamenti nativi richiedono una nuova compilazione con lo stesso identificativo e team.

## Giocare

Seleziona Locale sul Mac. Collega gli iPhone allo stesso Wi-Fi e consenti fotocamera e rete locale. In Formula Pad inserisci il nome, usa Prova per regolare i comandi e inquadra il QR della **stanza**. Ultima stanza riusa l’indirizzo salvato. Se cambiano indirizzo o codice, inquadra il nuovo QR. Usa il Mac per le opzioni avanzate della gara.

## Android

Con Android Studio e JDK 17 installati, dalla directory mobile esegui `npm ci`, poi `npx expo prebuild --platform android` e `npx expo run:android --variant release` con il telefono collegato. Per la distribuzione stabile configura una chiave di firma personale.

## Comandi e profili

In **Comandi** scegli uno dei due profili locali. Puoi invertire i lati, cambiare sensibilità, provare l'inclinazione su iPhone o scegliere **Modifica tasti**. Trascina un comando, poi usa − e +. Se due zone si sovrappongono, separale o scegli Ripristina. Durante la guida il primo contatto determina il centro dello sterzo. Il risparmio riduce la frequenza e disattiva le vibrazioni. I risultati restano sul dispositivo per le ultime 100 gare identificate dal Mac.

Con il nuovo server Mac, **Trova Mac** usa Bonjour su iPhone. Seleziona un indirizzo e digita il codice visibile sul computer. Bonjour non pubblica il codice. Il server invia anche il tracciato, i tempi di rientro e le impostazioni di invio. Con il Mac 3.13.0 usa il QR o l'indirizzo manuale. I dati aggiuntivi richiedono la nuova versione sul Mac. Nessun aggiornamento del codice iOS viene scaricato durante la partita.

Per verificare le interazioni simulate esegui `npm test` in mobile con Node 22.13+ o 24. Per il collaudo reale prova i due pollici contemporaneamente, una chiamata, una stanza scaduta, le autorizzazioni negate e il riavvio del Mac. Il modulo iOS Pit è incluso nel progetto Xcode versionato. Evita di rigenerare ios con prebuild --clean.
