import Weather from './Weather.jsx'

export default function Match({ match, onPickWinner }) {
  const court = match.court ?? { id: 'none', name: '' }
  const hasScore = match.slots.some((s) => s.games.length > 0)
  const cls = ['match', `court-${court.id}`, match.winner && 'match-done', match.official && 'match-official', match.simulated && 'match-simulated']
  return (
    <article className={cls.filter(Boolean).join(' ')} data-id={match.id}>
      <header className="match-head">
        <span className="match-time">
          <span className="match-num">Jogo {match.number}</span> · {[match.day, match.time].filter(Boolean).join(' · ')}
        </span>
        <span className="match-side">
          <Weather date={match.date} time={match.time} done={match.official} />
          <span className="match-court" title={court.name}>{court.short}</span>
        </span>
      </header>
      {match.slots.map((slot, i) => {
        const p = slot.player
        const isWinner = p && match.winner === p.name
        const isLoser = p && match.winner && !isWinner
        return (
          <button
            key={i}
            type="button"
            className={`slot ${isWinner ? 'slot-winner' : ''} ${isLoser ? 'slot-loser' : ''} ${p ? '' : 'slot-empty'}`}
            disabled={!p || !match.playable}
            onClick={() => p && onPickWinner(match.id, p.name)}
            title={p && match.playable ? 'Simular vencedor' : undefined}
          >
            <span className="slot-seed">{slot.seed ? `${slot.seed}º` : '–'}</span>
            <span className="slot-name">{p ? p.name : slot.label}</span>
            {hasScore && (
              <span className="slot-sets">
                {slot.games.map((s, k) => (
                  <span key={k} className="slot-set">
                    {s.g}
                    {s.tb != null && <sup>{s.tb}</sup>}
                  </span>
                ))}
              </span>
            )}
            {isWinner && !hasScore && <span className="slot-check" aria-label="vencedor">✓</span>}
            {!p && slot.seed && <span className="slot-tag">vaga</span>}
          </button>
        )
      })}
      {match.official && match.walkover && <div className="match-note">W.O.</div>}
      {match.official && !match.walkover && <div className="match-note match-note-official">Resultado oficial</div>}
      {match.simulated && <div className="match-note match-note-sim">Simulado · toque de novo para desfazer</div>}
    </article>
  )
}
