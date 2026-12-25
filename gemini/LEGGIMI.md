> Questo è il primo giro, già unito nella 0.3 e 0.4. Il giro in corso è in [0.5/LEGGIMI.md](0.5/LEGGIMI.md).

# Come lavorare in parallelo con Gemini

1. Apri **sei chat separate** e incolla in ognuna un file intero, da `1-piste.md` a `6-critica-e-serata.md`. Sono indipendenti: puoi farli tutti insieme, in qualsiasi ordine.
2. Ai prompt 5 e 6 allega le immagini di `schermate/`.
3. Salva ogni consegna in `risposte/` con il nome esatto indicato nel prompt.
4. Controlla con `node gemini/controlla.mjs`. Se segnala errori, copia quelle righe nella stessa chat di Gemini.
5. Quando un file è a posto, dillo a Claude: lo unisce lui, uno alla volta.

## Chi tocca cosa
| Chi | Può scrivere | Non tocca |
|---|---|---|
| Gemini | solo `gemini/risposte/` | tutto il resto |
| Claude | tutto il resto | `gemini/risposte/` (legge soltanto) |

Se dai a Gemini accesso alla cartella, vale la stessa regola.
