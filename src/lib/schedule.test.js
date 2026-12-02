import { describe, it, expect } from 'vitest'
import { CATEGORIES } from './schedule.js'

// Grade revista em 02/dez. Jogo = 1h30. Sexta (A2 e A3) tem horário a combinar.
const DUR = 90
const DAY = { 'Sex 11/dez': 0, 'Sexta 11 e sábado 12/dez': 1, 'Sábado · 12/dez': 1, 'Sáb 12/dez': 1, 'Domingo · 13/dez': 2 }
const all = CATEGORIES.flatMap((c) => c.rounds.flatMap((r) => r.matches.map((m) => ({ ...m, day: DAY[m.day ?? r.day] }))))
const byId = Object.fromEntries(all.map((m) => [m.id, m]))
const min = (t) => { const [h, mm] = t.split(':').map(Number); return h * 60 + mm }
const timed = all.filter((m) => m.time !== 'a definir')
const start = (m) => m.day * 1440 + min(m.time)

describe('grade de jogos', () => {
  it('nenhuma quadra com dois jogos ao mesmo tempo', () => {
    for (const a of timed)
      for (const b of timed)
        if (a !== b && a.court === b.court) expect(Math.abs(start(a) - start(b)) >= DUR, `${a.id} x ${b.id}`).toBe(true)
  })
  it('semis e finais começam depois dos jogos que as alimentam', () => {
    for (const m of all.filter((x) => x.from))
      for (const id of m.from) {
        const src = byId[id]
        if (src.time === 'a definir') expect(src.day).toBeLessThan(m.day)
        else expect(start(m) - (start(src) + DUR), `${id} -> ${m.id}`).toBeGreaterThanOrEqual(0)
      }
  })
  it('restrições: João (2º) e Marinho (5º) jogam na sexta; semis deles a partir de 16h e 14h', () => {
    expect(byId.A3).toMatchObject({ seeds: [2, 7], day: 0 })
    expect(byId.A2).toMatchObject({ seeds: [4, 5], day: 0 })
    expect(byId.A6.day).toBe(1)
    expect(min(byId.A6.time)).toBeGreaterThanOrEqual(min('16:00'))
    expect(byId.A5.day).toBe(1)
    expect(min(byId.A5.time)).toBeGreaterThanOrEqual(min('14:00'))
  })
  it('descanso igual no sábado: 6h30 na A (A1 e A4 às 8h) e 2h na B', () => {
    const rest = (q, s) => start(byId[s]) - (start(byId[q]) + DUR)
    expect([rest('A1', 'A5'), rest('A4', 'A6')]).toEqual([390, 390])
    expect([rest('B1', 'B5'), rest('B2', 'B5'), rest('B3', 'B6'), rest('B4', 'B6')]).toEqual([120, 120, 120, 120])
  })
})
