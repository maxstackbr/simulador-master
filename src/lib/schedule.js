// Estrutura fixa das chaves do Master (eliminatória de 8 em cada categoria).
// seeds = colocação final no ranking (1..16); semifinais/final referenciam ids de partidas.
// Dia, hora, quadra, classificados e placares ficam em public/data/master.json, que o site lê do
// GitHub: mudar a grade ou lançar um resultado não exige deploy.
export const COURTS = {
  tucano: { id: 'tucano', name: 'Quadra Tucano', short: 'Tucano' },
  beija: { id: 'beija', name: 'Quadra Beija-Flor', short: 'Beija-Flor' },
}

export const CATEGORIES = [
  {
    id: 'A',
    name: 'Categoria A',
    subtitle: '1ª à 8ª colocação',
    rounds: [
      {
        name: 'Quartas de final',
        matches: [
          { id: 'A1', seeds: [1, 8] },
          { id: 'A2', seeds: [4, 5] },
          { id: 'A3', seeds: [2, 7] },
          { id: 'A4', seeds: [3, 6] },
        ],
      },
      { name: 'Semifinais', matches: [{ id: 'A5', from: ['A1', 'A2'] }, { id: 'A6', from: ['A3', 'A4'] }] },
      { name: 'Final', matches: [{ id: 'A7', from: ['A5', 'A6'] }] },
    ],
  },
  {
    id: 'B',
    name: 'Categoria B',
    subtitle: '9ª à 16ª colocação',
    rounds: [
      {
        name: 'Quartas de final',
        matches: [
          { id: 'B1', seeds: [9, 16] },
          { id: 'B2', seeds: [12, 13] },
          { id: 'B3', seeds: [10, 15] },
          { id: 'B4', seeds: [11, 14] },
        ],
      },
      { name: 'Semifinais', matches: [{ id: 'B5', from: ['B1', 'B2'] }, { id: 'B6', from: ['B3', 'B4'] }] },
      { name: 'Final', matches: [{ id: 'B7', from: ['B5', 'B6'] }] },
    ],
  },
]

export const MATCH_IDS = CATEGORIES.flatMap((c) => c.rounds.flatMap((r) => r.matches.map((m) => m.id)))

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

/** "2026-12-11" → "Sex 11/dez" (data local, sem fuso). */
export function dayLabel(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? '')
  if (!m) return ''
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return `${WEEKDAYS[d.getDay()]} ${m[3]}/${MONTHS[d.getMonth()]}`
}
