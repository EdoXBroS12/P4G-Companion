import {daysUntil, gameDay, questDate} from './play-context.js';

// The seven dates in quests.json are planning targets. Never infer expiry,
// completion, acceptance or NPC attendance from a calendar date.
const tips = {
  5: [
    'Accetta al 2P dell’Edificio principale. Cerca il Mago incantatore al 7P del Castello di Yukiko e riporta la Statua di demone prima delle vacanze.',
    'Accept on Classroom Building, 2F. Look for Magical Magus on 7F of Yukiko’s Castle and return the Demon Statue before summer break.',
  ],
  30: [
    'Dalla zona sud dell’Area commerciale vai al gazebo sulla banchina del fiume Samegawa. Parla con la gemella e torna dalla sorella.',
    'Start in the South Shopping District, speak to the other twin by the gazebo on the Samegawa Flood Plain and report back.',
  ],
  35: [
    'Accetta dalla Gemella minore. Cerca Danzat. passionale ai piani 1–3 dello Strip club Marukyu e riporta il Fermaglio floreale.',
    'Accept from the Younger twin. Hunt Soul Dancer on floors 1–3 of Marukyu Striptease and bring her the Flower Brooch.',
  ],
  36: [
    'Accetta dalla Gemella minore. Cerca Cupido cieco nei capitoli 3–4 di M15510N3 Z3R0 e consegnale la Pochette a foglia.',
    'Accept from the Younger twin. Find Blind Cupid in chapters 3–4 of Void Quest and return the Leaf Pochette to her.',
  ],
  43: [
    'Parla con la Gemella più grande vicino alla libreria, poi con la minore sulla riva del fiume Samegawa. Torna alla libreria.',
    'Speak to the Older twin near the bookstore, visit her sister on the Samegawa riverbank and return to the bookstore.',
  ],
  52: [
    'Accetta dalla Gemella minore. Cerca Madre elegante al B8F del laboratorio segreto e consegnale il Cerchietto a ramo.',
    'Accept from the Younger twin. Find Elegant Mother on B8F of the secret laboratory and bring her the Branch Headband.',
  ],
  53: [
    'Serve Dialettica 5 (Coinvolgente) al primo ritorno dalla maggiore. Segui l’ordine libreria → riva → libreria → riva → libreria.',
    'You need Expression 5 (Enthralling) on your first return to the older sister. Go bookstore → riverbank → bookstore → riverbank → bookstore.',
  ],
};

// Only track quest-to-quest requirements. In particular, never infer a player's
// social stats or conflate a quest ID in the notes with a prerequisite.
function requirements(quest) {
  return (quest.prerequisites || []).flatMap(rule => {
    const match = /^Q(\d+) completata$/u.exec(rule);
    return match ? [Number(match[1])] : [];
  });
}

export function deadlineRows(quests, states, date, lang = 'it') {
  const catalogue = Array.isArray(quests) ? quests : quests?.quests || [];
  const byId = new Map(catalogue.map(q => [q.id, q]));
  const status = id => ['active', 'done', 'todo'].includes(states?.[id]) ? states[id] : 'todo';

  function blockersFor(id) {
    const seen = new Set([id]), pending = [];
    function walk(node) {
      // A completed link closes its own ancestors even in a sparse journal.
      if (status(node) === 'done' || !byId.has(node)) return;
      for (const need of requirements(byId.get(node))) {
        if (seen.has(need) || status(need) === 'done') continue;
        seen.add(need);
        walk(need);
        pending.push(need);
      }
    }
    walk(id);
    return pending.sort((a,b) => a-b);
  }

  return catalogue.flatMap(q => {
    const target = questDate(q.deadline);
    if (gameDay(target) === null) return [];
    return [{
      id: q.id, date: target, days: daysUntil(date, target),
      state: status(q.id), opened: questDate(q.available_from),
      prerequisites: requirements(q), blockers: blockersFor(q.id),
      tip: tips[q.id]?.[lang === 'en' ? 1 : 0] || '',
    }];
  }).sort((a,b) => gameDay(a.date) - gameDay(b.date) || a.id-b.id);
}

export function crossedDeadlines(quests, states, from, to, lang = 'it') {
  const advance = daysUntil(from, to);
  if (advance === null || advance <= 0) return [];
  return deadlineRows(quests, states, from, lang)
    .filter(row => row.state !== 'done' && row.days >= 0 && row.days < advance);
}
