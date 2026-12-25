# Lista grafica: dalle "dodici parole" al gioco

Scritta il 25 dicembre 2026 da un video di ali.builds.things (https://www.instagram.com/reels/DhVKMwOzeMP/): la stessa corsa nel deserto, prima piatta e poi con dodici tecniche aggiunte una alla volta. Il video è stato visto senza audio, dai titoli e dalle immagini.
Sgomma resta un cartone: dal video si prende la luce, non la ruggine. Vincoli: 60 fps in quattro, tutto gratis, 141 KB liberi nel pacchetto, quindi solo effetti calcolati e nessuna immagine nuova.

## Prima di cominciare
- [ ] Rimisurare i 60 fps a Mac freddo: è il punto di partenza per capire quanto costa ogni effetto.
- [ ] Foto fisse di Deserto, Spiaggia e Notte da usare come "prima".

## 1. Più resa, poco costo
- [ ] **Luce di bordo** (Fresnel Rim Light): un filo di luce del sole sul contorno di piloti e kart, così si staccano dallo sfondo. Oggi manca.
- [ ] **Luce che attraversa** (Subsurface Scattering): bandiere, tendoni, foglie e petali si accendono in controluce. Oggi manca.
- [ ] **Fiamme del turbo più vere** (Emissive Bloom): il bagliore c'è già; le fiamme sono ancora coni. Nucleo quasi bianco, bordo sfumato, luce sull'asfalto.
- [ ] **Aria nel Deserto** (Volumetric Fog): polvere bassa e raggi attorno al sole. Oggi c'è solo una foschia che cresce con la distanza. Versione finta e leggera, non nebbia vera.

## 2. Una pista campione: Deserto al tramonto
- [ ] Sole basso davanti al rettilineo, ombre lunghe e cielo caldo (Soft Directional Shadows: le ombre ci sono già, cambia l'angolo).
- [ ] Sabbia con increspature e rocce con crepe più profonde (Procedural Noise e Normal Mapping: ci sono già, vanno rinforzati).
- [ ] Confronto prima e dopo, poi Matteo decide se portarlo sulle altre piste.

## 3. Acqua
- [ ] **Riflessi di luce sul fondo** (Water Caustics) nell'acqua bassa di Spiaggia, Giungla e Ciliegi.
- [ ] **Riflesso della gara** (Planar Reflection): ridisegna la scena una seconda volta, in quattro riquadri costa troppo. Solo con uno o due giocatori, oppure finto.

## 4. Rifiniture
- [ ] **Cromo e gomma più diversi** (Roughness Map): c'è già; più contrasto su paraurti, scarichi e pneumatici.
- [ ] **Buio negli angoli** (Ambient Occlusion): nei modelli c'è già, calcolato in Blender. Resta da scurire a terra il contatto fra ruote e strada e la base degli arredi.
- [ ] **Colori finali** (ACES Filmic Tone Mapping): il gioco usa una curva neutra che tiene vivi i colori. Provare ACES solo sul tramonto; sulle altre piste rischia di spegnerli.

## Per ogni voce
- [ ] Una alla volta, con foto prima e dopo e costo in millisecondi.
- [ ] Se non sta nei 60 fps in quattro si spegne da sola a Mac caldo, o non entra.
