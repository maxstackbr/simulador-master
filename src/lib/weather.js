import { DURATION } from './courts.js'

// Previsão do tempo por hora no Residencial Ibi Aram (CEP 13299-444, Av. Ibirapuera, Itupeva-SP).
// Coordenada conferida no OpenStreetMap e na AwesomeAPI de CEP (a da BrasilAPI cai fora do condomínio).
// Open-Meteo: gratuito, sem chave, com CORS; "best_match" escolhe o modelo mais preciso para o ponto
// e cobre até 16 dias. https://open-meteo.com/en/docs
export const LOCATION = { latitude: -23.1397, longitude: -47.0527 }

export const FORECAST_URL =
  'https://api.open-meteo.com/v1/forecast?' +
  new URLSearchParams({
    latitude: LOCATION.latitude,
    longitude: LOCATION.longitude,
    hourly: 'weather_code,temperature_2m,precipitation_probability,is_day',
    timezone: 'America/Sao_Paulo',
    forecast_days: '16',
  })

// Códigos WMO → ícone e descrição. Grupos em ordem de gravidade crescente.
const GROUPS = [
  { codes: [0], day: '☀️', night: '🌙', label: 'Céu limpo' },
  { codes: [1], day: '🌤️', night: '🌙', label: 'Poucas nuvens' },
  { codes: [2], day: '⛅', night: '☁️', label: 'Parcialmente nublado' },
  { codes: [3], day: '☁️', label: 'Nublado' },
  { codes: [45, 48], day: '🌫️', label: 'Neblina' },
  { codes: [51, 53, 55, 56, 57], day: '🌦️', night: '🌧️', label: 'Garoa' },
  { codes: [61, 80], day: '🌦️', night: '🌧️', label: 'Chuva fraca' },
  { codes: [63, 66, 81], day: '🌧️', label: 'Chuva' },
  { codes: [65, 67, 82], day: '🌧️', label: 'Chuva forte' },
  { codes: [71, 73, 75, 77, 85, 86], day: '🌨️', label: 'Neve' },
  { codes: [95], day: '⛈️', label: 'Trovoadas' },
  { codes: [96, 99], day: '⛈️', label: 'Trovoadas com granizo' },
]
const severity = (code) => GROUPS.findIndex((g) => g.codes.includes(code))

export function describeWeather(code, isDay = true) {
  const g = GROUPS[severity(code)]
  if (!g) return null
  return { icon: (isDay ? g.day : g.night) ?? g.day, label: g.label }
}

/** Indexa a resposta do Open-Meteo por "AAAA-MM-DDTHH:00". */
export function indexForecast(data) {
  const h = data?.hourly
  const map = new Map()
  if (!h?.time) return map
  h.time.forEach((t, i) => {
    map.set(t, {
      code: h.weather_code?.[i],
      temp: h.temperature_2m?.[i],
      rain: h.precipitation_probability?.[i],
      isDay: h.is_day?.[i] !== 0,
    })
  })
  return map
}

/**
 * Previsão para um jogo: horas cobertas pelo jogo (início até o fim estimado). O ícone é o pior
 * tempo dentro do jogo, a chance de chuva é a maior e a temperatura é a do início.
 */
export function forecastFor(index, date, time, duration = DURATION) {
  if (!index?.size || !date || !time) return null
  const [hh, mm] = time.split(':').map(Number)
  const start = hh * 60 + mm
  const hours = []
  for (let m = Math.floor(start / 60) * 60; m < start + duration; m += 60) {
    const e = index.get(`${date}T${String(m / 60).padStart(2, '0')}:00`)
    if (e && e.code != null) hours.push(e)
  }
  if (!hours.length) return null
  const worst = hours.reduce((a, b) => (severity(b.code) > severity(a.code) ? b : a))
  const desc = describeWeather(worst.code, hours[0].isDay)
  if (!desc) return null
  const rains = hours.map((x) => x.rain).filter((x) => x != null)
  return {
    ...desc,
    temp: hours[0].temp != null ? Math.round(hours[0].temp) : null,
    rain: rains.length ? Math.max(...rains) : null,
  }
}

export async function fetchForecast(fetchImpl = fetch) {
  const r = await fetchImpl(FORECAST_URL)
  if (!r.ok) throw new Error(`Open-Meteo ${r.status}`)
  return indexForecast(await r.json())
}
