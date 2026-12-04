// Afflatus accents tuned for the dark palette: garnet (Beast), moss (Plant),
// gold (Mineral), cobalt (Star), rose (Spirit), slate blue (Intellect).
export const AFFLATUS_COLORS = {
  Beast: '#a62c3b',
  Plant: '#6f9a72',
  Mineral: '#e5b84b',
  Star: '#4a6fc4',
  Spirit: '#e89ab8',
  Intellect: '#7c9fb0',
};

export function afflatusColor(name) {
  return AFFLATUS_COLORS[name] || '#9ea3b2';
}
