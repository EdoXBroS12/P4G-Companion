// Test oracle: read paired game messages by resource and selection position.
// The renderer resolves older English guide labels through a separate code path.
async function endingTextReference(language) {
  const {menuFiles} = await import('../src/game-dialogue-data.js');
  const column = language === 'it' ? 3 : 2;
  const message = (file, id, index) => {
    const row = menuFiles[file].find(([messageId, option]) => messageId === id && option === index);
    if (!row) throw Error(`Missing reference ${file} / ${id} / ${index}`);
    return row[column];
  };
  const all = file => menuFiles[file].map(row => row[column]);
  const intro = 'event/e370/E376_001.PM1';
  const january = 'event_data/script/E441_500A.bf';
  const junes = 'field/script/f009.bf';
  return {
    hospital: [['043',3],['070',1],['076',3],['081',2],['086',3],['090',2]].map(
      ([id,option]) => message(intro,'SEL_'+id,option)),
    visit: message('event/e730/E730_575.PM1','SEL_001',1),
    interview: all('event/e730/E730_576.PM1'),
    accept: message(january,'SEL_013',1), decline: message(january,'SEL_013',2),
    march: [
      message(junes,'YESNO_SEL',2), message(junes,'YESNO_SEL',1),
      ...all('event/e420/E429_001.PM1'), ...all('field/script/n010_002.bf'),
      ...menuFiles['field/script/n008_002.bf'].filter(row=>row[0].startsWith('MSG_NPC_GASS_')).map(row=>row[column]),
    ],
  };
}
module.exports = {endingTextReference};
