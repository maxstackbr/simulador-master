export default function SimulationBar({ playedCount, totalCount, simulatedCount, onReset }) {
  const active = simulatedCount > 0
  return (
    <section className={`simbar ${active ? 'simbar-active' : ''}`}>
      <div className="simbar-text">
        <strong>Simulação</strong>
        <span>
          {playedCount} de {totalCount} jogos com resultado oficial.{' '}
          {active
            ? `${simulatedCount} resultado${simulatedCount === 1 ? '' : 's'} simulado${simulatedCount === 1 ? '' : 's'}.`
            : 'Nos jogos que ainda vão acontecer, toque num jogador para simular o vencedor.'}
        </span>
      </div>
      {active && (
        <button className="btn btn-small" onClick={onReset}>
          Limpar simulação
        </button>
      )}
    </section>
  )
}
