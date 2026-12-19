import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { brl, summarize } from './finance.js'

const contas = JSON.parse(readFileSync(new URL('../../public/data/contas.json', import.meta.url), 'utf8'))

describe('prestação de contas', () => {
  it('bate com os totais da planilha', () => {
    expect(summarize(contas)).toEqual({ receitas: 5863.84, despesas: 5199.4, saldo: 664.44 })
  })
  it('saldo calculado confere com o saldo em caixa informado', () => {
    expect(summarize(contas).saldo).toBe(contas.saldoCaixa.valor)
  })
  it('todas as linhas têm item e valor positivo', () => {
    for (const r of [...contas.receitas, ...contas.despesas]) {
      expect(r.item).toBeTruthy()
      expect(r.valor).toBeGreaterThan(0)
    }
  })
  it('formata em reais', () => {
    expect(brl(5199.4).replace(/\s/g, ' ')).toBe('R$ 5.199,40')
  })
  it('aguenta dados ausentes', () => {
    expect(summarize(null)).toEqual({ receitas: 0, despesas: 0, saldo: 0 })
  })
})
