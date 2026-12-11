import { describe, it, expect } from 'vitest'
import { buildMaster, parseScore } from './bracket.js'

const players = Array.from({ length: 16 }, (_, i) => `P${i + 1}`)
const mk = (jogos = {}) => ({ jogadores: players, jogos })
const match = (b, id) => b.categories.flatMap((c) => c.rounds.flatMap((r) => r.matches)).find((m) => m.id === id)
const names = (m) => m.slots.map((s) => s.player?.name ?? null)

describe('parseScore', () => {
  it('lê sets do ponto de vista do vencedor, com tie-break opcional', () => {
    expect(parseScore('6/3 6/2')).toEqual([{ w: 6, l: 3, tb: null }, { w: 6, l: 2, tb: null }])
    expect(parseScore('7-6(4) 3/6 10/8')).toEqual([{ w: 7, l: 6, tb: 4 }, { w: 3, l: 6, tb: null }, { w: 10, l: 8, tb: null }])
    expect(parseScore('')).toEqual([])
  })
})

describe('buildMaster', () => {
  it('confrontos fixos: A 1x8, 4x5, 2x7, 3x6 e B 9x16, 12x13, 10x15, 11x14', () => {
    const b = buildMaster(mk())
    expect(['A1', 'A2', 'A3', 'A4'].map((id) => names(match(b, id)))).toEqual([['P1', 'P8'], ['P4', 'P5'], ['P2', 'P7'], ['P3', 'P6']])
    expect(['B1', 'B2', 'B3', 'B4'].map((id) => names(match(b, id)))).toEqual([['P9', 'P16'], ['P12', 'P13'], ['P10', 'P15'], ['P11', 'P14']])
  })

  it('resultado oficial avança o vencedor, trava o jogo e distribui os games por jogador', () => {
    const b = buildMaster(mk({ A2: { vencedor: 'P5', placar: '6/4 3/6 10/7' } }))
    const a2 = match(b, 'A2')
    expect(a2).toMatchObject({ winner: 'P5', official: true, playable: false })
    expect(a2.slots[0].games.map((g) => g.g)).toEqual([4, 6, 7])
    expect(a2.slots[1].games.map((g) => g.g)).toEqual([6, 3, 10])
    expect(names(match(b, 'A5'))).toEqual([null, 'P5'])
    expect(b.playedCount).toBe(1)
  })

  it('oficial prevalece sobre simulado; simulado só vale com os dois jogadores definidos', () => {
    const b = buildMaster(mk({ A1: { vencedor: 'P1', placar: '6/0 6/0' } }), { A1: 'P8', A2: 'P4', A5: 'P4', A6: 'P2' })
    expect(match(b, 'A1').winner).toBe('P1')
    expect(match(b, 'A5')).toMatchObject({ winner: 'P4', simulated: true })
    expect(match(b, 'A6').winner).toBeNull() // A3 e A4 sem vencedor
    expect(b.simulatedCount).toBe(2)
  })

  it('vencedor simulado que saiu do jogo é ignorado', () => {
    const b = buildMaster(mk(), { A2: 'P4', A5: 'P5' })
    expect(match(b, 'A5').winner).toBeNull()
  })

  it('campeão oficial x simulado', () => {
    const sim = buildMaster(mk(), { B1: 'P9', B2: 'P12', B5: 'P9', B3: 'P10', B4: 'P11', B6: 'P10', B7: 'P10' })
    expect(sim.categories[1]).toMatchObject({ champion: 'P10', championOfficial: false })
    const off = buildMaster(mk({ B1: { vencedor: 'P9' }, B2: { vencedor: 'P12' }, B3: { vencedor: 'P10' }, B4: { vencedor: 'P11' }, B5: { vencedor: 'P9' }, B6: { vencedor: 'P10' }, B7: { vencedor: 'P9', placar: '6/1 6/1' } }))
    expect(off.categories[1]).toMatchObject({ champion: 'P9', championOfficial: true })
  })

  it('vaga vazia vira W.O. oficial; wo: true também marca W.O.', () => {
    const b = buildMaster({ jogadores: players.slice(0, 15), jogos: { A1: { vencedor: 'P8', wo: true } } })
    expect(match(b, 'B1')).toMatchObject({ winner: 'P9', official: true, walkover: true })
    expect(match(b, 'A1')).toMatchObject({ winner: 'P8', walkover: true })
  })

  it('dia, hora e quadra vêm dos dados', () => {
    const b = buildMaster(mk({ A3: { data: '2026-12-11', hora: '19:00', quadra: 'beija' } }))
    expect(match(b, 'A3')).toMatchObject({ day: 'Sex 11/dez', time: '19:00', court: { id: 'beija' } })
  })
})
