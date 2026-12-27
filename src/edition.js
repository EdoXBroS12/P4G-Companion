import {deadlineAppendix} from './deadline-view.js';
import { createI18n } from './i18n.js';
import { createPublication } from './publication.js';
import { localizeGuideText } from './game-terms.js';
import { pageGroups } from './page-groups.js';
import { lunchAppendix } from './lunches.js';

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
  const appendix = book === 'guide' ? lunchAppendix(extras.calendar,language,escape) + deadlineAppendix(data.quests.quests,language,escape) : '';
  document.querySelector('main').innerHTML = edition.volume(book) + appendix;
  await Promise.all(Array.from(document.images, image => image.decode()));
  await document.fonts.ready;
  const sections=[...document.querySelectorAll('.pub-sheet')];
  sections.forEach(balancePages);
  return sections.length;
})();
