import { brl, summarize } from '../lib/finance.js'

const fmtDay = (iso) => (iso ? new Date(`${iso}T12:00:00-03:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '')

function Table({ title, rows, total, kind }) {
  return (
    <div className={`fin-block fin-${kind}`}>
      <h3>{title}</h3>
      <table className="fin-table">
        <thead>
          <tr>
            <th scope="col">Item</th>
            <th scope="col" className="fin-num">Valor</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.item}>
              <th scope="row">
                <span>{r.item}</span>
                <span className="fin-bar" style={{ '--w': `${(r.valor / total) * 100}%` }} aria-hidden="true" />
              </th>
              <td className="fin-num">{brl(r.valor)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Total</th>
            <td className="fin-num">{brl(total)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

/** Prestação de contas do torneio: receitas, despesas e saldo em caixa. */
export default function Finance({ contas }) {
  if (!contas) return null
  const t = summarize(contas)
  const paidBy = [...new Set((contas.despesas ?? []).map((d) => d.pagoPor).filter(Boolean))]
  return (
    <section className="courts fin" id="contas">
      <header className="courts-head">
        <h2>Prestação de contas</h2>
        {contas.atualizadoEm && <span className="muted">Atualizada em {fmtDay(contas.atualizadoEm)}</span>}
      </header>
      <div className="fin-kpis">
        <div className="fin-kpi">
          <span>Receitas</span>
          <strong>{brl(t.receitas)}</strong>
        </div>
        <div className="fin-kpi">
          <span>Despesas</span>
          <strong>{brl(t.despesas)}</strong>
        </div>
        <div className="fin-kpi fin-kpi-saldo">
          <span>Saldo{contas.saldoCaixa?.data ? ` em caixa (${fmtDay(contas.saldoCaixa.data)})` : ''}</span>
          <strong>{brl(t.saldo)}</strong>
        </div>
      </div>
      <div className="fin-grid">
        <Table title="Receitas" rows={contas.receitas ?? []} total={t.receitas} kind="in" />
        <Table title="Despesas" rows={contas.despesas ?? []} total={t.despesas} kind="out" />
      </div>
      {paidBy.length === 1 && <p className="muted fin-note">Todas as despesas foram pagas pelo {paidBy[0].toLowerCase()} do torneio.</p>}
    </section>
  )
}
