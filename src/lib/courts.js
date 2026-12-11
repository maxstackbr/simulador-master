import { COURTS, dayLabel } from './schedule.js'

// Ocupação das quadras para a seção pública "Jogos por quadra". O fim do jogo é uma estimativa
// (DURATION) só para desenhar a barra; não aparece como horário.
export const DURATION = 90
export const WINDOW = { start: 7 * 60, end: 22 * 60 }

export const toMin = (t) => {
  const [h, m] = String(t).split(':').map(Number)
  return h * 60 + (m || 0)
}

/**
 * Agrupa os jogos (e os bloqueios de quadra, master.bloqueios) por dia e quadra. today ("AAAA-MM-DD") separa os dias em próximos (hoje incluído)
 * e passados. Devolve { upcoming: [dia], past: [dia] }, dia = { date, label, lanes: [{ court, games }] }.
 */
export function courtDays(bracket, today, blocks = []) {
  const games = bracket.categories.flatMap((cat) =>
    cat.rounds.flatMap((r) =>
      r.matches
        .filter((m) => m.date && m.time && m.court)
        .map((m) => ({
          id: m.id,
          number: m.number,
          category: cat.id,
          round: r.name,
          date: m.date,
          day: m.day,
          time: m.time,
          start: toMin(m.time),
          end: toMin(m.time) + DURATION,
          court: m.court.id,
          // Nesta grade as categorias se misturam: "Venc. B3" em vez de "Vencedor do jogo 3".
          players: m.slots.map((s) => s.player?.name ?? (s.from ? `Venc. ${s.from}` : s.label)),
          official: m.official,
          winner: m.official ? m.winner : null,
        })),
    ),
  )
  const dates = [...new Set([...games.map((g) => g.date), ...blocks.map((b) => b.data)])].sort()
  const days = dates.map((date) => {
    const ofDay = games.filter((g) => g.date === date)
    return {
      date,
      label: dayLabel(date),
      lanes: Object.values(COURTS).map((court) => ({
        court,
        games: ofDay.filter((g) => g.court === court.id).sort((a, b) => a.start - b.start),
        // Horário ocupado por outro uso da quadra: no público só aparece como "Ocupado".
        blocks: blocks
          .filter((b) => b.data === date && b.quadra === court.id)
          .map((b) => ({ start: toMin(b.inicio), end: toMin(b.fim) })),
      })),
    }
  })
  return { upcoming: days.filter((d) => d.date >= today), past: days.filter((d) => d.date < today) }
}

/** "AAAA-MM-DD" e minutos do dia no horário de Brasília. */
export function nowInBrasilia(date = new Date()) {
  const today = date.toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' })
  const time = date.toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', hour12: false })
  return { today, minutes: toMin(time) }
}
