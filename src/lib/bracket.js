import { CATEGORIES, COURTS, dayLabel } from './schedule.js'

/**
 * Lê um placar do ponto de vista do vencedor ("6/3 6/2", "7/6(4) 3/6 10/8") e devolve os sets como
 * [{ w, l, tb }]. Aceita "/" ou "-" entre os games; o tie-break entre parênteses é opcional.
 */
export function parseScore(text) {
  if (!text) return []
  return String(text)
    .trim()
    .split(/[\s,]+/)
    .map((s) => /^(\d+)\s*[/-]\s*(\d+)(?:\((\d+)\))?$/.exec(s))
    .filter(Boolean)
    .map(([, w, l, tb]) => ({ w: Number(w), l: Number(l), tb: tb == null ? null : Number(tb) }))
}

/**
 * Monta as chaves a partir dos dados oficiais (master.json) e dos vencedores simulados.
 * master: { jogadores: [nome do 1º, ..., nome do 16º], jogos: { [id]: { data, hora, quadra, vencedor?, placar?, wo? } } }
 * simWinners: { [matchId]: nome } — só vale em jogo sem resultado oficial.
 * Resultado oficial sempre prevalece; um vencedor simulado que não está mais no jogo é ignorado.
 */
export function buildMaster(master, simWinners = {}) {
  const names = master?.jogadores ?? []
  const games = master?.jogos ?? {}
  const bySeed = new Map(names.map((name, i) => [i + 1, name ? { name, seed: i + 1 } : null]))
  const resolved = {}

  const categories = CATEGORIES.map((cat) => {
    const rounds = cat.rounds.map((round, roundIdx) => ({
      name: round.name,
      matches: round.matches.map((m, mIdx) => {
        const info = games[m.id] ?? {}
        const slots = m.seeds
          ? m.seeds.map((seed) => ({ seed, player: bySeed.get(seed) ?? null, label: `${seed}º colocado` }))
          : m.from.map((srcId, i) => {
              const src = resolved[srcId]
              const player = src?.winner ? src.slots.find((s) => s.player?.name === src.winner)?.player ?? null : null
              const num = roundIdx === 1 ? mIdx * 2 + i + 1 : i + 5
              return { seed: player?.seed ?? null, player, label: `Vencedor do jogo ${num}`, from: srcId }
            })

        const present = slots.filter((s) => s.player)
        const inMatch = (name) => present.some((s) => s.player.name === name)
        let winner = null
        let official = false
        if (info.vencedor && inMatch(info.vencedor)) {
          winner = info.vencedor
          official = true
        } else if (m.seeds && present.length === 1) {
          winner = present[0].player.name // vaga vazia: W.O.
          official = true
        } else if (present.length === 2 && inMatch(simWinners[m.id])) {
          winner = simWinners[m.id]
        }

        const sets = official ? parseScore(info.placar) : []
        const match = {
          id: m.id,
          number: Number(m.id.slice(1)),
          day: dayLabel(info.data),
          date: info.data ?? null,
          time: info.hora ?? '',
          court: COURTS[info.quadra] ?? null,
          roundName: round.name,
          slots: slots.map((s) => ({
            ...s,
            games: sets.map((set) => (s.player && s.player.name === winner ? { g: set.w, tb: set.w < set.l ? set.tb : null } : { g: set.l, tb: set.l < set.w ? set.tb : null })),
          })),
          winner,
          official,
          simulated: Boolean(winner) && !official,
          walkover: official && (Boolean(info.wo) || present.length === 1),
          playable: present.length === 2 && !official,
        }
        resolved[m.id] = match
        return match
      }),
    }))
    const final = rounds[rounds.length - 1].matches[0]
    return {
      id: cat.id,
      name: cat.name,
      subtitle: cat.subtitle,
      rounds,
      champion: final.winner,
      championOfficial: final.official,
    }
  })

  const all = categories.flatMap((c) => c.rounds.flatMap((r) => r.matches))
  return {
    categories,
    playedCount: all.filter((m) => m.official).length,
    totalCount: all.length,
    simulatedCount: all.filter((m) => m.simulated).length,
  }
}
