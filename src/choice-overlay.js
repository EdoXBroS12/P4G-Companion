import {getGameChoice} from './game-dialogue.js';
import {questAnswers} from './quest-answer-data.js';

// Only contiguous prompts with a verified menu position can be used as a strip.
// For branching scenes the full answer page retains the conditions and warnings.
function canShowStrip(group) {
  const count = group.rows.filter(b=>b.en).length;
  return ['03_dicembre','complice','true'].includes(group.sectionId) && count>=4;
}

export function groupShortcut(group, index, language) {
  if (!canShowStrip(group)) return '';
  const label = language==='en'?'Show answers in overlay':'Mostra risposte in overlay';
  return `<button class="btn small show-strip" data-action="answer-overlay" data-group="${index}">${label} ↗</button>`;
}

export function questShortcut(id,language) {
  if (!questAnswers[id]) return '';
  const label = language==='en'?'Show answers in overlay':'Mostra risposte in overlay';
  return `<button class="btn small show-strip" data-action="quiz-overlay" data-id="${id}">${label} ↗</button>`;
}

export function questStrip(id,language) {
  if (!questAnswers[id]) return null;
  const rows=questAnswers[id].map(([en,it,option])=>({text:language==='en'?en:it,option}));
  return {title:'Q'+String(id).padStart(2,'0'),rows};
}

export function answerStrip(group,language,translate) {
  if (!group || !canShowStrip(group)) return null;
  const prompts=group.rows.filter(b=>b.en);
  const visit=group.sectionId==='complice' && prompts[0].en==='Go see Adachi' ? prompts.shift() : null;
  const rows=prompts.map(b=>({
    text:getGameChoice(b.en, language),
    option:Number(/opzione (\d+)/iu.exec(b.label)?.[1]),
  }));
  if (rows.some(row=>!row.text || !row.option)) return null;
  const en=language==='en';
  let title=translate(group.title);
  if (group.sectionId==='true' && rows.length===6) title=en?'March 20 · Gas station':'20 marzo · Distributore';
  let hint=null;
  if(group.sectionId==='03_dicembre')hint=en?'The first choice at the window is free. Start after it.':'Inizia dopo la scelta libera alla finestra.';
  if(visit)hint=(en?'First select “':'Prima scegli «')+getGameChoice(visit.en,language)+(en?'”.':'».');
  return {title,rows,hint};
}

export function stripView(strip,language,escape) {
  const en=language==='en';
  return `<section class="choice-strip" data-no-translate lang="${language}">
    <h2>${escape(strip.title)}</h2>
    ${strip.hint?`<p>${escape(strip.hint)}</p>`:''}
    <p>${en?'The yellow number is the menu position.':'Il numero giallo indica la posizione nel menu.'}</p>
    <ol>${strip.rows.map(({option,text},i)=>`<li><span aria-hidden="true">${i+1}.</span><b>${option}</b><strong>${escape(text)}</strong></li>`).join('')}</ol>
  </section>`;
}
