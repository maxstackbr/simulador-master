// Soma em centavos para não acumular erro de ponto flutuante.
const cents = (v) => Math.round(Number(v) * 100)
const sum = (rows = []) => rows.reduce((t, r) => t + cents(r.valor), 0) / 100

/** Totais da prestação de contas (public/data/contas.json). */
export function summarize(contas) {
  const receitas = sum(contas?.receitas)
  const despesas = sum(contas?.despesas)
  return { receitas, despesas, saldo: Math.round((receitas - despesas) * 100) / 100 }
}

export const brl = (v) => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
