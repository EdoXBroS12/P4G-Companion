import {questAnswers} from './quest-answer-data.js';

// Each guide fragment identifies a specific menu. Some quizzes ask a different
// question in Italian, so a word-for-word translation would give a wrong answer.
const sequences = [
  [1, 'Group A → They’re top 6 flag colors.'],
  [42, 'Group A → Human motion → Group B → They’re all indefinite articles.'],
  [45, 'Judo medalist names → How one should live as a punk → 2 pages per pest → Me'],
  [55, 'Group B → The way they’re drawn → Promethium → Need.'],
  [65, 'Deoxyribonucleic Acid → Rabbit'],
  [68, 'Raster → Latin → Rome'],
  [69, 'Wind → Upper, Middle, and Lower → 7 → Mameluke'],
];
const individual = [
  [7,0,'I read it.'], [9,0,'Talk to it gently'], [12,0,'Do you need help speaking?'],
  [12,1,'Give her lessons'], [12,2,'Apologize to her.'], [64,0,'Uruguay'],
];
export function localizeQuestInstructions(value,lang) {
  const index = lang==='it' ? 1 : 0;
  let text=value;
  for (const [id,fragment] of sequences) {
    if (text.includes(fragment)) text=text.replaceAll(fragment,questAnswers[id].map(row=>row[index]).join(' → '));
  }
  for (const [id,step,fragment] of individual) {
    const option=questAnswers[id][step][index];
    if (text.includes(fragment) && !text.includes(option)) text=text.replaceAll(fragment,option);
  }
  return text;
}

export function highlightQuestAnswers(text,id,lang,escape) {
  const answers=questAnswers[id];
  if (!answers) return escape(text);
  const options=answers.map(row=>row[lang==='it'?1:0]);
  // Match in menu order so a short label such as "7" cannot highlight a
  // quantity or date earlier or later in the instructions.
  let tail=text;
  const chunks=[];
  for(const option of options){
    const at=tail.indexOf(option);
    if(at<0) return escape(text);
    chunks.push(escape(tail.slice(0,at)),`<strong class="quest-menu-option" lang="${lang}" data-no-translate>${escape(option)}</strong>`);
    tail=tail.slice(at+option.length);
  }
  return chunks.join('')+escape(tail);
}
