import { describe, expect, it } from 'vitest'
import { describeWeather, forecastFor, indexForecast, FORECAST_URL } from './weather.js'

const data = {
  hourly: {
    time: ['2026-12-12T14:00', '2026-12-12T15:00', '2026-12-12T16:00', '2026-12-12T20:00'],
    weather_code: [2, 95, 51, 0],
    temperature_2m: [27.4, 26.1, 24.8, 21.2],
    precipitation_probability: [40, 84, 88, 5],
    is_day: [1, 1, 1, 0],
  },
}
const idx = indexForecast(data)

describe('previsão do tempo', () => {
  it('consulta o ponto do Residencial Ibi Aram, por hora, no fuso de Brasília', () => {
    expect(FORECAST_URL).toContain('latitude=-23.1397')
    expect(FORECAST_URL).toContain('longitude=-47.0527')
    expect(FORECAST_URL).toContain('timezone=America%2FSao_Paulo')
  })

  it('jogo pega o pior tempo e a maior chance de chuva nas horas que ocupa', () => {
    expect(forecastFor(idx, '2026-12-12', '14:00')).toEqual({ icon: '⛈️', label: 'Trovoadas', temp: 27, rain: 84 })
    expect(forecastFor(idx, '2026-12-12', '14:30')).toMatchObject({ icon: '⛈️', rain: 84 })
  })

  it('à noite usa ícone noturno', () => {
    expect(forecastFor(idx, '2026-12-12', '20:00')).toEqual({ icon: '🌙', label: 'Céu limpo', temp: 21, rain: 5 })
    expect(describeWeather(3, false).icon).toBe('☁️')
  })

  it('sem previsão para o horário devolve null', () => {
    expect(forecastFor(idx, '2026-12-30', '08:00')).toBeNull()
    expect(forecastFor(new Map(), '2026-12-12', '14:00')).toBeNull()
    expect(forecastFor(idx, null, '14:00')).toBeNull()
  })
})
