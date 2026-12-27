# Steam · Lettura dei salvataggi / Reading local saves

## Italiano

Il [lettore](../../src/steam-reader.cjs) consulta solo i salvataggi locali di **Persona 4 Golden per Windows su Steam** (app 1113000). Mostra il momento in cui hai salvato. Per vedere i progressi successivi, salva di nuovo nel gioco e attendi che Steam finisca di scrivere i file. Il lettore non modifica i salvataggi, non legge la memoria del gioco e non invia i file in rete.

Sono supportate le coppie moderne `.bin` e `.binslot` con metadati in italiano o inglese. Il lettore verifica dimensioni, due marcatori di formato, data, fase della giornata e tempo di gioco. Scarta coppie mancanti, incoerenti, di formato sconosciuto o modificate durante la lettura. Non sono stati verificati altri negozi, console o formati.

**Come leggere le quest.** La data di apertura indica quando iniziare a cercare il personaggio. Le date consigliate servono a pianificare le consegne. Solo il registro del gioco indica se la quest è in corso o conclusa. L’assenza di entrambi gli indicatori non dimostra che la quest sia persa. La quantità in inventario esclude gli oggetti già venduti o consegnati. Raccogliere abbastanza materiali non completa la quest.

## English

The [reader](../../src/steam-reader.cjs) checks local **Persona 4 Golden saves for Windows on Steam** (app 1113000). It reflects the moment you saved. To see later progress, save again in the game and let Steam finish writing the files. The reader never modifies saves, reads game memory or uploads files.

Supported saves are modern `.bin` and `.binslot` pairs with Italian or English metadata. Checks cover file sizes, two format markers, date, time of day and play time. Missing, inconsistent or unfamiliar pairs and files that change during a read are skipped. Other storefronts, consoles and formats have not been verified.

**Reading quest status.** Opening dates tell you when to start checking with a quest giver. Suggested hand-in dates help you plan. Only the game’s quest record establishes that a quest is active or complete. Two unset flags do not mean a quest was missed. Inventory counts exclude items already sold or handed in. Gathering enough materials does not complete a quest.

## Campi verificati / Verified fields

Gli offset decimali partono da zero, con interi little-endian. / Decimal offsets are zero-based, with little-endian integers.

| File | Offset | Italiano | English |
|---|---|---|---|
| `.binslot` | 0, 108, 236 | Marcatore, titolo e dettagli dello slot | Format marker, slot title and details |
| `.bin` | 4, 6, 8 | Giorno, fase, tempo in trentesimi di secondo | Day, phase, play time in 1/30-second ticks |
| `.bin` | 136 + ID | Quantità attuale dell’oggetto | Current item quantity |
| `.bin` | 3290 | Livello del protagonista | Protagonist’s level |
| `.bin` | 4608, 4612 | Dimensione e inizio del vettore di flag, bit meno significativo per primo | Flag array size and start, least significant bit first |
| `.bin` | 6484, 6486 | Secondo controllo di giorno e fase. Giorno zero = 1 aprile 2011 | Second day and phase check. Day zero = 1 April 2011 |
| `.bin` | 6512 + 16 × i | 23 record dei legami sociali, ID a +0 e rango a +2 | 23 Social Link records, ID at +0 and rank at +2 |

### Metodo di verifica / Verification method

- **IT** · Le 69 righe di `init/cmpTable.bin → cmpQuestTable.ctd` coincidono nelle risorse Steam IT ed EN. Abbiamo confrontato i titoli con `cmpQuestItem.ctd` e i riferimenti negli script di campo e in `facility/weapon.arc` per Q32, Q38 e Q60. Per ogni riga gli script controllano i flag di accettazione e completamento nelle colonne 2 e 3 con `BIT_CHK`. La colonna 4 identifica la quest nelle chiamate `ACCEPT_QUEST` e `COMPLETE_QUEST`. La colonna 1 è ignorata. Il completamento ha la precedenza, anche quando lo script imposta direttamente il flag.
- **EN** · All 69 rows of `init/cmpTable.bin → cmpQuestTable.ctd` match in the Italian and English Steam resources. We compared titles with `cmpQuestItem.ctd` and checked field scripts, including `facility/weapon.arc` for Q32, Q38 and Q60. Each row’s acceptance and completion flags in columns 2 and 3 appear in `BIT_CHK` checks. Column 4 identifies the quest in `ACCEPT_QUEST` and `COMPLETE_QUEST`. Column 1 is ignored. Completion takes priority even when a script sets its flag directly.
- **IT / EN** · Flag 18–23 per Kanji, Rise, Void Quest, Naoto, Nanako e il dungeon di dicembre, in quest’ordine. / Flags 18–23 cover Kanji, Rise, Void Quest, Naoto, Nanako and the December dungeon, in that order. Riscontri negli script / Script checks — `fc0.bf`–`fc2.bf` (`foodCourt_main`), `f020.bf` (`hello_dungeon`), `f024.bf`–`f029.bf`.

### Riferimenti pubblici / Public references

- P4G Save Tool · [Inventario, livello, calendario e legami / Inventory, level, calendar and links](https://github.com/fendevel/P4G-Save-Tool/blob/71559f6192a771a2bdd05d568417da2118d0ac1a/P4G%20Save%20Tool/P4G%20Save%20Tool/MainWindow.xaml.cs#L1535-L1605) · [ID dei legami / Link IDs](https://github.com/fendevel/P4G-Save-Tool/blob/71559f6192a771a2bdd05d568417da2118d0ac1a/P4G%20Save%20Tool/P4G%20Save%20Tool/MainWindow.xaml.cs#L519-L553).
- Atlus Script Tools · [Controllo dei flag / Flag checks](https://github.com/tge-was-taken/Atlus-Script-Tools/blob/05483fe12f9c482ee17f38ded2e115f4c55015b3/Source/AtlusScriptLibrary/Libraries/Persona4Golden/Modules/Common/Functions.json) · [Funzioni delle quest / Quest commands](https://github.com/tge-was-taken/Atlus-Script-Tools/blob/05483fe12f9c482ee17f38ded2e115f4c55015b3/Source/AtlusScriptLibrary/Libraries/Persona4Golden/Modules/Event/Functions.json).
- Companion · [Date consigliate / Planning dates](deadlines.md) · [Quantità, vendite e scambi / Quantities, sales and trades](haul.md).
