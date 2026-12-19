import { useEffect, useMemo, useState } from 'react'
import { buildMaster } from './lib/bracket.js'
import Header from './components/Header.jsx'
import Bracket from './components/Bracket.jsx'
import SimulationBar from './components/SimulationBar.jsx'
import CourtSchedule from './components/CourtSchedule.jsx'
import { ForecastProvider } from './components/Weather.jsx'
import Finance from './components/Finance.jsx'

const BASE = import.meta.env.BASE_URL
// Em produção os dados vêm do GitHub (sem deploy a cada resultado); em dev, da pasta public/data.
const DATA = (import.meta.env.VITE_DATA_URL || `${BASE}data/`).replace(/\/?$/, '/')
// Chave nova: a simulação da versão com ranking (trocas, desistências) não vale mais.
const STORAGE_KEY = 'master-ibi-aram-chaves'

const loadWinners = () => {
  try {
    const s = JSON.parse(localStorage.getItem(STORAGE_KEY))
    return s && typeof s.winners === 'object' && s.winners ? s.winners : {}
  } catch {
    return {}
  }
}

export default function App() {
  const [master, setMaster] = useState(null)
  const [error, setError] = useState(null)
  const [winners, setWinners] = useState(loadWinners)
  const [contas, setContas] = useState(null)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ winners }))
    } catch {}
  }, [winners])

  useEffect(() => {
    fetch(`${DATA}master.json`, { cache: 'no-cache' })
      .then((r) => {
        if (!r.ok) throw new Error('Não foi possível carregar as chaves.')
        return r.json()
      })
      .then(setMaster)
      .catch((e) => setError(e.message))
    // Prestação de contas: opcional; se faltar, a seção só não aparece.
    fetch(`${DATA}contas.json`, { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then(setContas)
      .catch(() => {})
  }, [])

  const bracket = useMemo(() => (master ? buildMaster(master, winners) : null), [master, winners])
  // A grade por quadra mostra só o oficial: a simulação não muda quem joga onde.
  const official = useMemo(() => (master ? buildMaster(master) : null), [master])

  const setWinner = (matchId, name) =>
    setWinners((w) => {
      const next = { ...w }
      if (next[matchId] === name) delete next[matchId]
      else next[matchId] = name
      return next
    })

  return (
    <div className="app">
      <Header updatedAt={master?.atualizadoEm} />

      <ForecastProvider>
      <main className="container">
        {error && <div className="alert">{error}</div>}
        {bracket && (
          <SimulationBar
            playedCount={bracket.playedCount}
            totalCount={bracket.totalCount}
            simulatedCount={bracket.simulatedCount}
            onReset={() => setWinners({})}
          />
        )}
        {bracket && (
          <div id="chave">
            <Bracket bracket={bracket} onPickWinner={setWinner} />
          </div>
        )}
        {official && <CourtSchedule bracket={official} blocks={master.bloqueios ?? []} />}
        <Finance contas={contas} />
      </main>
      </ForecastProvider>

      <footer className="footer">
        <p>Torneio Master Ibi Aram 2026 · Residencial Ibi Aram 1 · Quadras Tucano e Beija-Flor</p>
        <p className="muted">
          Simulador não oficial. Horários, quadras e placares conforme o{' '}
          <a href={master?.fonte ?? 'https://letzplay.me/places/ibiaram'} target="_blank" rel="noreferrer">
            Letzplay
          </a>
          ; resultados simulados ficam só no seu navegador.
        </p>
      </footer>
    </div>
  )
}
