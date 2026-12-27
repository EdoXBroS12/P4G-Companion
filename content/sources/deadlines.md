# Quest da anticipare · Time-sensitive quests

## Italiano

Il diario legge le date di pianificazione di [quests.json](../data/quests.json). La prima data indica quando cominciare a cercare il personaggio. La data consigliata indica quando puntare ad aver già consegnato la richiesta. Il calendario non garantisce la presenza di un personaggio e non determina automaticamente l’esito di una quest.

- **Q05 · 25 luglio.** [Megaten Wiki](https://www.megatenwiki.com/wiki/Acquire_a_Demon_Statue) indica il 26 luglio, mentre [GameFAQs](https://gamefaqs.gamespot.com/vita/641695-persona-4-golden/faqs/76145/activities) indica il 31 agosto. Consegna a scuola prima delle vacanze. Il 25 luglio è un margine scelto dalla guida.
- **Q30, Q35, Q36, Q43, Q52, Q53 · 16 novembre.** [RPG Site](https://www.rpgsite.net/feature/9890-persona-4-golden-quests-guide-complete-quest-walkthroughs-and-rewards) indica il 17 novembre o i giorni precedenti per varie tappe. [Altema](https://ads.altema.jp/persona4g/torikaesi) avverte che dopo il 17 novembre non si consegnano più Q52 e Q53. Per Q53 [AppMedia](https://appmedia.jp/p4g/76450174) e [GameWith](https://gamewith.jp/persona4/538229) riportano il 23 novembre. Avvia la catena in anticipo. Se hai superato il 16, verifica comunque le gemelle nel gioco.
- **Due percorsi.** [Omoteura](https://omoteura.com/persona4/p4g/quest.html) documenta Q30 → Q35 → Q36 → Q52 e Q30 → Q43. Per Q52 [hXcHector](https://www.hxchector.com/persona-4-golden-walkthrough/quests/) conferma Q36, in contrasto con Q28 indicata da RPG Site. Controlla già dal 9 ottobre e riprova il 13 se la richiesta manca. Per Q53 completa sia Q43 sia Q52, come indicano Omoteura, AppMedia e GameWith.
- **Q53 · Dialettica 5 (Coinvolgente).** Al primo ritorno dalla sorella maggiore devi poterle riferire il messaggio. Omoteura e GameWith descrivono il controllo della statistica. Il requisito è visibile nel messaggio `MSG_NPC_03_QUEST08_1` di `field/script/n008_002.bf` nelle due edizioni Steam verificate. Il [riepilogo delle statistiche](https://www.rpgsite.net/feature/9823-persona-4-golden-social-stats-raising-knowledge-courage-expression-diligence-understanding) conferma il rango 5. Il diario non rileva da solo il rango raggiunto.

## English

The journal uses the planning targets from [quests.json](../data/quests.json). The opening date tells you when to start checking. Aim to finish the hand-in by the target. An NPC may be unavailable on a particular date. Passing a target leaves your quest status unchanged.

- **Q05 · 25 July.** Megaten Wiki gives 26 July and GameFAQs gives 31 August. The guide recommends an earlier school hand-in before summer break.
- **Q30, Q35, Q36, Q43, Q52, Q53 · 16 November.** RPG Site and Altema warn about mid-November cutoffs. AppMedia and GameWith list 23 November for Q53. Start both chains early. Check the twins in-game even if you are past 16 November.
- **Two branches.** Follow Q30 → Q35 → Q36 → Q52 and Q30 → Q43. Omoteura and hXcHector agree on Q36 for Q52 despite RPG Site listing Q28. Check on 9 October and try again on 13 October if needed. Omoteura, AppMedia and GameWith list both Q43 and Q52 for Q53.
- **Q53 · Expression 5 (Enthralling).** The check happens when you first bring the younger twin’s message back to her sister. Both Steam language files confirm the requirement in the message identified above. Check your stat in the game. The journal only tracks quest prerequisites.

The linked sources above apply to both editions. See also [quest verification](quest_verification.md) and [Steam language verification](game-language.md).
