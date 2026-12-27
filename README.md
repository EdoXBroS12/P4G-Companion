# P4G Companion

[Italiano](README.it.md) · [Downloads](https://github.com/EdoXBroS12/P4G-Companion/releases) · [Report an issue](https://github.com/EdoXBroS12/P4G-Companion/issues)

An offline Windows companion for **Persona 4 Golden** in English and Italian. Connect a local Steam save to see which quests to work on before the next deadline, or keep a manual journal. Plan your endings, prepare Margaret’s fusions and keep your goals visible in a small overlay.

**Full story spoilers.** This is an independent fan project, with no affiliation with or endorsement by ATLUS or SEGA. Version **2.0.0**.

[Download for Windows](https://github.com/EdoXBroS12/P4G-Companion/releases/download/v2.0.0/P4G_Companion_2.0.0_Windows.zip) · [English guide (PDF)](https://github.com/EdoXBroS12/P4G-Companion/releases/download/v2.0.0/P4G-guide-EN-2.0.0.pdf)

## New in 2.0 · Steam saves

![Steam slot showing the saved date, active quests and upcoming priorities](docs/screenshots/steam-en.png)

1. **Save in the game.** Open **Steam** in the companion and check the slot number, date and play time. Use **Switch slots** if the most recent save belongs to another route.
2. Choose **Follow slot** next to the correct number. Each slot gets its own journal branch. The app reads the saved date and time of day, NG+ status, level, play time, ranks for Adachi, Marie, Margaret and the Fox, quest progress across all 69 quests and selected story events.
3. Under **What to do now**, check active quests, prerequisites, upcoming requests and suggested hand-in dates. Missing a suggested date alone does not mean you failed the quest. For supported materials you can see how many were in your bag when you saved.
4. Choose **Add to session** to include active quests in your plan, then **Open overlay**. After you play, save again in the same slot. The active branch checks for updates every eight seconds. **Refresh** checks immediately.

**Read-only, local sync.** The app supports 64-bit Steam saves on Windows with English or Italian metadata. It never writes to the game, reads game memory or uploads saves. Loading a different slot or playing without saving leaves the previous snapshot on screen. Select the new slot yourself if you change routes. [Supported fields and limitations](content/sources/steam.md)

## New in 1.9

- **Review a date change.** Before you manually advance the journal date, the app lists hand-in targets, deadlines and key events you would pass. Expand a quest for details. Go back or confirm the new date.
- **[Deadlines → At-risk quests](docs/screenshots/deadlines-en.png)** covers seven requests. Select a quest code to open a prerequisite, then choose **Back to deadlines**. July 25 and November 16 are planning targets for handing quests in. Q53 also requires **Expression 5 (Enthralling)**. [Sources and differences between guides](content/sources/deadlines.md)
- **Dungeon floors → [Plan a run](docs/screenshots/trip-en.png)** lets you choose several quests and add them to your session in floor order. You can pick either Q47 or Q51 in a single run to avoid a drop conflict.
- **[Count materials in the overlay](docs/screenshots/materials-en.png)** using − and +. Q31, Q34, Q40, Q46, Q47, Q63, Q66 and Q67 share their counters across the quest page, dungeon and session within each branch. In a manual journal, mark the quest complete after handing it in. [Quantities, sales and trades](content/sources/haul.md)
- **On mobile**, find the checklist after the recipes at the end of the [English guide](https://github.com/EdoXBroS12/P4G-Companion/releases/download/v2.0.0/P4G-guide-EN-2.0.0.pdf).

## New in 1.8

- **Look ahead.** Open **Your Inaba** to preview a week of events and new quests. While browsing, only **Set as game date** changes the date in your journal. Each branch has its own progress.
- **Keep choices beside the game.** On the Answers tab, choose [Show answers in overlay](docs/screenshots/overlay-answers-en.png) for supported sequences or use it in the 11 quest quizzes. Yellow numbers show menu positions. Return to your play session without losing your checks.
- **Plan a trip through the TV.** In [Dungeon floors](docs/screenshots/floors-en.png), pick an area, floor and quest status. Check which requests to accept before collecting materials. Open a quest and return to the same filters.
- **Pack lunch for a friend.** Open **Boxed lunches** to find 23 cooking nights, the menu choices, perfect dish names and friends who like each dish. Track your five perfect lunches. [Sources and conditions](content/sources/calendar-additions.md)
- **Search in either language.** Press **Ctrl + F**, enter a date such as `03/12` (day/month), an ID like `Q04`, an item or a line of dialogue and press Enter. [Select a match](docs/screenshots/search-en.png) to jump to the relevant passage.

## New in 1.7

- **Read the choices in the language you play.** Select **IT** or **EN** for ending decisions and Adachi meetings. The menu entries come from matching messages in the two Steam editions, including the displayed punctuation and quotation marks. [Game text verification](content/sources/game-language.md)
- **Match quests and Margaret requests to the game.** All 69 quest titles follow your language. Rank 10 shows *Trumpeter* with *Mind Charge* in English and *Trombettiere* with *Concentrazione* in Italian. Existing generated goals follow your language too. Anything you type or edit keeps your wording.
- **Follow the quiz in your own edition.** The guide uses the game’s 29 choices across 11 quests, including Q64 where the correct answer is *Uruguay* in English and *Francia* in Italian.
- **See your game through the overlay.** Adjust **Background opacity** in the compact checklist or settings. The default is 68%, adjustable from 25% to 100%. Text and checkboxes stay crisp.
- **Keep the same language in the illustrated guide.** The gallery and diagrams use your selection. Open **Sources and documents** to generate the full guide or Margaret PDF locally.

## New in 1.6

- **Jump to a decision.** The **Answers** tab groups choices by day and location. Bad Ending 3 opens on the December 5 accusation. [Preview in Italian](docs/screenshots/bad3-answers-it.png)
- **See what to do today.** Enter the date shown in Persona 4 Golden, your target ending and your Adachi and Marie ranks. Home opens the route you selected and prioritises nearby events. Mark rescued characters and collected books in the planner, or restore a reminder later.
- **Build your overlay.** Select **What to do** for a reminder’s instructions, then **+ Add to session** to take it into the game. Two books can have separate checklist entries even when they share a guide chapter.
- **Follow quest chains.** Search the catalogue for an exact ID such as `Q05`. Open **Quest chain** to see prerequisite quests and their status in your branch, read the original caveats and jump back to the quest you were following.
- **Take a Margaret request with you.** Open a Velvet Room rank to add the requested Persona and skill to your session. Its overlay link takes you back to that rank’s recipes.


## Included from 1.5

- **Complete Inaba**: a manual game calendar with 25 verified, bilingual reminders.
- Collection goals grouped by dungeon, built from all 69 canonical quests and linked to your session overlay.
- 13 completionist guides: NG+ carryover, Margaret, Reaper, return bosses, books, Compendium, Skill Cards, Risette and combat preparation.
- Game date, route, Social Link ranks and progress remain separate for each diary branch. Unknown requirements stay unknown; safe planning targets are not labelled as hard deadlines.

## What changed in 1.4

The Windows overlay also uses a verified always-on-top level.

- A simpler home screen with two main actions: follow a guide or prepare your session.
- Quests in pages of 12; search still covers all 69 quests.
- Save checkpoints grouped by phase, with expandable instructions.
- Separate appearance, overlay and journal-backup settings.
- A clearer branch dialog with a full-width name field, persistent action buttons and keyboard focus.

## Download and start

1. Download [P4G Companion 2.0.0 for Windows](https://github.com/EdoXBroS12/P4G-Companion/releases/download/v2.0.0/P4G_Companion_2.0.0_Windows.zip).
2. In Windows, choose **Extract All**. Keep the complete **P4G_Companion_Windows** folder with all of its files and subfolders.
3. Open the extracted folder and run **P4G Companion.exe**. Keep the executable inside that folder; running it directly from the ZIP or moving only the EXE will leave required files behind. This is the desktop app; no browser, Node.js or Python installation is needed.
4. Select **IT / EN** in the header. Open **Steam** to follow a save, or go straight to **Plan / Overlay**, an ending, the quest catalogue or Margaret’s guide.

If a release has not been published yet, use the source-build instructions below. GitHub’s **Source code** archives contain the project, not a ready-to-run app.

The self-extracting launcher was blocked by Windows reputation checks on the tested PC. The app launched from its complete folder using the original Electron runtime; the ZIP supplies that folder. Packaging and file reputation can affect Windows’ decision; this result does not guarantee acceptance on every PC. SmartScreen or Smart App Control may still warn or block files according to local policy. No Windows security settings are changed by this distribution.

## What is included

- Seven practical ending routes: Bad 1, Bad 2, Bad 3, Accomplice, Normal/Good, True and Golden. Some guides group the bad-ending variants differently; Golden extends the True conclusion with additional content.
- Instructions, verified Italian and English game choices, checkpoint reminders and a master roadmap.
- All **69 side quests**, with objectives, prerequisites, locations, rewards and notes distinguishing availability from deadlines or precautionary target dates.
- Preparation, Social Links, books, fishing and other missable content.
- Margaret’s nine requests, guided fusion recipes, Skill Cards and a calculator with adjustable current Persona levels.
- A session list with manual reminders, selected quests and individual steps from ending routes, plus a focused overlay with Teddie.
- Separate journal branches for session lists, quest states, checklists, notes and fusion levels; shared history of endings you have seen.
- Local illustrated cards, PDFs and source notes.

**Guide language.** Your chosen language applies to the app, session list and instructions. Verified game choices reproduce the text displayed by Persona 4 Golden. Tips and explanations are written by the guide authors. The original illustrated exports from the personal guide are archived in Italian.

The sidebar groups **Your session** separately from **Inaba channels**: endings, quests, saves and Margaret. Preparation, Social Links, activities and sources remain together under **Preparation and other guides**.

## Prepare your session

1. Select the journal branch that matches your game save, then open **Plan / Overlay**.
2. Write a reminder, add a quest from its detail page, or use **Add this step to your session** while reading an ending route. Suggestions also show quests you marked **In progress** and your last route page.
3. Keep up to **30 goals**, each up to **140 characters**. Edit the text in the list, use the arrows to change the order, or remove an item. Different steps of the same ending can be added separately.
4. Choose **Open the list in overlay** when you are ready to play. Check goals as you finish them, and use a linked item’s guide button to reopen its quest or route step.
5. Return to **Plan / Overlay** to adjust the list or remove completed goals.

Your session list belongs to the selected journal branch. Ticking a goal tracks the session only. Confirm endings in your journal. For quests, save in the game to update the linked branch or record the result manually in an unlinked journal. Your written goals and branch names keep their original wording when you switch languages.

![Preparing a session in English](docs/screenshots/session-en.png)

## Use it while playing

The **Overlay** button switches the app to a small window showing your session list, its completion count and guide links. Resize or move it using the normal Windows frame. Return to the full app to edit the list or read a guide.

This is a separate desktop window, with no injection into the game. Use windowed or borderless-windowed mode; exclusive fullscreen may cover desktop windows.

| Shortcut | Action |
|---|---|
| `Ctrl + Shift + Space` | Show or hide the companion |
| `Ctrl + Shift + O` | Switch between the checklist overlay and the full app |
| `Ctrl + Shift + T` | Toggle always-on-top |
| `Ctrl + Shift + I` | In the overlay, toggle mouse interaction / pass clicks through to the game |

**Passive mode:** clicks pass through the overlay to the game. Press **Ctrl + Shift + I** again to interact with the checklist. Passive mode is only enabled in the overlay when this recovery shortcut is available; if another program occupies the shortcut, the app keeps mouse interaction enabled.

Text size and opacity are adjustable in settings. Searchable dropdowns support the keyboard as well as the mouse. The overlay’s controls let you return to the app, switch mouse interaction or hide the window.

![Session checklist overlay in English](docs/screenshots/overlay-en.png)

## Progress and save branches

The illustrated guide uses an example New Game+ run starting on **22 May**, with sample Social Link ranks and numbered save slots. Check your own date and slot in **Steam** before following a route, or enter your date and ranks on the home screen for manual reminders.

**Linked branches.** If the app detects earlier progress or a different playthrough in the same slot, it preserves your previous branch. Choose **Open in a new branch** to follow the new save. Use **Pause sync** to make changes yourself. Manually editing the date, ranks or quest status also pauses sync. Notes, material counters, books, the search for Marie and Hollow Forest remain manual.

**Manual branches.** Check the in-game quest log before marking a quest complete.

When tracking multiple saves by hand, create a branch for each route. A manually created branch copies the currently selected journal, including its session list; subsequent edits stay with that branch. It does not reconstruct an earlier checkpoint. Loading an old game save does not combine its quests, inventory or Persona progress with another save. Select the matching journal branch and check your current Persona levels before calculating triangular fusions.

Progress is stored in the Windows user’s application-data folder. Open that folder from the app’s settings, or export/import the journal as JSON. The extracted application folder and the journal are separate: keeping an exported copy is useful when moving to another PC.

The guides, images and calculator work offline. Opening a web source uses your browser and requires an internet connection.

## Verification and limitations

The content has been checked against Golden-specific guides, source notes and algorithm tests. This is not a guarantee that every route, dialogue variant or fusion has been tested inside the game. See the source notes included with the app, and report a discrepancy with its date, location and exact prompt.

Fusion results depend on the configured levels and the underlying Golden dataset. A recipe that creates a species does not prove that its ingredients possess the required skill or are available in your save. Check the fusion preview and the inherited skill before confirming. The calculator does not enumerate every possible inheritance history, accident or forecast effect.

## Build from source

Use **Windows x64 and Node.js 24**. Run these commands from the repository root, which contains `package.json`, `main.cjs`, `src/` and `content/`:

```powershell
npm ci
node node_modules/electron/install.js
npm test
npm run build
```

The build prepares the complete Windows folder and generates **dist/P4G_Companion_Windows.zip**, with a **P4G_Companion_Windows/** container directory, plus **dist/SHA256SUMS.txt**. It verifies the ZIP contents against the prepared files. The default build does not create a self-extracting launcher. For local development:

```powershell
npm start
```

Dependency installation and the first packaging run need internet access. The GitHub Actions workflow runs the tests, builds the Windows ZIP and uploads ZIP files with SHA-256 checksums. It does **not** publish a GitHub Release; release publication is a separate maintainer step.

See [CONTRIBUTING.md](CONTRIBUTING.md) for content corrections, translation work and isolated UI testing.

## Licences and credits

Project application code is provided under the **MIT licence**; see `LICENSE` in the repository. This licence does not grant rights in Persona characters, game dialogue, trademarks or illustrations.

The fusion logic and data incorporate work from [aqiu384/megaten-fusion-tool](https://github.com/aqiu384/megaten-fusion-tool), whose upstream repository uses the **Unlicense**. Read [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for attribution, the pinned source revision and the separate treatment of fan illustrations and game material.
