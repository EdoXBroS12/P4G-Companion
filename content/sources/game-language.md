# Scelte di gioco verificate · Verified game choices

## Italiano

Le opzioni di dialogo dei finali e le sette risposte per gli incontri con Adachi sono state confrontate nel testo italiano e inglese installato da Steam, build 10836033. Per ogni scelta è stato letto lo stesso messaggio e lo stesso indice nei due archivi linguistici. Le virgolette presenti nei messaggi di discorso, gli accenti e la punteggiatura sono conservati. I comandi del menu, come l’azione sulla lettera, seguono la propria grafia.

Il registro in `src/game-dialogue-data.js` identifica 56 voci distribuite in 18 risorse della partita. Include entrambe le selezioni consecutive del colloquio con Adachi, i due distinti messaggi dell’ospedale che nelle guide inglesi differiscono per la punteggiatura, la risposta per il libro di luglio e l’opzione di amicizia con Marie al rango 9. Le istruzioni, i titoli del Companion e le note sui checkpoint sono scritti per questa guida. Il dossier dei finali documenta separatamente gli effetti delle scelte.

## Quest e terminologia

I titoli delle 69 quest provengono dalle stesse righe di `cmpQuestItem.ctd`. Per nomi di Personae, Arcani, abilità, nemici e oggetti, il confronto di `battle/MSG.TBL` e `init/itemtbl.bin` ha individuato 567 coppie con traduzione univoca usate dalla guida. Luoghi e interlocutori hanno un [registro dedicato](places-verification.md).

Per 11 quest con scelte è stato controllato anche il ramo dello script. Le 29 risposte di Q01, Q07, Q09, Q12, Q42, Q45, Q55, Q64, Q65, Q68 e Q69 sono registrate in `src/quest-answer-data.js` con l’indice a partire da uno. I dati provengono dai file di campo `n006_003.bf`, `comu104.bf`, `n008_002.bf` (NPC_07) e `n006_001.bf`. Alcuni enigmi cambiano secondo la lingua. La seconda opzione di Q64 è *Francia* in italiano e *Uruguay* in inglese. L’ultima risposta di Q55 è *«Pizza.»* in italiano e *“Need.”* in inglese.

## English

Ending menu choices and the seven answers for Adachi’s Social Link were checked against the installed English and Italian text of Steam build 10836033. Each pair uses the same message identifier and option index in the two language archives. Spoken options retain the game’s quotation marks. Action commands use the punctuation of their own menu entries.

The register in `src/game-dialogue-data.js` identifies 56 entries across 18 game resources. It includes both consecutive answers in the Adachi interview, the distinct punctuation of the hospital options, the maths answer for the July book and Marie’s rank 9 friendship choice. Instructions, Companion headings and checkpoint notes are guide text. See the ending research dossier for the documented effects of the decisions.

The 69 quest titles use corresponding rows in `cmpQuestItem.ctd`. The two editions of `battle/MSG.TBL` and `init/itemtbl.bin` supply 567 distinct name pairs used in the Companion. [Field labels](places-verification.md) have a separate register. The 29 choices for the 11 quests listed above were matched by menu and script branch, including puzzles with different answers in each language. The data in `src/quest-answer-data.js` includes the one-based menu position.

| Steam resource | SHA-256 |
|---|---|
| `data_it.cpk` | `d9541ff225559857c0f5b65310e8fc560a400b5ffc3fad1023943f6fb29b52ac` |
| `data_e.cpk` | `620741aca9601ae2d48a391b87b3064c2e778b8f47833a360430cf0e55eeb8c1` |

Fonti · Sources. [Persona 4 Golden on Steam](https://store.steampowered.com/app/1113000/Persona_4_Golden/), [P4G EFIGS character table, Atlus Script Tools](https://github.com/tge-was-taken/Atlus-Script-Tools/blob/master/Source/AtlusScriptLibrary/Charsets/P4G_EFIGS.tsv), [Ending research dossier](ending_verification.md).
