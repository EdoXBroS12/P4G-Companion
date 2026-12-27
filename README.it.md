# P4G Companion

[English](README.md) · [Download](https://github.com/EdoXBroS12/P4G-Companion/releases) · [Segnala un problema](https://github.com/EdoXBroS12/P4G-Companion/issues)

Un’app Windows offline per **Persona 4 Golden** in italiano e inglese. Collega un salvataggio locale di Steam per vedere quali quest seguire prima della prossima scadenza, oppure usa il diario manuale. Pianifica i finali, prepara le fusioni di Margaret e tieni gli obiettivi in vista con un piccolo overlay.

**Spoiler integrali della storia.** È un progetto indipendente realizzato da fan, senza affiliazione o approvazione di ATLUS o SEGA. Versione **2.0.0**.

[Scarica per Windows](https://github.com/EdoXBroS12/P4G-Companion/releases/download/v2.0.0/P4G_Companion_2.0.0_Windows.zip) · [Guida in italiano (PDF)](https://github.com/EdoXBroS12/P4G-Companion/releases/download/v2.0.0/P4G-guide-IT-2.0.0.pdf)

## Novità della 2.0 · Salvataggi Steam

![Slot Steam con la data del salvataggio, le quest in corso e le prossime priorità](docs/screenshots/steam-it.png)

1. **Salva nel gioco.** Apri **Steam** nell’app e controlla il numero dello slot, la data e il tempo di gioco. Se il salvataggio più recente appartiene a un altro percorso, usa **Cambia slot**.
2. Scegli **Segui slot** accanto al numero giusto. Ogni slot ha un ramo del diario dedicato. L’app legge giorno e fase della giornata, NG+, livello, tempo di gioco, ranghi di Adachi, Marie, Margaret e Volpe, stato delle 69 quest e alcuni eventi della storia.
3. Consulta **Cosa fare adesso** per vedere quest in corso, prerequisiti, prossime richieste e date di consegna consigliate. Superare una data consigliata non significa che la quest sia persa. Per i materiali supportati trovi anche la quantità nello zaino al momento del salvataggio.
4. Scegli **Aggiungi alla sessione** per inserire le quest in corso nel piano, poi **Apri overlay**. Quando fai progressi, salva di nuovo nello stesso slot. Il ramo attivo controlla le novità ogni otto secondi. Con **Aggiorna** puoi controllare subito.

**Sincronizzazione locale in sola lettura.** L’app supporta i salvataggi Steam a 64 bit su Windows con metadati in italiano o inglese. Non modifica il gioco, non legge la sua memoria e non invia i salvataggi in rete. Se carichi un altro slot o giochi senza salvare, vedrai ancora i dati precedenti. Quando cambi percorso, seleziona il nuovo slot nell’app. [Campi supportati e limiti](content/sources/steam.md)

## Novità della 1.9

- **Prima di cambiare giorno a mano**, il diario mostra le consegne consigliate, le scadenze e gli eventi importanti che stai superando. [Apri il riepilogo](docs/screenshots/date-review-it.png) per leggere i dettagli di una quest. Puoi tornare indietro oppure confermare la nuova data.
- **[Scadenze → Quest a rischio](docs/screenshots/deadlines-it.png)** riunisce sette richieste. Seleziona un codice per aprire un prerequisito e usa **Torna alle scadenze** per tornare alla catena. Il 25 luglio e il 16 novembre sono obiettivi prudenziali di consegna. Per Q53 controlla anche **Dialettica 5 (Coinvolgente)**. [Fonti e differenze fra le guide](content/sources/deadlines.md)
- **Piani dei dungeon → [Prepara il giro](docs/screenshots/trip-it.png)** permette di selezionare le quest da seguire e inviarle insieme alla sessione in ordine di piano. Per Q47 e Q51 il selettore evita di pianificare insieme due raccolte in conflitto.
- **[Conta i materiali nell’overlay](docs/screenshots/materials-it.png)** con i tasti − e +. I contatori di Q31, Q34, Q40, Q46, Q47, Q63, Q66 e Q67 sono condivisi fra scheda quest, dungeon e sessione nello stesso ramo. Se usi il diario manuale, segna la quest come completata dopo la consegna. [Quantità, vendite e scambi](content/sources/haul.md)
- **Su telefono** trovi la checklist dopo le ricette, in fondo alla [guida italiana](https://github.com/EdoXBroS12/P4G-Companion/releases/download/v2.0.0/P4G-guide-IT-2.0.0.pdf).

## Novità della 1.8

- **Guarda i prossimi giorni.** Da **La tua Inaba** sfoglia la settimana e apri le nuove quest. Solo **Usa questa data** cambia la data del diario durante l’anteprima. Ogni ramo conserva i suoi progressi.
- **Porta le risposte accanto al gioco.** In **Risposte** scegli **Mostra risposte in overlay** per le sequenze disponibili. Il numero giallo indica la posizione della scelta nel menu. Puoi usarlo anche negli 11 quiz delle quest e tornare alla lista della sessione senza perdere le spunte. [Anteprima in inglese](docs/screenshots/overlay-answers-en.png)
- **Pianifica un giro nella TV.** In [Piani dei dungeon](docs/screenshots/floors-it.png) scegli un’area, un piano e lo stato delle quest. Verifica prima se devi accettare la richiesta. Apri la scheda del materiale e torna allo stesso filtro.
- **Cucina per gli amici.** In [Ricette dei bento](docs/screenshots/lunches-it.png) trovi 23 serate, la scelta esatta, il nome del risultato perfetto e chi lo apprezza. Registra i risultati per tenere il conto dei cinque bento perfetti. [Fonti e condizioni](content/sources/calendar-additions.md)
- **Cerca anche nell’altra lingua.** Premi **Ctrl + F**, digita una data come `03/12`, un codice come `Q04`, un oggetto o una frase del gioco e premi Invio. Seleziona un risultato per aprire il punto della guida che ti interessa.

## Novità della 1.7

- **Leggi le risposte nella lingua del gioco.** Scegli **IT** o **EN**. I menu dei finali e le risposte degli incontri con Adachi usano le voci confrontate nelle due edizioni Steam, comprese punteggiatura e virgolette. [Verifica dei testi](content/sources/game-language.md)
- **Riconosci quest e richieste di Margaret.** I titoli delle 69 quest seguono la lingua selezionata. Al rango 10 vedrai *Trombettiere* con *Concentrazione* in italiano e *Trumpeter* con *Mind Charge* in inglese. Anche un obiettivo già aggiunto al diario cambia lingua. Il testo che scrivi o modifichi personalmente conserva le tue parole.
- **Risolvi il quiz nella tua edizione.** La guida mostra le 29 opzioni verificate di 11 quest. Nella Q64 la risposta corretta è *Francia* in italiano e *Uruguay* in inglese.
- **Vedi il gioco attraverso l’overlay.** Sposta **Opacità dello sfondo** nella lista compatta o nelle impostazioni. Il valore iniziale è 68% e puoi regolarlo dal 25% al 100%. Testo e spunte rimangono nitidi.
- **Consulta le schede nella stessa lingua.** La galleria e gli schemi usano la lingua selezionata. Da **Fonti e documenti** puoi creare localmente il PDF della guida completa o quello di Margaret.

## Novità della 1.6

- **Apri la data del bivio.** Nel tab **Risposte** ogni gruppo mostra le scelte di un luogo e giorno. Per Bad Ending 3 trovi aperte le istruzioni del 5 dicembre. [Anteprima della schermata](docs/screenshots/bad3-answers-it.png)
- **Guarda cosa fare oggi.** Imposta il giorno mostrato in Persona 4 Golden, il percorso e i ranghi di Adachi e Marie. La Home apre il finale scelto nel diario e dà precedenza agli eventi vicini. In agenda puoi segnare i salvataggi dei personaggi e i libri già ottenuti, oppure ripristinare il promemoria.
- **Prepara l’overlay.** Premi **Cosa fare** per leggere le istruzioni di un promemoria. Con **+ Nella sessione** lo ritrovi accanto al gioco. Ogni evento ha una voce propria, anche quando due libri sono descritti nello stesso capitolo.
- **Segui una catena di quest.** Nel catalogo puoi digitare un numero come `Q05`. Apri **Quest collegate** per vedere lo stato dei prerequisiti nel tuo ramo, leggere le eventuali riserve delle fonti e tornare alla richiesta di partenza.
- **Porta Margaret nella sessione.** Apri un rango della Velvet Room per aggiungere alla lista la Persona e l’abilità richieste. Il collegamento nell’overlay riapre le ricette di quel rango.


## Contenuti introdotti nella 1.5

- **Completa Inaba**: calendario manuale della partita con 25 promemoria verificati e bilingui.
- Raccolta per dungeon dalle 69 quest, con nemici, oggetti, piani, avvisi e aggiunta alla sessione overlay.
- 13 guide da completista: NG+, Margaret, Reaper, boss di ritorno, libri, Compendium, Skill Card, Risette e preparazione al combattimento.
- Data, percorso, ranghi e progressi sono separati per ramo. I requisiti ignoti restano tali; i termini prudenti restano distinti dalle scadenze assolute.

## Novità della 1.4

Corretto anche il livello di primo piano dell’overlay su Windows.

- Home più semplice: segui una guida oppure prepara la sessione.
- Quest in pagine da 12; la ricerca considera comunque tutte le 69 richieste.
- Checkpoint raggruppati per fase, con istruzioni espandibili.
- Impostazioni separate per aspetto, overlay e backup del diario.
- Finestra nuovo ramo più chiara, con nome a tutta larghezza, pulsanti sempre visibili e navigazione da tastiera.

## Scaricare e avviare

1. Scarica [P4G Companion 2.0.0 per Windows](https://github.com/EdoXBroS12/P4G-Companion/releases/download/v2.0.0/P4G_Companion_2.0.0_Windows.zip).
2. In Windows scegli **Estrai tutto**. Conserva la cartella completa **P4G_Companion_Windows**, con tutti i suoi file e sottocartelle.
3. Apri la cartella estratta e avvia **P4G Companion.exe**. Lascia l’eseguibile nella cartella: avviarlo direttamente dallo ZIP o spostare soltanto l’EXE lascia indietro i file necessari. È l’app desktop; non servono browser, Node.js o Python.
4. Scegli **IT / EN** nell’intestazione. Apri **Steam** per seguire uno slot oppure passa direttamente a **Piano / Overlay**, a un finale, al catalogo quest o alla guida di Margaret.

Se non è ancora disponibile una release, usa le istruzioni di compilazione qui sotto. Gli archivi **Source code** di GitHub contengono il progetto, non un’app già pronta da avviare.

Il programma autoestraente è stato bloccato dai controlli di reputazione Windows sul PC di prova. L’app è stata avviata dalla cartella completa con il runtime originale di Electron; lo ZIP distribuisce quella cartella. Confezionamento e reputazione dei file possono influire sulla decisione di Windows: questo risultato non garantisce l’avvio su ogni PC. SmartScreen o Smart App Control possono ancora segnalare o bloccare file secondo le regole locali. La distribuzione non modifica le impostazioni di sicurezza di Windows.

## Contenuti

- Sette esiti pratici: Bad 1, Bad 2, Bad 3, Complice, Normal/Good, True e Golden. Alcune guide raggruppano diversamente le varianti negative; Golden aggiunge contenuti alla conclusione True.
- Istruzioni, scelte di gioco verificate in italiano e inglese, checkpoint e roadmap generale.
- Tutte le **69 quest**, con obiettivi, prerequisiti, luoghi, ricompense e note che distinguono disponibilità, scadenze e termini prudenti.
- Preparazione, Social Link, libri, pesca e altri contenuti mancabili.
- Nove richieste di Margaret, ricette guidate, Skill Card e calcolatore con livelli attuali delle Persona modificabili.
- Lista della sessione con promemoria personali, quest selezionate e singoli passi dei percorsi, più un overlay essenziale accompagnato da Teddie.
- Rami separati del diario per lista della sessione, quest, checklist, appunti e livelli delle fusioni; storico comune dei finali già visti.
- Schede illustrate, PDF e dossier delle fonti locali.

**Lingua della guida.** La lingua selezionata viene usata nell’app, nella lista della sessione e nelle istruzioni. Le opzioni di gioco verificate riproducono il testo mostrato da Persona 4 Golden. I consigli e le spiegazioni sono scritti dagli autori della guida. Le esportazioni illustrate originali della guida personale sono archiviate in italiano.

La barra laterale distingue **La tua sessione** dai **Canali di Inaba**: finali, quest, salvataggi e Margaret. Preparazione, Social Link, attività e fonti sono raccolti in **Preparazione e altre guide**.

## Preparare la sessione

1. Seleziona il ramo del diario corrispondente al salvataggio del gioco, poi apri **Piano / Overlay**.
2. Scrivi un promemoria, aggiungi una quest dalla sua scheda oppure usa **Aggiungi questo passo alla sessione** mentre leggi un percorso. Nei suggerimenti compaiono anche le quest segnate **In corso** e l’ultima pagina del percorso consultata.
3. Inserisci fino a **30 obiettivi**, ciascuno di massimo **140 caratteri**. Modifica il testo nella lista, cambia l’ordine con le frecce o rimuovi una voce. Puoi aggiungere separatamente più passi dello stesso finale.
4. Quando sei pronto, scegli **Apri lista in overlay**. Spunta gli obiettivi svolti e usa il pulsante guida di una voce collegata per riaprire la quest o il passo del percorso.
5. Torna in **Piano / Overlay** per modificare la lista o rimuovere gli obiettivi completati.

La lista della sessione appartiene al ramo selezionato. Le spunte riguardano solo gli obiettivi della sessione. Conferma i finali nel diario. Per le quest, salva nel gioco per aggiornare il ramo collegato oppure registra tu il risultato nel diario manuale. Promemoria personali e nomi dei rami mantengono il testo originale quando cambi lingua.

![Preparazione della sessione con interfaccia inglese](docs/screenshots/session-en.png)

## Durante il gameplay

Il pulsante **Overlay** trasforma l’app in una piccola finestra con la lista della sessione, il conteggio degli obiettivi completati e i collegamenti alle guide. Puoi spostarla e ridimensionarla dalla normale cornice Windows. Torna all’app completa per modificare la lista o leggere una guida.

È una finestra desktop separata, senza iniezione nel processo del gioco. Usa la modalità finestra o finestra senza bordi: il fullscreen esclusivo può coprire le finestre del desktop.

| Scorciatoia | Azione |
|---|---|
| `Ctrl + Shift + Spazio` | Mostra o nasconde il pannello |
| `Ctrl + Shift + O` | Passa fra lista in overlay e app completa |
| `Ctrl + Shift + T` | Attiva o disattiva il primo piano |
| `Ctrl + Shift + I` | Nell’overlay, alterna clic sulla lista e passaggio dei clic al gioco |

**Modalità passiva:** i clic attraversano l’overlay e raggiungono il gioco. Premi di nuovo **Ctrl + Shift + I** per interagire con la lista. La modalità passiva si attiva soltanto nell’overlay e quando questa scorciatoia di recupero è disponibile; se è occupata da un altro programma, l’app mantiene attivi i clic sulla lista.

Nelle impostazioni puoi regolare testo e opacità. I menu con ricerca funzionano anche da tastiera. I controlli dell’overlay permettono di tornare all’app, cambiare modalità dei clic o nascondere la finestra.

![Lista della sessione in overlay con interfaccia inglese](docs/screenshots/overlay-en.png)

## Diario e rami di salvataggio

La guida illustrata usa una partita di esempio in New Game+ dal **22 maggio**, con ranghi Social Link e slot numerati di riferimento. Prima di seguire un percorso, controlla la tua data e lo slot in **Steam** oppure inserisci data e ranghi nella home per ricevere i promemoria in modalità manuale.

**Rami collegati.** Se l’app rileva progressi precedenti o una partita diversa nello stesso slot, conserva il vecchio ramo. Scegli **Apri in un nuovo ramo** per seguire il nuovo salvataggio. Usa **Metti in pausa** per fare modifiche a mano. Anche cambiare data, ranghi o stato delle quest manualmente sospende la sincronizzazione. Appunti, contatori dei materiali, libri, ricerca di Marie e Hollow Forest restano manuali.

**Rami manuali.** Prima di segnare una quest come completata, controlla il registro nel gioco.

Se tieni traccia di più salvataggi a mano, crea un ramo per ogni percorso. Un ramo creato a mano copia il diario attualmente selezionato, inclusa la lista della sessione; le modifiche successive restano nel rispettivo ramo. Non ricostruisce un checkpoint precedente. Ricaricare un vecchio salvataggio non unisce quest, inventario o progressi delle Persona con quelli di un altro salvataggio. Seleziona il ramo corrispondente e verifica i livelli attuali prima di calcolare fusioni triangolari.

I progressi vengono conservati nella cartella dati dell’utente Windows. Puoi aprirla dalle impostazioni oppure esportare e importare il diario in JSON. La cartella dell’app estratta e il diario sono separati: una copia esportata è utile per passare a un altro PC.

Guide, immagini e calcolatore funzionano offline. I collegamenti alle fonti web aprono il browser e richiedono una connessione.

## Verifica e limiti

I contenuti sono stati confrontati con guide specifiche di Golden, dossier delle fonti e test degli algoritmi. Questo non garantisce che ogni percorso, variante di dialogo o fusione sia stato provato direttamente nel gioco. Consulta le fonti incluse e segnala eventuali discrepanze indicando data, luogo e testo esatto del messaggio.

Le fusioni dipendono dai livelli impostati e dai dati Golden utilizzati. Una combinazione che produce una Persona non dimostra che gli ingredienti possiedano l’abilità richiesta o siano disponibili nel tuo salvataggio. Controlla risultato e abilità ereditata nell’anteprima prima di confermare. Il calcolatore non enumera tutte le catene di eredità, gli incidenti o gli effetti delle previsioni di fusione.

## Compilare dai sorgenti

Usa **Windows x64 e Node.js 24**. Dalla cartella principale del repository, che contiene `package.json`, `main.cjs`, `src/` e `content/`, esegui:

```powershell
npm ci
node node_modules/electron/install.js
npm test
npm run build
```

La compilazione prepara la cartella Windows completa e genera **dist/P4G_Companion_Windows.zip**, con la cartella contenitore **P4G_Companion_Windows/**, oltre a **dist/SHA256SUMS.txt**. Il contenuto dello ZIP viene verificato rispetto ai file preparati. La compilazione predefinita non crea un programma autoestraente. Per lo sviluppo locale:

```powershell
npm start
```

L’installazione delle dipendenze e la prima compilazione richiedono Internet. Il workflow GitHub Actions esegue i test, prepara lo ZIP Windows e carica gli ZIP con i checksum SHA-256. **Non** pubblica una GitHub Release: la pubblicazione è un passaggio separato del manutentore.

Per correzioni, traduzioni e test dell’interfaccia con profili isolati, consulta [CONTRIBUTING.md](CONTRIBUTING.md).

## Licenze e crediti

Il codice dell’app è disponibile con **licenza MIT**; il testo è nel file `LICENSE` del repository. La licenza non concede diritti sui personaggi di Persona, sui dialoghi del gioco, sui marchi o sulle illustrazioni.

Logica e dati di fusione incorporano il lavoro di [aqiu384/megaten-fusion-tool](https://github.com/aqiu384/megaten-fusion-tool), distribuito dal progetto originale con **Unlicense**. [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) riporta attribuzione, revisione utilizzata e distinzione fra codice, illustrazioni fan art e materiali del gioco.
