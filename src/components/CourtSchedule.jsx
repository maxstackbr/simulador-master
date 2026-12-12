import { useEffect, useState } from 'react'
import Weather from './Weather.jsx'
import { agendaRows, courtDays, hourLabel, nowInBrasilia } from '../lib/courts.js'

const ROUND = { 'Quartas de final': 'Quartas', Semifinais: 'Semifinal', Final: 'Final' }

// "Vencedor do jogo B3"; no celular, "Venc. jogo B3" para caber numa linha.
function TbdName({ text }) {
  const m = /^Vencedor do jogo (\w+)$/.exec(text)
  if (!m) return text
  return (
    <>
      <span className="ag-long">Vencedor do jogo</span>
      <span className="ag-short">Venc. jogo</span> {m[1]}
    </>
  )
}

function Game({ g, live }) {
  const final = g.round === 'Final'
  return (
    <article className={`ag-card cs-cat-${g.category}${final ? ' ag-final' : ''}${g.official ? ' ag-done' : ''}${live ? ' ag-live' : ''}`}>
      <header className="ag-meta">
        <span>
          <b className="ag-cat">Categoria {g.category}</b> · {final ? <b className="ag-fin">Final</b> : ROUND[g.round] ?? g.round}
        </span>
        <span className="ag-id">
          <Weather date={g.date} time={g.time} done={g.official} />
          {live ? <span className="ag-now">em andamento</span> : g.id}
        </span>
      </header>
      {g.players.map((name, i) => {
        const tbd = g.seeds[i] == null
        const won = g.winner === name
        return (
          <p key={i} className={`ag-p${tbd ? ' ag-tbd' : ''}${won ? ' ag-won' : ''}${g.winner && !won ? ' ag-lost' : ''}`}>
            {!tbd && <span className="ag-seed">{g.seeds[i]}º</span>}
            <span className="ag-name">{tbd ? <TbdName text={name} /> : name}</span>
            {won && <span className="ag-check" aria-label="vencedor"> ✓</span>}
          </p>
        )
      })}
    </article>
  )
}

function Day({ day, now }) {
  const isToday = day.date === now.today
  return (
    <div className="ag-day">
      <h3 className="ag-day-title">
        {day.label} {isToday && <span className="cs-today">hoje</span>}
      </h3>
      {agendaRows(day).map((row) => (
        <div className="ag-row" key={row.time}>
          <div className="ag-time">{hourLabel(row.time)}</div>
          {row.cells.map(({ court, game, block }) => (
            <div className="ag-cell" key={court.id} data-court={court.id}>
              {game ? (
                <Game g={game} live={isToday && !game.official && now.minutes >= game.start && now.minutes < game.end} />
              ) : block ? (
                <div className="ag-block">
                  <b>Ocupado · indisponível</b>
                  <span>
                    {hourLabel(block.time)} às {hourLabel(block.until)}
                  </span>
                </div>
              ) : (
                <div className="ag-empty" />
              )}
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

export default function CourtSchedule({ bracket, blocks = [] }) {
  const [now, setNow] = useState(nowInBrasilia)
  useEffect(() => {
    const t = setInterval(() => setNow(nowInBrasilia()), 60_000)
    return () => clearInterval(t)
  }, [])
  const { upcoming, past } = courtDays(bracket, now.today, blocks)
  if (!upcoming.length && !past.length) return null
  const courts = (upcoming[0] ?? past[0]).lanes.map((l) => l.court)
  return (
    <section className="courts" id="quadras">
      <header className="courts-head">
        <h2>Jogos por quadra</h2>
        <div className="legend">
          <span className="legend-cat cs-cat-A">Categoria A</span>
          <span className="legend-cat cs-cat-B">Categoria B</span>
        </div>
      </header>
      <div className="ag-cols" aria-hidden="true">
        <span />
        {courts.map((c) => (
          <b key={c.id}>{c.name}</b>
        ))}
      </div>
      {upcoming.map((d) => (
        <Day key={d.date} day={d} now={now} />
      ))}
      {past.length > 0 && (
        <details className="cs-past">
          <summary>Dias anteriores ({past.length})</summary>
          {past.map((d) => (
            <Day key={d.date} day={d} now={now} />
          ))}
        </details>
      )}
    </section>
  )
}
