import { describe, it, expect } from 'vitest'
import { buildMaster } from './bracket.js'
import { courtDays, nowInBrasilia } from './courts.js'

const players = Array.from({ length: 16 }, (_, i) => `P${i + 1}`)
const jogos = {
  A1: { data: '2026-12-11', hora: '07:00', quadra: 'tucano', vencedor: 'P1', placar: '6/0 6/0' },
  A2: { data: '2026-12-12', hora: '16:00', quadra: 'beija' },
  B1: { data: '2026-12-12', hora: '09:00', quadra: 'beija' },
  B7: { data: '2026-12-13', hora: '08:00', quadra: 'tucano' },
}

describe('courtDays', () => {
  it('separa próximos dias (com hoje) dos passados e ordena os jogos de cada quadra', () => {
    const { upcoming, past } = courtDays(buildMaster({ jogadores: players, jogos }), '2026-12-12')
    expect(past.map((d) => d.date)).toEqual(['2026-12-11'])
    expect(upcoming.map((d) => d.label)).toEqual(['Sáb 12/dez', 'Dom 13/dez'])
    const beija = upcoming[0].lanes.find((l) => l.court.id === 'beija')
    expect(beija.games.map((g) => g.id)).toEqual(['B1', 'A2'])
    expect(beija.games[0]).toMatchObject({ category: 'B', start: 540, end: 630, players: ['P9', 'P16'] })
    expect(upcoming[0].lanes.find((l) => l.court.id === 'tucano').games).toEqual([])
  })
  it('jogo oficial traz o vencedor; jogo sem data fica de fora', () => {
    const { past, upcoming } = courtDays(buildMaster({ jogadores: players, jogos }), '2026-12-01')
    expect(past).toEqual([])
    expect(upcoming[0].lanes[0].games[0]).toMatchObject({ id: 'A1', official: true, winner: 'P1' })
    expect(upcoming.flatMap((d) => d.lanes.flatMap((l) => l.games)).length).toBe(4)
  })
})

describe('bloqueios', () => {
  it('entram na quadra e no dia certos, inclusive em dia sem jogo', () => {
    const blocks = [
      { data: '2026-12-12', quadra: 'beija', inicio: '07:00', fim: '09:00' },
      { data: '2026-12-14', quadra: 'tucano', inicio: '10:00', fim: '12:00' },
    ]
    const { upcoming } = courtDays(buildMaster({ jogadores: players, jogos }), '2026-12-12', blocks)
    expect(upcoming[0].lanes.find((l) => l.court.id === 'beija').blocks).toEqual([{ start: 420, end: 540 }])
    expect(upcoming[0].lanes.find((l) => l.court.id === 'tucano').blocks).toEqual([])
    expect(upcoming.at(-1)).toMatchObject({ date: '2026-12-14', label: 'Seg 14/dez' })
  })
})

describe('nowInBrasilia', () => {
  it('usa o fuso de Brasília', () => {
    expect(nowInBrasilia(new Date('2026-12-12T02:30:00Z'))).toEqual({ today: '2026-12-11', minutes: 23 * 60 + 30 })
  })
})
