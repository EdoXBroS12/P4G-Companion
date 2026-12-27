import {deadlineAppendix} from './deadline-view.js';
import { createI18n } from './i18n.js';
import { createPublication } from './publication.js';
import { localizeGuideText } from './game-terms.js';
import { pageGroups } from './page-groups.js';
import { lunchAppendix } from './lunches.js';

function steamGuide(language){
  const en=language==='en';
  const sections=en?[
    ['01   Pick the slot you play','Save in Persona 4 Golden on Steam for Windows. In P4G Companion open Steam, check the date, play time and slot, then select Follow slot. A dedicated journal branch keeps your original notes separate.'],
    ['02   Read the snapshot','The header shows the date and time of day in Inaba. The time below tells you when the file was saved on this computer. The app checks the selected slot every eight seconds while its branch is active. Unsaved actions and loading another slot are invisible.'],
    ['03   Decide what to do next','What to do now combines your quest log, dungeon progress and Social Link ranks. Open a quest for its giver, materials and location. Check from is the first day to look. A suggested hand-in is a planning target. Missing it does not prove that the quest is lost.'],
    ['04   Take your list into the TV','Choose Add to session and Open overlay. The inventory line is the quantity in your bag at save time. Items you sold or handed in are excluded. Your session checklist and counters remain manual.'],
    ['05   Changing slots or going back','Select a different slot in Steam when you switch saves. If a slot goes backwards, keep the previous branch and open a separate one. Pause sync to edit freely. Changing a synced field by hand also pauses the link.'],
    ['06   What stays local','The app only reads compatible local save files with English or Italian metadata. It never writes to the game. Track books, the search for Marie and Hollow Forest yourself. If an update is missing, finish saving and select Refresh.']
  ]:[
    ['01   Scegli lo slot in uso','Salva in Persona 4 Golden su Steam per Windows. In P4G Companion apri Steam, verifica data, tempo di gioco e numero, poi scegli Segui slot. Il diario crea un ramo dedicato e conserva quello di partenza.'],
    ['02   Controlla la data','In alto trovi il giorno e la fascia oraria di Inaba. Sotto trovi la data di scrittura del file sul PC. Il controllo avviene ogni otto secondi nel ramo attivo. I progressi prima di salvare e il semplice caricamento di un altro slot non sono visibili.'],
    ['03   Decidi cosa fare','Cosa fare adesso incrocia registro delle quest, dungeon e ranghi dei Social Link. Apri una quest per vedere richiedente, materiali e luogo. Verifica dal indica quando iniziare a cercare il personaggio. Se superi una data di consegna consigliata, ricontrolla il personaggio prima di considerare persa la quest.'],
    ['04   Porta la lista nella TV','Scegli Aggiungi alla sessione e Apri overlay. Il numero nello zaino indica quanti oggetti avevi al salvataggio, esclusi quelli venduti o consegnati. Gestisci a mano le spunte della sessione e i contatori.'],
    ['05   Cambia slot o torna indietro','Quando carichi uno slot diverso, selezionalo in Steam. Se lo stesso slot torna indietro, conserva il ramo precedente e aprine uno separato. Per modificare i dati scegli Metti in pausa. Anche cambiare a mano un campo sincronizzato sospende il collegamento.'],
    ['06   Dati locali','L’app legge soltanto file compatibili sul PC con metadati in italiano o inglese. Non scrive nel gioco. Segna tu i libri, la ricerca di Marie e Hollow Forest. Se manca un aggiornamento, termina il salvataggio e scegli Aggiorna.']
  ];
  return `<article class="pub-sheet" style="--pub-accent:#d8ad00"><header class="pub-head pub-mascot"><div><small>P4G COMPANION · WINDOWS</small><h2>${en?'Follow a Steam save':'Collega un salvataggio Steam'}</h2></div><img src="../content/assets/teddie.png" alt=""></header>
  <div class="pub-blocks">${sections.map(([title,text])=>`<div class="pub-block"><h3>${title}</h3><p>${text}</p></div>`).join('')}</div></article>`;
}

function balancePages(section) {
  const header = section.querySelector('.pub-head'), blocks = section.querySelector('.pub-blocks');
  const children = [...blocks.children];
  const heights = children.map(row=>row.getBoundingClientRect().height + parseFloat(getComputedStyle(row).marginTop));
  // A4 offers 269mm after margins. Leave 4mm to absorb print rounding.
  const groups = pageGroups(heights, 265 * 96 / 25.4 - header.getBoundingClientRect().height);
  if(groups.length<2)return;
  const pages=groups.map(([start,end],i)=>{
    const part=section.cloneNode(false), heading=header.cloneNode(true), content=blocks.cloneNode(false);
    heading.querySelector('small').append(' · '+(i+1)+'/'+groups.length);
    content.append(...children.slice(start,end));part.append(heading,content);return part;
  });
  section.replaceWith(...pages);
}

window.editionReady = (async () => {
  const query = new URLSearchParams(location.search);
  const language = query.get('language'), book = query.get('book');
  if (!['it','en'].includes(language) || !['guide','margaret'].includes(book)) throw Error('Invalid edition');
  const [data, dictionary, extras] = await Promise.all([window.p4g.getData(),window.p4g.getTranslations(),window.p4g.getExtras()]);
  const i18n = createI18n(localizeGuideText);
  i18n.setDictionary(dictionary);
  i18n.setLanguage(language);
  const edition = createPublication({language,translate:i18n.t,guide:data.guide,margaret:data.margaret});
  const escape = value => {
    const node = document.createElement('span');
    node.textContent = value;
    return node.innerHTML;
  };
  const appendix = book === 'guide' ? lunchAppendix(extras.calendar,language,escape) + deadlineAppendix(data.quests.quests,language,escape) + steamGuide(language) : '';
  document.querySelector('main').innerHTML = edition.volume(book) + appendix;
  await Promise.all(Array.from(document.images, image => image.decode()));
  await document.fonts.ready;
  const sections=[...document.querySelectorAll('.pub-sheet')];
  sections.forEach(balancePages);
  return sections.length;
})();
