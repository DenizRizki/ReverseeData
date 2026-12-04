// Stage artwork and chapter mapping from the Kornblume asset set.
function byStageId(id) {
  if (id <= 21) return 1;
  if (id <= 45) return 2;
  if (id <= 63) return 3;
  if (id <= 86) return 4;
  if (id <= 114) return 11;
  if (id === 115) return 5;
  if (id === 116) return 6;
  if (id <= 119) return 7;
  if (id <= 122) return 8;
  if (id <= 125) return 9;
  if (id <= 128) return 10;
  if (id === 404) return 4;
  if (id >= 600 && id <= 699) return 12;
  if (id > 700 && id <= 799) return 13;
  if (id > 800 && id <= 899) return 14;
  if (id > 900 && id <= 999) return 15;
  if (id > 1000 && id < 1100) return 16;
  return null;
}

function byChapter(code) {
  if (!Number.isNaN(Number(code)) && code !== '') {
    const chapter = Number(code);
    if (chapter >= 1 && chapter <= 12) return chapter <= 5 ? [1, 2, 3, 4, 11][chapter - 1] : chapter + 6;
  }
  const named = {
    LP: 5,
    MA: 6,
    ME: 7,
    SL: 8,
    SS: 9,
    BW: 10,
  };
  return named[code] || null;
}

export function stageBackground(stage) {
  const id = stage.id ? byStageId(stage.id) : null;
  const background = id || byChapter(String(stage.name).split('-')[0]);
  return background ? `/images/items/stage/${background}.webp` : null;
}
