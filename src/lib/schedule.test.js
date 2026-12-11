import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { CATEGORIES, COURTS, MATCH_IDS, dayLabel } from './schedule.js'
import { buildMaster, parseScore } from './bracket.js'

// Confere os dados publicados (public/data/master.json), que o site lê do GitHub sem deploy.
const master = JSON.parse(readFileSync(new URL('../../public/data/master.json', import.meta.url), 'utf8'))
const DUR = 90 // jogo = 1h30
const all = CATEGORIES.flatMap((c) => c.rounds.flatMap((r) => r.matches)).map((m) => ({ ...m, ...master.jogos[m.id] }))
const byId = Object.fromEntries(all.map((m) => [m.id, m]))
const start = (m) => {
  const [h, mm] = m.hora.split(':').map(Number)
  return Date.UTC(...m.data.split('-').map((n, i) => Number(n) - (i === 1 ? 1 : 0))) / 60000 + h * 60 + mm
}

describe('master.json', () => {
  it('16 classificados distintos e todos os jogos com data, hora e quadra válidas', () => {
    expect(master.jogadores).toHaveLength(16)
    expect(new Set(master.jogadores).size).toBe(16)
    expect(Object.keys(master.jogos).sort()).toEqual([...MATCH_IDS].sort())
    for (const m of all) {
      expect(dayLabel(m.data), m.id).not.toBe('')
      expect(m.hora, m.id).toMatch(/^\d{2}:\d{2}$/)
      expect(COURTS[m.quadra], m.id).toBeDefined()
    }
  })
  it('todo resultado tem vencedor que está no jogo e placar legível', () => {
    const b = buildMaster(master)
    for (const [id, j] of Object.entries(master.jogos).filter(([, j]) => j.vencedor)) {
      const m = b.categories.flatMap((c) => c.rounds.flatMap((r) => r.matches)).find((x) => x.id === id)
      expect(m.official, `${id}: vencedor ${j.vencedor} não está no jogo`).toBe(true)
      if (!j.wo) expect(parseScore(j.placar).length, id).toBeGreaterThanOrEqual(2)
    }
  })
  it('nenhuma quadra com dois jogos ao mesmo tempo', () => {
    for (const a of all)
      for (const b of all)
        if (a !== b && a.quadra === b.quadra) expect(Math.abs(start(a) - start(b)) >= DUR, `${a.id} x ${b.id}`).toBe(true)
  })
  it('semis e finais começam depois dos jogos que as alimentam', () => {
    for (const m of all.filter((x) => x.from))
      for (const id of m.from) expect(start(m) - (start(byId[id]) + DUR), `${id} -> ${m.id}`).toBeGreaterThanOrEqual(0)
  })
})
