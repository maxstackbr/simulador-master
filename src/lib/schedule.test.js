import { describe, it, expect } from 'vitest'
import { CATEGORIES } from './schedule.js'

// Grade definitiva (Letzplay, 02/dez). Jogo = 1h30. Dias contados a partir de 02/dez.
const DUR = 90
const DAY = { 'Qua 02/dez': 0, 'Sex 11/dez': 9, '02, 11 e 12/dez': 10, 'Sábado · 12/dez': 10, 'Sáb 12/dez': 10, 'Domingo · 13/dez': 11 }
const all = CATEGORIES.flatMap((c) => c.rounds.flatMap((r) => r.matches.map((m) => ({ ...m, day: DAY[m.day ?? r.day] }))))
const byId = Object.fromEntries(all.map((m) => [m.id, m]))
const min = (t) => { const [h, mm] = t.split(':').map(Number); return h * 60 + mm }
const start = (m) => m.day * 1440 + min(m.time)

describe('grade de jogos', () => {
  it('nenhuma quadra com dois jogos ao mesmo tempo', () => {
    for (const a of all)
      for (const b of all)
        if (a !== b && a.court === b.court) expect(Math.abs(start(a) - start(b)) >= DUR, `${a.id} x ${b.id}`).toBe(true)
  })
  it('semis e finais começam depois dos jogos que as alimentam', () => {
    for (const m of all.filter((x) => x.from))
      for (const id of m.from) {
        expect(start(m) - (start(byId[id]) + DUR), `${id} -> ${m.id}`).toBeGreaterThanOrEqual(0)
      }
  })
  it('restrições: João (2º) e Marinho (5º) jogam antes do sábado; semis deles a partir de 16h e 14h', () => {
    expect(byId.A3).toMatchObject({ seeds: [2, 7], day: 9 })
    expect(byId.A2).toMatchObject({ seeds: [4, 5], day: 0 })
    expect(byId.A6.day).toBe(10)
    expect(min(byId.A6.time)).toBeGreaterThanOrEqual(min('16:00'))
    expect(byId.A5.day).toBe(10)
    expect(min(byId.A5.time)).toBeGreaterThanOrEqual(min('14:00'))
  })
  it('descanso no sábado: 6h30 na A (A1 e A4 às 8h); na B, 3h para B5 e 2h para B6', () => {
    const rest = (q, s) => start(byId[s]) - (start(byId[q]) + DUR)
    expect([rest('A1', 'A5'), rest('A4', 'A6')]).toEqual([390, 390])
    expect([rest('B1', 'B5'), rest('B2', 'B5'), rest('B3', 'B6'), rest('B4', 'B6')]).toEqual([180, 180, 120, 120])
  })
})
