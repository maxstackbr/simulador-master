import { useEffect, useState } from 'react'
import { courtDays, nowInBrasilia, WINDOW } from '../lib/courts.js'

const span = WINDOW.end - WINDOW.start
const pos = (m) => `${((Math.min(Math.max(m, WINDOW.start), WINDOW.end) - WINDOW.start) / span) * 100}%`
const HOURS = Array.from({ length: (WINDOW.end - WINDOW.start) / 60 + 1 }, (_, i) => WINDOW.start + i * 60)

function Day({ day, now }) {
  const isToday = day.date === now.today
  return (
    <div className="cs-day">
      <h3 className="cs-day-title">
        {day.label} {isToday && <span className="cs-today">hoje</span>}
      </h3>
      <div className="cs-scroll">
        <div className="cs-grid">
          <div className="cs-axis">
            <span />
            <div className="cs-track">
              {HOURS.map((h) => (
                <span key={h} style={{ left: pos(h) }}>
                  {h / 60}h
                </span>
              ))}
            </div>
          </div>
          {day.lanes.map(({ court, games, blocks }) => (
            <div className="cs-lane" key={court.id}>
              <span className="cs-court">{court.short}</span>
              <div className="cs-track">
                {HOURS.map((h) => (
                  <i key={h} style={{ left: pos(h) }} />
                ))}
                {blocks.map((b) => (
                  <div
                    key={`b${b.start}`}
                    className="cs-block"
                    style={{ left: pos(b.start), width: `calc(${pos(b.end)} - ${pos(b.start)} - 2px)` }}
                    title="Ocupado · indisponível"
                  >
                    Ocupado
                  </div>
                ))}
                {games.map((g) => (
                  <div
                    key={g.id}
                    className={`cs-game cs-cat-${g.category} ${g.official ? 'cs-done' : ''}`}
                    style={{ left: pos(g.start), width: `calc(${pos(g.end)} - ${pos(g.start)} - 2px)` }}
                    title={`${g.id} · Categoria ${g.category} · ${g.round}\n${g.day} · ${g.time} · ${court.name}\n${g.players.join(' × ')}${g.winner ? `\nVencedor: ${g.winner}` : ''}`}
                    tabIndex={0}
                  >
                    <strong>
                      {g.id} · {g.time}
                      {g.official && ' ✓'}
                    </strong>
                    <span>{g.players.join(' × ')}</span>
                  </div>
                ))}
                {isToday && now.minutes > WINDOW.start && now.minutes < WINDOW.end && (
                  <div className="cs-now" style={{ left: pos(now.minutes) }} aria-label="agora" />
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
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
  return (
    <section className="courts" id="quadras">
      <header className="courts-head">
        <h2>Jogos por quadra</h2>
        <div className="legend">
          <span className="legend-cat cs-cat-A">Categoria A</span>
          <span className="legend-cat cs-cat-B">Categoria B</span>
          <span className="legend-cat legend-done">Jogo realizado ✓</span>
          <span className="legend-cat legend-block">Ocupado · indisponível</span>
        </div>
      </header>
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
