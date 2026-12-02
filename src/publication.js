import { getGameChoice } from './game-dialogue.js';
import { gameQuestTitle } from './game-terms.js';
import { highlightQuestAnswers } from './quest-answers.js';
import { ENDING_CARDS } from './content-map.js';
import { contextSection } from './route-context.js';

const escape = text => String(text ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const palettes = {yellow:'#d8ad00',red:'#b74242',darkred:'#91374b',blue:'#2467bf',gold:'#956600',silver:'#697181',purple:'#7653aa',green:'#47754d'};
const marks = new Set(['bad','normal','accomplice','team','golden','teddie']);

export function createPublication({language, translate, guide, margaret}) {
  const l = (it,en) => language === 'it' ? it : en;
  const text = value => escape(translate(value));
  const sections = book => book === 'margaret' ? margaret : guide;
  function title(section) {
    if (section.id === 'copertina') return l('Guida ai finali e alle quest','Endings and quest roadmap');
    const quest = /^quest_(\d+)$/.exec(section.id);
    if (quest) return 'Q' + quest[1] + ' · ' + escape(gameQuestTitle(Number(quest[1]),language));
    return text(section.title);
  }
  const pic = name => '../content/assets/' + (marks.has(name) ? name : 'team') + '.png';
  const artwork = (section,book) => section.art || (book === 'margaret' ? 'golden' : 'teddie');
  function block(b,questNumber) {
    const prompt = b.en && getGameChoice(b.en,language);
    const body = questNumber && b.label==='Come completarla'
      ? highlightQuestAnswers(translate(b.text),questNumber,language,escape) : text(b.text);
    return `<div class="pub-block pub-${escape(b.kind || 'info')}"><h3>${b.check?'□ ':''}${text(b.label)}</h3>
      ${b.en?`<p class="pub-choice" lang="${prompt?language:'en'}">${escape(prompt || b.en)}</p>`:''}
      ${b.text?`<p>${body}</p>`:''}</div>`;
  }
  function sheet(id,book='guide',route=null) {
    const source = sections(book).find(row=>row.id === id);
    if (!source) return '';
    const section = route ? contextSection(source,route) : source;
    const questNumber=Number(/^quest_(\d+)$/.exec(section.id)?.[1]);
    const blocks = section.blocks.map(b => {
      if (section.id === 'copertina' && b.label === 'La tua partita, verificata') {
        return {label:l('Scenario delle schede','Guide scenario'),text:l('New Game+ dal 22 maggio, dopo il dungeon di Kanji. Imposta data e ranghi nel diario per il calendario della tua partita.','New Game+ from May 22, after Kanji’s dungeon. Set your date and ranks in the journal to personalise the calendar.')};
      }
      if (section.id === 'copertina' && b.label === 'Come consultarla') {
        return {label:l('Come consultarla','Using this guide'),text:l('Cerca il numero della quest o il nome del finale. Le scelte di gioco evidenziate usano il testo del menu nella lingua selezionata.','Look up a quest number or ending. Highlighted dialogue choices use the game menu text in your selected language.')};
      }
      return b;
    });
    const art = artwork(section,book);
    return `<article class="pub-sheet" style="--pub-accent:${palettes[section.color]||'#b79517'}" data-section-id="${escape(id)}">
      <header class="pub-head ${art==='teddie'?'pub-mascot':''}"><div><small>PERSONA 4 GOLDEN · ${language.toUpperCase()}</small><h2>${title(section)}</h2></div><img src="${pic(art)}" alt=""></header>
      <div class="pub-blocks">${blocks.map(row=>block(row,questNumber)).join('')}</div></article>`;
  }
  function gallery(ids,book='guide',route=null) {
    const rows = ids.map(id=>sections(book).find(s=>s.id===id)).filter(s=>s && !(route?.id==='golden'&&s.id==='true'));
    return `<section class="pub-gallery">${rows.map(s=>`<button class="pub-thumb" data-action="edition-sheet" data-book="${book}" data-id="${escape(s.id)}"><img src="${pic(artwork(s,book))}" alt=""><span>${title(s)}</span><b aria-hidden="true">↗</b></button>`).join('')}</section>`;
  }
  function roadmap(seen=null) {
    const leaf = (id,decision,save) => {
      const card=ENDING_CARDS.find(r=>r.id===id);
      const tag=seen?'button':'div';
      return `<${tag} class="pub-outcome" ${seen?'type="button" data-nav="ending:'+id+'"':''} style="--pub-accent:${card.color}">
        <span class="pub-decision">${decision}</span><strong>→ ${text(card.title)}</strong><small>${save}</small>
        ${seen?`<em>${seen[id]?l('✓ Già visto','✓ Seen'):l('Da ottenere','To obtain')}</em>`:''}</${tag}>`;
    };
    const stage = (date,checkpoint,rows) => `<section class="pub-stage"><h3><span>${date}</span><small>${checkpoint}</small></h3><div>${rows.join('')}</div></section>`;
    const next = meaning => `<div class="pub-continue"><b aria-hidden="true">↓</b> ${meaning}</div>`;
    return `<article class="pub-map"><h2>${l('Mappa dei sette finali','Seven-ending roadmap')}</h2>
      ${stage(l('3 dicembre · ospedale','December 3 · hospital'),'SAVE A',[
        leaf('bad1',l('Getta Namatame nella TV','Push Namatame into the TV'),l('Ricarica A','Reload A')),
        leaf('bad2',l('Risparmialo e interrompi la deduzione','Spare him and end the deduction'),l('Ricarica A','Reload A'))])}
      ${next(l('Completa le sei risposte in ospedale','Complete all six hospital choices'))}
      ${stage(l('5 dicembre · accusa','December 5 · accusation'),'SAVE B',[
        leaf('bad3',l('Esaurisci i tre tentativi','Use all three attempts on wrong names'),l('Ricarica B','Reload B')),
        leaf('complice',l('Adachi rango 6 entro il 1 novembre. Proteggilo due volte e brucia la lettera a marzo.','Adachi rank 6 by November 1. Protect him twice and burn the letter in March.'),l('Ricarica B','Reload B'))])}
      ${next(l('Indica Adachi agli amici e completa Magatsu Inaba','Tell your friends about Adachi and clear Magatsu Inaba'))}
      ${stage(l('2 gennaio → 20 marzo','January 2 → March 20'),'SAVE C',[
        leaf('normal',l('Dopo i saluti, torna a casa. Marie è facoltativa.','After the goodbyes, go home. Marie is optional.'),l('Ricarica D-T o D-G, secondo il ramo','Reload D-T or D-G for your branch')),
        leaf('true',l('Da C rifiuta la ricerca. Dopo i saluti vai a Junes e completa l’indagine e il dungeon finale.','Decline the search at C. After the goodbyes, go to Junes and finish the investigation and final dungeon.'),l('Da D-T · dopo i titoli ricarica C','From D-T · reload C after the credits')),
        leaf('golden',l('Marie al rango 10 prima del boss di dicembre. Da C accetta la ricerca, salva Marie e completa il percorso True.','Reach Marie rank 10 before the December boss. Accept the search at C, rescue Marie and finish the True route.'),l('D-G · conserva il ramo dopo l’epilogo','D-G · keep the branch after the epilogue'))])}</article>`;
  }
  function volume(book) {
    return (book==='guide'?roadmap():'') + sections(book).map(s=>sheet(s.id,book)).join('');
  }
  function sources() {
    const pdf = (book,label) => `<button class="btn primary" data-action="edition-pdf" data-book="${book}">${label} · ${language.toUpperCase()}</button>`;
    const archive = (file,label) => `<button class="btn small" data-action="archive-document" data-file="${file}">${label}</button>`;
    const links=[
      ['RPG Site · '+l('finali','endings'),'https://www.rpgsite.net/feature/9824-persona-4-golden-endings-guide-true-ending-requirements-how-to-get-the-canon-end'],
      ['Steam · All Possible Endings','https://steamcommunity.com/sharedfiles/filedetails/?id=2157901068'],
      ['GameFAQs · Persona 4 Golden','https://gamefaqs.gamespot.com/vita/641695-persona-4-golden/faqs/65282'],
      ['GameFAQs · '+l('quest','quests'),'https://gamefaqs.gamespot.com/vita/641695-persona-4-golden/faqs/67176'],
      ['aqiu384 · '+l('fusioni','fusion data'),'https://github.com/aqiu384/megaten-fusion-tool']
    ];
    return `<section class="pub-sources"><article class="panel"><h2>${l('Guide illustrate in PDF','Illustrated PDF guides')}</h2>
      <p>${l('Apri il volume da consultare o stampare. Il PDF viene preparato sul PC nella lingua selezionata.','Open the volume you want to read or print. The PDF is prepared on your PC in the selected language.')}</p>
      <div class="source-list">${pdf('guide',l('Finali e quest','Endings and quests'))}${pdf('margaret',l('Fusioni di Margaret','Margaret’s fusions'))}</div></article>
      <article class="panel"><h2>${l('Fonti e verifica','Sources and verification')}</h2>
      <p>${l('Le scelte dei finali sono state confrontate negli stessi menu delle edizioni italiana e inglese di Golden su Steam. I walkthrough documentano le conseguenze e i checkpoint.','Ending choices were checked at the same menu positions in the Italian and English Steam editions of Golden. The walkthroughs document their consequences and the checkpoints.')}</p>
      <div class="source-list">${links.map(([label,url])=>`<button class="btn small" data-action="source" data-url="${url}">${label}</button>`).join('')}</div></article>
      <details class="panel pub-archive"><summary>${l('Archivio originale in italiano','Original Italian archive')}</summary><p>${l('Prime edizioni illustrate e dossier di ricerca. Le traduzioni delle scelte nelle prime edizioni risalgono alla stesura originale.','First illustrated editions and research dossiers. Their dialogue translations are those used in the original draft.')}</p>
      <div class="source-list">${archive('Persona4Golden_Guide.pdf',l('PDF originale · finali','Original PDF · endings'))}${archive('Margaret_Fusioni/MARGARET_FUSIONI.pdf',l('PDF originale · fusioni','Original PDF · fusions'))}${archive('sources/FONTI_E_VERIFICHE.md',l('Dossier · finali e quest','Dossier · endings and quests'))}${archive('Margaret_Fusioni/sources/FONTI_E_VERIFICHE.md',l('Dossier · fusioni','Dossier · fusions'))}</div></details></section>`;
  }
  return {gallery, sheet, roadmap, volume, title, sources};
}
