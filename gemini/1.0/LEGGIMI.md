# Gemini, giro 1.0

1. Apri **sei chat separate** e incolla in ognuna un file intero, da `1` a `6`. Sono indipendenti: puoi farli tutti insieme.
2. Al prompt 3 e al prompt 6 allega le immagini di `gemini/1.0/schermate/` (al 3 bastano `01`, `08` e `12`).
3. Salva le consegne in `KKK Kart/gemini/risposte-1.0/`, con i nomi esatti indicati nei prompt. La cartella è già pronta.
4. Controlla con `node gemini/controlla.mjs`. Se segnala errori, copia quelle righe nella stessa chat.
5. Quando un file è a posto dillo a Claude: li unisce uno alla volta, non serve aspettarli tutti.

Se Gemini scrive "CONTINUA", rispondi "vai" e unisci i pezzi nello stesso file.

## In che ordine servono
| Quando | Prompt | Serve per |
|---|---|---|
| Prima | 5 tribuna e modalità, 1 musica, 6 critica | uscita 1.0 |
| Poi | 2 testi e sfide, 3 immagini | uscite 1.0 e 1.1 |
| Alla fine | 4 piste e scorciatoie | uscita 1.2 |

## Chi tocca cosa
| Chi | Può scrivere | Non tocca |
|---|---|---|
| Gemini | solo `KKK Kart/gemini/risposte-1.0/` | tutto il resto |
| Claude | tutto il resto | `risposte-1.0/` (legge soltanto) |

Il prompt 3 comprende le 10 immagini rimaste indietro e sostituisce `gemini/0.5/3-immagini.md`.
