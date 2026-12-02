import { makeCollectionGoal } from './collection-model.js';
import { cleanPlanText } from './overlay-plan.js';

export function journalName(id, name, language) {
  return id === 'comune' && name === 'Comune · prima dei bivi' && language === 'en'
    ? 'Shared · before the branches' : name;
}

/**
 * New generated goals keep their source and formatting mode. Older journals
 * only stored their displayed text, so recognise exact historic IT/EN labels.
 * User-authored text always bypasses translation, even when it is a game term.
 */
export function createPlanLabels({quests, calendar, mastery, targets, steps, byId, tFor, term, questTitle}) {
  const cache = new Map();
  function variants(kind, ref) {
    const key = kind + ':' + ref;
    if (cache.has(key)) return cache.get(key);
    const rows = [];
    function add(mode, label) {
      const row = {mode, originals: []};
      for (const language of ['it', 'en']) {
        const editorial = value => tFor(value, language);
        const game = value => term(editorial(value), language);
        row.originals.push(cleanPlanText(label(language, editorial, false)));
        row[language] = cleanPlanText(label(language, game, true));
      }
      rows.push(row);
    }
    const heading = value => {
      if (value) add('title', (_language, translate) => translate(value));
    };
    const eventTitle = row => {
      if (row) add('title', (language, _translate, current) => {
        const title = row['title_' + language];
        return current ? term(title, language) : title;
      });
    };
    if (kind === 'calendar' || kind === 'mastery') {
      eventTitle((kind === 'calendar' ? calendar : mastery).find(row => row.id === ref));
    } else if (kind === 'chapter') {
      // Earlier releases linked reminders by chapter; several events may share it.
      calendar.filter(row => row.sectionId === ref).forEach(eventTitle);
      heading(byId[ref]?.title);
    } else if (kind === 'route') {
      const [routeId, stepId] = ref.split('@');
      const route = steps[routeId] || [];
      if (stepId) {
        heading(route.find(step => step.id === stepId)?.title);
      } else {
        for (const step of route) {
          heading(step.title);
          heading(byId[step.sectionId]?.title);
        }
      }
    } else if (kind === 'quest') {
      const quest = quests.find(q => String(q.id) === ref);
      if (quest) {
        const prefix = 'Q' + String(quest.id).padStart(2, '0') + ' · ';
        add('title', (language, translate, current) => prefix +
          ((current && questTitle(quest.id, language)) || translate(quest.name_it || quest.name_en)));
        for (const [mode, status] of [['materials', 'active'], ['materials-first', 'todo']]) {
          add(mode, (language, translate, current) => {
            const name = current && questTitle(quest.id, language);
            return makeCollectionGoal({...quest, status}, value =>
              value === quest.name_it && name ? name : translate(value)).text;
          });
        }
      }
    } else if (kind === 'margaret') {
      const target = targets.find(target => String(target.rank) === ref);
      if (target) add('title', (language, _translate, current) => {
        const local = value => current ? term(value, language) : value;
        return `Margaret ${target.rank} · ${local(target.name)} + ${local(target.skill)}`;
      });
    }
    cache.set(key, rows);
    return rows;
  }
  return function displayGoal(item, language) {
    if (item.kind === 'manual' || item.labelMode === 'custom') return item.text;
    const candidates = variants(item.kind, item.ref);
    if (item.labelMode) {
      const matching = candidates.filter(row => row.mode === item.labelMode);
      if (matching.length === 1) return matching[0][language];
    }
    const known = candidates.find(row =>
      row.originals.includes(item.text) || row.it === item.text || row.en === item.text);
    return known?.[language] || item.text;
  };
}
