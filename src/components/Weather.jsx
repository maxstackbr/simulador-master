import { createContext, useContext, useEffect, useState } from 'react'
import { fetchForecast, forecastFor } from '../lib/weather.js'

const ForecastContext = createContext(null)
const REFRESH = 30 * 60_000

/** Busca a previsão (Open-Meteo) ao abrir e a cada 30 min; falha em silêncio. */
export function ForecastProvider({ children }) {
  const [index, setIndex] = useState(null)
  useEffect(() => {
    let alive = true
    const load = () => fetchForecast().then((i) => alive && setIndex(i)).catch(() => {})
    load()
    const t = setInterval(load, REFRESH)
    return () => {
      alive = false
      clearInterval(t)
    }
  }, [])
  return <ForecastContext.Provider value={index}>{children}</ForecastContext.Provider>
}

/** Ícone + temperatura + chance de chuva para um jogo ainda não jogado. */
export default function Weather({ date, time, done }) {
  const index = useContext(ForecastContext)
  if (done) return null
  const f = forecastFor(index, date, time)
  if (!f) return null
  const rain = f.rain != null && f.rain >= 10 ? `${f.rain}%` : null
  const title = [`Previsão: ${f.label}`, f.temp != null && `${f.temp}°C`, f.rain != null && `chuva ${f.rain}%`].filter(Boolean).join(' · ')
  return (
    <span className="wx" title={title} aria-label={title}>
      <span className="wx-icon" aria-hidden="true">{f.icon}</span>
      {f.temp != null && <span className="wx-temp">{f.temp}°</span>}
      {rain && <span className="wx-rain">💧{rain}</span>}
    </span>
  )
}
