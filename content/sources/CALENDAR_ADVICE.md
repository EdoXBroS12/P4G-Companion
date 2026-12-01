# Calendario “Oggi” — fonti e criteri

Data di preparazione: **2 dicembre 2026**. Ambito: **Persona 4 Golden**, non Persona 4 originale e non Revival.

Questa raccolta contiene **25 avvisi bilingui** destinati all'assistente “Oggi”. Riutilizza la ricerca e i confronti già documentati nel progetto, in particolare `calendar_verification.md`, `ending_verification.md` e `quest_verification.md`. Non è stata eseguita una nuova partita né una nuova verifica dal vivo di ogni evento il 2 dicembre. Non vengono introdotte nuove ricette, dialoghi o scadenze: le finestre di promemoria sono una scelta editoriale, separata dai fatti di calendario.

## Provenienza locale

- App: `content/data/preparation.json`, `content/data/quests.json`, `content/data/quest_support.json`, `content/data/guide_content.json`.
- Dossier App: `content/sources/calendar_verification.md`, `content/sources/ending_verification.md`, `content/sources/quest_verification.md`.
- Copia dati: `Persona4Golden_Guide/data/calendar_advice.json`.
- Il contenuto preesistente delle guide e i salvataggi personali non sono stati modificati.

## Contratto dei dati

Il file è un array. Ogni voce contiene:

- `id`: identificativo stabile dell'avviso.
- `from`, `to`: finestra inclusiva di VISUALIZZAZIONE, formato `MM-DD`. **Non sono automaticamente la data di sblocco o la scadenza dell'attività.**
- `severity`: `critical` per requisiti di storia/finali; `missable` per opportunità o contenuti perdibili; `tip` per preparazione utile. La severità non rende “assoluta” una data prudente.
- `dateKind`: `hard_deadline` = limite documentato; `event` = evento di quel giorno; `recommended` = obiettivo operativo prudente; `availability` = prima disponibilità documentata. Nei casi misti il testo specifica a quale parte si applica il limite.
- `eventDate`: data pertinente al tipo precedente. Per Poly-land indica la telefonata del 15 luglio; il libro arriva il 17. Per il ciclo di visite a Nanako indica la fine del ciclo, non una visita unica sostitutiva.
- `title_it`, `title_en`, `body_it`, `body_en`: testi integrali. Nomi inglesi del gioco e risposte verificati restano riconoscibili. Le traduzioni italiane sono di servizio.
- `sectionId`: ID esistente in `guide_content.json`. Il suggerimento rinvia ai passaggi completi e alle risposte della guida.
- `sourceIds`, `urls`: bibliografia della voce; gli URL sono pagine specifiche, non risultati di ricerca.

Il confronto date segue la campagna **aprile 2011 → marzo 2012**, non l'ordine lessicografico di un singolo anno. Non usare il 2011 anche per gennaio–marzo. Nessun avviso attuale attraversa il Capodanno nella propria finestra.

### Condizioni

Le condizioni sono dichiarative; i dati non leggono né modificano il gioco. Un valore **ignoto/non compilato non dimostra che un requisito sia soddisfatto** e non deve occultare l'avviso.

- `ranksBelow: {adachi: 6}` oppure `{marie: 10}`: pertinente finché il rango noto è inferiore alla soglia; ignoto = ancora pertinente.
- `routesAny`: ID canonici `bad3`, `complice`, `normal`, `true`, `golden`. Pertinenza per i finali che il giocatore intende ancora ottenere; non dedurre automaticamente che gli altri obiettivi siano abbandonati perché sta leggendo una scheda diversa.
- `questsIncompleteAny`: mostra se almeno una quest elencata non risulta completata. Accettata non significa completata.
- `flagsNotTrue`: mostra se almeno un fatto pertinente non risulta esplicitamente vero. Assente, null e false non equivalgono a completato.
- `optional: true`: indica contenuti facoltativi per gli ending. Non è un requisito da soddisfare e non va usato da solo per nascondere la voce.

I flag `decemberDungeon` e `hollowForest` sono coerenti con il contesto proposto per l'interfaccia; `marieSearch` può essere registrato dall'app ma non è necessario come filtro di questi avvisi, perché la scheda del 2 gennaio illustra entrambi i rami. Flag facoltativi aggiuntivi: `kanjiRescued`, `riseRescued`, `voidQuestCompleted`, `naotoRescued`, `nanakoRescued`, `bookWitchDetectiveObtained`, `bookPolylandObtained`, `bookOchaObtained`, `bookDivineWayObtained`, `threeNanakoVisitsCompleted`, `femaleGekkouUniformsObtained`. Non occorre inventare valori se l'interfaccia non li raccoglie.

Un avviso di maggio non appare a gennaio solo perché il suo flag è ignoto: prima si applica la finestra, poi la pertinenza. Una casella nell'app non prova un completamento nel salvataggio del gioco.

## Decisioni importanti

1. **Adachi:** rango 6 entro il **1 novembre incluso**, non il 5 dicembre. Inizio dal 13 maggio; i ranghi da ottenere 1/2/6 sono diurni, 3/4/5 serali. Incontri e ranghi non sono intercambiabili. R6 richiesto per Complice; gli ending positivi non richiedono il MAX.
2. **Marie:** il **21 dicembre è prudenziale**. Il vincolo reale è MAX prima della vittoria finale di Magatsu; entrando ed esplorando soltanto non si perdono i giorni. La disponibilità del rango 5 riprende dal 24 luglio. La romance non è obbligatoria.
3. **Dicembre:** il dungeon scade il **24**, ma il piano è MAX il 21 e vittoria il **22**. Finire entro il 22 conserva l'invito natalizio del 23; finire il 23/24 lo salta. Non interpretare il limite del dungeon come ultimo appuntamento garantito con Marie. Orichalcum ×1 e Golden Chains ×3 sono riserve per Q62/Q63, non drop da cercare solo dopo l'accettazione di gennaio.
4. **2 gennaio:** serve attivare la ricerca con Margaret per Golden. Si può avere Marie MAX e rifiutare la ricerca per True senza epilogo. Le stringhe sono state confrontate anche con il corpus dei messaggi Golden E15. Il punto di separazione affidabile è C, non un ipotetico rifiuto a Hollow Forest.
5. **13 febbraio:** il backup della sera del 10 e quello all'hub del 13 sono salvataggi di sicurezza. La foresta va completata il 13. Le fonti divergono su un rifiuto all'ingresso: la strategia non dipende da questa variante.
6. **20 marzo:** Normal è indipendente da Marie; True/Golden richiedono l'indagine finale. Per l'invito Margaret, l'ordine critico è Igor/Orb of Sight → rientro Velvet Room → benzinaio, con requisiti della sfida già preparati.
7. **Libri:** il 15 luglio è la telefonata, il 17 è l'uscita. Manteniamo procedure conservative sui ranghi di Kou; non sfruttiamo eccezioni MAX discordanti. Per The Divine Way si adotta il festival con una ragazza, con Rise come opzione senza obbligo di romance.
8. **Q5:** 25 luglio è un margine prudente prima delle ferie. Il contrasto 26 luglio/31 agosto non viene trasformato in una scadenza certa.
9. **Gemelle:** prima del 17 novembre significa entro il 16 per Q30/35/36/43/52. Q53 viene consigliata entro lo stesso giorno ma la sua scadenza individuale non è uniformemente documentata. Prima visita pratica dal 1 novembre dopo l'evento di Halloween.
10. **Pesca:** Guardian del fiume e Sea Guardian sono diversi. Mondo Stone per Q67 usa Guardian; Q15 richiede Sea Guardian. Q61 usa cinque specie in cinque giorni. Queste attività richiedono anticipo, senza inventare un termine individuale del 31 gennaio.
11. **Q69:** è il quiz del preside, disponibile dal 23 gennaio; non è una missione della Volpe e non richiede tutte le altre 68. Il prerequisito Q49 è riportato come precauzione da testimonianze, non come fatto unanimemente accertato.
12. **5 febbraio:** fine del tempo libero ordinario. Non equivale alla presenza di tutti gli NPC quel giorno. Il 31 gennaio resta un obiettivo di pianificazione.
13. **Gekkou:** dal 16 gennaio è una disponibilità. Il blocco è completare Q68 e lasciare il corridoio; non il termine della finestra UI. Occorrono i prerequisiti autunnali e Yu non deve indossare Gekkou durante il ritiro.

## Tracciabilità delle 25 voci

| ID | Finestra avviso | Data / natura | Sezione | Riscontri |
|---|---|---|---|---|
| marie-before-december-boss | 04-18 → 12-24 | 12-21 / recommended | marie | SL4, SL2, DUN1, E05, E06 |
| adachi-rank-six | 05-13 → 11-01 | 11-01 / hard_deadline | adachi | SL1, SL2, SL3 |
| kanji-rescue | 05-25 → 06-04 | 06-04 / hard_deadline | checklist | CAL1, DUN1, BOOK1 |
| book-witch-detective | 05-22 → 05-29 | 05-29 / event | libri | BOOK1, BOOK2, CAL1 |
| rise-rescue | 07-01 → 07-09 | 07-09 / hard_deadline | checklist | CAL1, DUN1 |
| book-polyland | 07-13 → 07-17 | 07-15 / event | libri | BOOK1, BOOK2, BOOK3 |
| quest-five-summer | 07-13 → 07-25 | 07-25 / recommended | quest_05 | GFAQ, STEAM, HXC, WDEMON |
| book-ocha | 08-01 → 08-10 | 08-10 / event | libri | BOOK1, BOOK2, BOOK3 |
| mitsuo-deadline | 08-05 → 08-12 | 08-12 / hard_deadline | checklist | CAL1, DUN1, BOOK1 |
| book-divine-way | 08-15 → 08-21 | 08-21 / event | libri | BOOK1, BOOK2, BOOK4, BOOK5 |
| naoto-rescue | 09-28 → 10-05 | 10-05 / hard_deadline | checklist | CAL1, DUN1, GFAQ |
| twins-before-fog | 10-13 → 11-16 | 11-16 / hard_deadline | quest_chains | GFAQ, RPG, NEO, GFQ, NPC |
| nanako-rescue | 11-10 → 11-20 | 11-20 / hard_deadline | checklist | CAL1, DUN1, GFAQ |
| hospital-visits | 11-22 → 11-24 | 11-24 / event | checklist | OPT1, OPT2, CAL1 |
| december-three-save | 12-01 → 12-03 | 12-03 / event | 03_dicembre | E02, E03, E05 |
| december-five-save | 12-04 → 12-05 | 12-05 / event | 05_dicembre | E02, E03, E05, E09 |
| hunger-alone | 12-07 → 12-07 | 12-07 / event | adachi | SL1, CAL1, E05 |
| magatsu-calendar-skip | 12-08 → 12-24 | 12-24 / hard_deadline | dicembre | DUN1, CAL1, E05, GFAQ, RPG, HXC |
| january-margaret-search | 01-01 → 01-02 | 01-02 / event | 02_gennaio | E03, E06, E09, E15 |
| january-fishing-chain | 01-10 → 01-31 | 01-31 / recommended | fishing_guardians | GFQ, NEO, HXC, FISH, GFJAN, STEAM, STEAMC |
| gekkou-before-kashiwagi-leaves | 01-16 → 02-05 | 01-16 / availability | quest_68 | GFCOST, WGEKKOU |
| quest-sixty-nine | 01-23 → 02-05 | 01-23 / availability | quest_69 | GFK, STEAM, NEO, GF69 |
| last-ordinary-free-time | 02-01 → 02-05 | 02-05 / hard_deadline | quest_regole | E07, GFAQ, GFJAN |
| hollow-forest-one-day | 02-10 → 02-13 | 02-13 / event | golden | E07, DUN2, DUN3, DUN4, DUN5 |
| march-final-investigation | 03-20 → 03-20 | 03-20 / event | true | E02, E03, E08, E09, NG1, NG2, NG3 |

## Bibliografia usata

- **SL4** — [RPG Site — Marie / Aeon](https://www.rpgsite.net/feature/9849-persona-4-golden-marie-aeon-social-link-choices-unlock-guide)
- **SL2** — [GameFAQs / Hurricanehaon — Social Links](https://gamefaqs.gamespot.com/vita/641695-persona-4-golden/faqs/76145/social-links)
- **DUN1** — [GameFAQs / Hurricanehaon — Dungeons](https://gamefaqs.gamespot.com/vita/641695-persona-4-golden/faqs/76145/dungeons)
- **E05** — [GameFAQs — TenSquare3, December](https://gamefaqs.gamespot.com/xbox-series-x/370653-persona-4-golden/faqs/81937/december)
- **E06** — [GameFAQs — TenSquare3, January](https://gamefaqs.gamespot.com/xbox-series-x/370653-persona-4-golden/faqs/81937/january)
- **SL1** — [RPG Site — Adachi Social Link](https://www.rpgsite.net/feature/9830-persona-4-golden-adachi-social-link-choices-unlock-guide)
- **SL3** — [Megami Tensei Wiki — Gameplay:Tohru Adachi](https://megatenwiki.com/wiki/Gameplay:Tohru_Adachi)
- **CAL1** — [GameFAQs / Hurricanehaon — Walkthrough](https://gamefaqs.gamespot.com/vita/641695-persona-4-golden/faqs/76145/walkthrough)
- **BOOK1** — [RPG Site — Books](https://www.rpgsite.net/feature/9851-persona-4-golden-books-how-to-get-every-book-for-the-compulsive-reader-achievement)
- **BOOK2** — [Neoseeker — Achievement Guide](https://www.neoseeker.com/p4golden/Achievement_Guide)
- **BOOK3** — [PSTHC — Guide des trophées Vita](https://www.psthc.fr/unjeu/persona4-the-goldenv/guide-trophees.htm)
- **GFAQ** — [GameFAQs — Hurricanehaon, Activities (Golden)](https://gamefaqs.gamespot.com/vita/641695-persona-4-golden/faqs/76145/activities)
- **STEAM** — [Steam — Uruhara/Volmer, Quests Guide](https://steamcommunity.com/sharedfiles/filedetails/?id=2132194286)
- **HXC** — [hXcHector — Persona 4 Golden Quests](https://www.hxchector.com/persona-4-golden-walkthrough/quests/)
- **WDEMON** — [Megami Tensei Wiki — Acquire a Demon Statue](https://www.megatenwiki.com/wiki/Acquire_a_Demon_Statue)
- **BOOK4** — [Samurai Gamers — August](https://samurai-gamers.com/persona-4-golden/p4g-august-walkthrough/)
- **BOOK5** — [GameFAQs / TenSquare3 — August](https://gamefaqs.gamespot.com/switch/371758-persona-4-golden/faqs/81937/august)
- **RPG** — [RPG Site — Persona 4 Golden Quests](https://www.rpgsite.net/feature/9890-persona-4-golden-quests-guide-complete-quest-walkthroughs-and-rewards)
- **NEO** — [Neoseeker — Golden Quest Guide](https://www.neoseeker.com/p4golden/Quest_Guide)
- **GFQ** — [GameFAQs — Uruhara, Quest Guide](https://gamefaqs.gamespot.com/vita/641695-persona-4-golden/faqs/67176)
- **NPC** — [Steam — NPC Dialogue Calendar, P4G Edition](https://steamcommunity.com/sharedfiles/filedetails/?id=2425834890)
- **OPT1** — [PlayStationTrophies — Big Bro is Worried](https://www.playstationtrophies.org/game/persona-4-golden-eu/trophy/60858-big-bro-is-worried.html)
- **OPT2** — [TrueTrophies — Big Bro is Worried](https://www.truetrophies.com/t52112/big-bro-is-worried-trophy)
- **E02** — [Steam — All Possible Endings Guide](https://steamcommunity.com/sharedfiles/filedetails/?id=2157901068)
- **E03** — [GameFAQs — KADFC, Persona 4 Golden walkthrough](https://gamefaqs.gamespot.com/vita/641695-persona-4-golden/faqs/65282)
- **E09** — [Atwiki — Persona 4 Golden endings](https://w.atwiki.jp/persona4_g/pages/129.html)
- **E15** — [Golden extracted dialogue — Margaret SEL_013](https://mysh.dev/tools/persona/4g/view?file=%5Cdata.cpk%5Cevent_data%5Cscript%5CE441_500A.bf&id=SEL_013)
- **FISH** — [GameFAQs — Bugs, Fishing and Shiroku Pub](https://gamefaqs.gamespot.com/xbox-series-x/370653-persona-4-golden/faqs/81937/bugs-fishing-and-shiroku-pub)
- **GFJAN** — [GameFAQs — 100% guide 81937, January](https://gamefaqs.gamespot.com/xbox-series-x/370653-persona-4-golden/faqs/81937/january)
- **STEAMC** — [Steam — Complete Quest Guide](https://steamcommunity.com/sharedfiles/filedetails/?id=2129879556)
- **GFCOST** — [GameFAQs — Costume Guide, Gekkou Uniforms e scomparsa di Kashiwagi](https://gamefaqs.gamespot.com/vita/641695-persona-4-golden/faqs/65828/costume-sets)
- **WGEKKOU** — [Megami Tensei Wiki — Gekkou Uniform, sezione Golden](https://megatenwiki.com/wiki/Gekkou_Uniform)
- **GFK** — [GameFAQs — KADFC, Golden walkthrough](https://gamefaqs.gamespot.com/vita/641695-persona-4-golden/faqs/65282)
- **GF69** — [GameFAQs — riscontro giocatori sul prerequisito Q49 di Q69](https://gamefaqs.gamespot.com/boards/641695-persona-4-golden/64783685)
- **E07** — [GameFAQs — TenSquare3, February](https://gamefaqs.gamespot.com/xbox-series-x/370653-persona-4-golden/faqs/81937/february)
- **DUN2** — [hXcHector — Hollow Forest](https://www.hxchector.com/persona-4-golden-walkthrough/hollow-forest/)
- **DUN3** — [GameFAQs / TenSquare3 — February](https://gamefaqs.gamespot.com/xbox-series-x/370653-persona-4-golden/faqs/81937/february)
- **DUN4** — [GameWith — Hollow Forest](https://gamewith.jp/persona4/538284)
- **DUN5** — [Neoseeker — Hollow Forest](https://www.neoseeker.com/p4golden/Hollow_Forest)
- **E08** — [GameFAQs — TenSquare3, March](https://gamefaqs.gamespot.com/xbox-series-x/370653-persona-4-golden/faqs/81937/march)
- **NG1** — [Privespa — Margaret, Golden](https://privespa.org/p4g/extra/margaret.html)
- **NG2** — [Omoteura — P4G clear data / NG+](https://omoteura.com/persona4/p4g/chart_clear.html)
- **NG3** — [Neoseeker — Margaret](https://www.neoseeker.com/p4golden/Margaret)

## Controllo dati

- 25 identificativi unici; quattro campi testuali IT/EN presenti per ogni voce.
- Tutte le date in formato MM-DD e valide nella campagna aprile 2011–marzo 2012.
- Finestre ordinate rispetto alla campagna; nessuna scadenza dedotta automaticamente da `to`.
- Tutti i `sectionId` corrispondono alle 100 sezioni della guida corrente.
- ID dei percorsi canonici; ID quest compresi nel catalogo 1–69.
- Fonti risolte in URL HTTPS; copie App/Guide identiche.
- Controllo dei numeri nei testi bilingui per evitare perdita di date, quantità, ranghi e numeri quest.
- Nessuna modifica ai dati del gioco o ai progressi personali. Gli avvisi aiutano a pianificare, ma non certificano la presenza reale degli NPC nel salvataggio.
