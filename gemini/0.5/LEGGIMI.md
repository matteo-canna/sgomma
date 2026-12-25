# Gemini, giro 0.5

1. Apri **cinque chat separate** e incolla in ognuna un file intero, da `1` a `5`. Sono indipendenti: puoi farli tutti insieme.
2. Al prompt 3 allega due o tre immagini di `schermate/`, più `pista-prato.png` e `copertina.png` da `KKK Kart/gemini/risposte`. Al prompt 5 allega tutte le `schermate/`.
3. Salva le consegne in `KKK Kart/gemini/risposte-0.5/`, con i nomi esatti indicati nei prompt. La cartella è già pronta.
4. Controlla con `node gemini/controlla.mjs`. Se segnala errori, copia quelle righe nella stessa chat.
5. Quando un file è a posto dillo a Claude: li unisce lui, uno alla volta. Non serve aspettarli tutti.

Se hai poco tempo, i più utili sono 1 (tre piste usano musica in prestito) e 2.

| Chi | Può scrivere | Non tocca |
|---|---|---|
| Gemini | solo `KKK Kart/gemini/risposte-0.5/` | tutto il resto |
| Claude | tutto il resto | `risposte-0.5/` (legge soltanto) |

Il prompt 3 sostituisce il vecchio `7-immagini-mancanti.md`.
